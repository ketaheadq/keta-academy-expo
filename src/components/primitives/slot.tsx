import * as React from 'react';
import type {
	Image as RNImage,
	Pressable as RNPressable,
	Text as RNText,
	View as RNView,
} from 'react-native';
import { cn } from '@/lib/utils';

/**
 * In-house replacement for `@rn-primitives/slot`.
 *
 * A Slot renders its single child element instead of its own host component and
 * merges its props onto that child (the `asChild` pattern). Compared with the
 * package it replaces:
 *
 * - one generic implementation instead of five copy-pasted ones;
 * - `className` is merged with tailwind-merge, so a child's `text-sm` really
 *   overrides the slot's `text-base` instead of both classes fighting;
 * - event handlers are composed child-first, and the slot handler is skipped
 *   when the child calls `event.preventDefault()`;
 * - function styles (Pressable's `({ pressed }) => style`) compose on both sides;
 * - refs are composed with React 19 cleanup support;
 * - invalid children warn in development only instead of `console.log`-ing in
 *   production.
 */

type AnyProps = Record<string, unknown>;
type StyleFn = (state: unknown) => unknown;

const HANDLER = /^on[A-Z]/;

function isDefaultPrevented(event: unknown): boolean {
	return (
		typeof event === 'object' &&
		event !== null &&
		'defaultPrevented' in event &&
		(event as { defaultPrevented?: boolean }).defaultPrevented === true
	);
}

function composeHandlers(
	childHandler: (...args: unknown[]) => unknown,
	slotHandler: (...args: unknown[]) => unknown,
) {
	return (...args: unknown[]) => {
		const result = childHandler(...args);
		if (!isDefaultPrevented(args[0])) slotHandler(...args);
		return result;
	};
}

function composeStyles(slotStyle: unknown, childStyle: unknown): unknown {
	if (slotStyle == null) return childStyle;
	if (childStyle == null) return slotStyle;
	const slotIsFn = typeof slotStyle === 'function';
	const childIsFn = typeof childStyle === 'function';
	if (!slotIsFn && !childIsFn) return [slotStyle, childStyle];
	return (state: unknown) => [
		slotIsFn ? (slotStyle as StyleFn)(state) : slotStyle,
		childIsFn ? (childStyle as StyleFn)(state) : childStyle,
	];
}

/** Child props win, except handlers, styles and classes, which are combined. */
export function mergeSlotProps(slotProps: AnyProps, childProps: AnyProps): AnyProps {
	const merged: AnyProps = { ...slotProps, ...childProps };
	for (const key of Object.keys(slotProps)) {
		const slotValue = slotProps[key];
		const childValue = childProps[key];
		if (childValue === undefined) continue;

		if (HANDLER.test(key) && typeof slotValue === 'function' && typeof childValue === 'function') {
			merged[key] = composeHandlers(
				childValue as (...args: unknown[]) => unknown,
				slotValue as (...args: unknown[]) => unknown,
			);
		} else if (key === 'style') {
			merged[key] = composeStyles(slotValue, childValue);
		} else if (key === 'className') {
			merged[key] = cn(slotValue as string, childValue as string);
		}
	}
	return merged;
}

type PossibleRef<T> = React.Ref<T> | undefined;

function setRef<T>(ref: PossibleRef<T>, value: T | null): undefined | (() => void) {
	if (typeof ref === 'function') {
		const cleanup = ref(value);
		return typeof cleanup === 'function' ? cleanup : undefined;
	}
	if (ref != null) {
		(ref as React.RefObject<T | null>).current = value;
	}
}

/** Composes refs; honours React 19 ref cleanup functions. */
export function composeRefs<T>(...refs: PossibleRef<T>[]): React.RefCallback<T> {
	return (node) => {
		const cleanups = refs.map((ref) => setRef(ref, node));
		if (!cleanups.some((cleanup) => typeof cleanup === 'function')) return;
		return () => {
			refs.forEach((ref, index) => {
				const cleanup = cleanups[index];
				if (typeof cleanup === 'function') cleanup();
				else setRef(ref, null);
			});
		};
	};
}

function warn(message: string) {
	if (__DEV__) console.warn(`[Slot] ${message}`);
}

type SlotProps<T> = AnyProps & {
	children?: React.ReactNode;
	ref?: React.Ref<T>;
};

/** The child with the slot's props and ref merged in. */
function cloneInto<T>(
	children: React.ReactElement<AnyProps>,
	{ ref, ...slotProps }: AnyProps & { ref?: React.Ref<T> },
): React.ReactElement {
	const { ref: childRef, ...childProps } = children.props as AnyProps & {
		ref?: React.Ref<T>;
	};
	return React.cloneElement(children, {
		...mergeSlotProps(slotProps, childProps),
		ref: ref ? composeRefs(ref, childRef) : childRef,
	} as AnyProps);
}

function SlotImpl<T>({ children, ...slotProps }: SlotProps<T>): React.ReactNode {
	if (!React.isValidElement<AnyProps>(children)) {
		warn('asChild expects exactly one React element child.');
		return null;
	}

	// Fragments cannot take props or refs: slot each element inside instead.
	if (children.type === React.Fragment) {
		return (
			<>
				{React.Children.map(children.props.children as React.ReactNode, (child) =>
					React.isValidElement(child) ? <SlotImpl {...slotProps}>{child}</SlotImpl> : child,
				)}
			</>
		);
	}

	return cloneInto<T>(children, slotProps);
}

type HostSlotProps<C extends React.ElementType, T> = React.ComponentPropsWithoutRef<C> & {
	ref?: React.Ref<T>;
};

/** Generic slot; prefer the typed host variants below in components. */
export function Slot(props: SlotProps<unknown>) {
	return <SlotImpl {...props} />;
}

export function View(props: HostSlotProps<typeof RNView, RNView>) {
	return <SlotImpl {...(props as SlotProps<RNView>)} />;
}

export function Text(props: HostSlotProps<typeof RNText, RNText>) {
	return <SlotImpl {...(props as SlotProps<RNText>)} />;
}

export function Pressable(props: HostSlotProps<typeof RNPressable, RNView>) {
	return <SlotImpl {...(props as SlotProps<RNView>)} />;
}

export function Image(props: HostSlotProps<typeof RNImage, RNImage>) {
	return <SlotImpl {...(props as SlotProps<RNImage>)} />;
}

Slot.displayName = 'Slot';
View.displayName = 'Slot.View';
Text.displayName = 'Slot.Text';
Pressable.displayName = 'Slot.Pressable';
Image.displayName = 'Slot.Image';
