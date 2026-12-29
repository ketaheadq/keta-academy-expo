import { Tabs } from 'expo-router';
import { BookText, Home, type LucideIcon, PlayCircle, User } from 'lucide-react-native';
import { type ComponentProps, type ReactNode, useEffect, useMemo } from 'react';
import { Pressable, Text, View } from 'react-native';
import Animated, {
	Easing,
	useAnimatedStyle,
	useReducedMotion,
	useSharedValue,
	withTiming,
} from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { ScreenShell, SHADOW_FLOAT } from '@/components/shared/fx';
import { selectionFeedback } from '@/lib/haptics';
import { useThemeColors } from '@/lib/theme';

type TabBarProps = Parameters<NonNullable<ComponentProps<typeof Tabs>['tabBar']>>[0];

const TAB_ICONS: Record<string, LucideIcon> = {
	index: Home,
	courses: PlayCircle,
	blog: BookText,
	profile: User,
};

function TabItem({
	name,
	label,
	Icon,
	focused,
	onPress,
	onLongPress,
}: Readonly<{
	name: string;
	label: string;
	Icon: LucideIcon;
	focused: boolean;
	onPress: () => void;
	onLongPress: () => void;
}>) {
	const reduceMotion = useReducedMotion();
	const colors = useThemeColors();
	const progress = useSharedValue(focused ? 1 : 0);

	useEffect(() => {
		const target = focused ? 1 : 0;
		progress.value = reduceMotion
			? target
			: withTiming(target, { duration: 320, easing: Easing.out(Easing.cubic) });
	}, [focused, progress, reduceMotion]);

	const pill = useAnimatedStyle(() => ({
		opacity: progress.value,
		transform: [{ scale: 0.7 + progress.value * 0.3 }],
	}));

	return (
		<Pressable
			accessibilityRole="tab"
			accessibilityState={{ selected: focused }}
			accessibilityLabel={label}
			testID={`tab-${name}`}
			onPress={onPress}
			onLongPress={onLongPress}
			className="flex-1 items-center justify-center py-1.5"
		>
			<View className="h-9 w-14 items-center justify-center">
				<Animated.View className="absolute inset-0 rounded-full bg-primary/12" style={pill} />
				<View style={{ zIndex: 1 }}>
					<Icon
						size={20}
						color={focused ? colors.primary : colors.mutedForeground}
						strokeWidth={focused ? 2.4 : 2}
					/>
				</View>
			</View>
			<Text
				className={
					focused
						? 'mt-1 text-[10px] font-bold text-primary'
						: 'mt-1 text-[10px] font-medium text-muted-foreground'
				}
			>
				{label}
			</Text>
		</Pressable>
	);
}

/** Floating card capsule above the home indicator, like the web's plain card menu bar. */
function FloatingTabBar({ state, descriptors, emitter, navigateToTab }: Readonly<TabBarProps>) {
	const insets = useSafeAreaInsets();
	return (
		<View
			pointerEvents="box-none"
			className="bg-transparent px-4"
			style={{ paddingBottom: Math.max(insets.bottom, 12), paddingTop: 6 }}
		>
			<View
				className="flex-row rounded-[26px] border border-border bg-card px-2 py-1.5"
				style={SHADOW_FLOAT}
			>
				{state.routes.map((route, index) => {
					const { options } = descriptors[route.key];
					const label = typeof options.title === 'string' ? options.title : route.name;
					const focused = state.index === index;
					return (
						<TabItem
							key={route.key}
							name={route.name}
							label={label}
							Icon={TAB_ICONS[route.name] ?? Home}
							focused={focused}
							onPress={() => {
								const event = emitter.emit({
									type: 'tabPress',
									target: route.key,
									canPreventDefault: true,
								});
								if (!focused && !event.defaultPrevented) {
									selectionFeedback();
									navigateToTab(route.key);
								}
							}}
							onLongPress={() => emitter.emit({ type: 'tabLongPress', target: route.key })}
						/>
					);
				})}
			</View>
		</View>
	);
}

function renderScreenLayout({ children }: { children: ReactNode }) {
	return <ScreenShell>{children}</ScreenShell>;
}

function renderTabBar(props: TabBarProps) {
	return <FloatingTabBar {...props} />;
}

export default function TabLayout() {
	const colors = useThemeColors();
	const screenOptions = useMemo(
		() => ({
			headerShown: true,
			headerStyle: {
				backgroundColor: colors.background,
				elevation: 0,
				shadowOpacity: 0,
				borderBottomWidth: 0,
			},
			headerTitleStyle: {
				fontFamily: 'PlusJakartaSans_800ExtraBold',
				fontSize: 17,
				color: colors.foreground,
			},
			// Every tab gets its own opaque ScreenShell (via screenLayout), so inactive tabs
			// kept mounted by the navigator can never show through the active one.
			sceneStyle: { backgroundColor: colors.background },
		}),
		[colors],
	);

	return (
		<Tabs screenOptions={screenOptions} tabBar={renderTabBar} screenLayout={renderScreenLayout}>
			<Tabs.Screen name="index" options={{ title: 'Ana Sayfa' }} />
			<Tabs.Screen name="courses" options={{ title: 'Dersler' }} />
			<Tabs.Screen name="blog" options={{ title: 'Blog' }} />
			<Tabs.Screen name="profile" options={{ title: 'Profil' }} />
		</Tabs>
	);
}
