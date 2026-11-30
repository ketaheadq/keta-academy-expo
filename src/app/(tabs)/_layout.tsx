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
import { ScreenShell } from '@/components/shared/fx';
import { BRAND, useThemeColors } from '@/lib/theme';

type TabBarProps = Parameters<NonNullable<ComponentProps<typeof Tabs>['tabBar']>>[0];

const TAB_ICONS: Record<string, LucideIcon> = {
	index: Home,
	courses: PlayCircle,
	blog: BookText,
	profile: User,
};

function TabItem({
	label,
	Icon,
	focused,
	onPress,
	onLongPress,
}: {
	label: string;
	Icon: LucideIcon;
	focused: boolean;
	onPress: () => void;
	onLongPress: () => void;
}) {
	const reduceMotion = useReducedMotion();
	const progress = useSharedValue(focused ? 1 : 0);

	useEffect(() => {
		progress.value = reduceMotion
			? focused
				? 1
				: 0
			: withTiming(focused ? 1 : 0, { duration: 320, easing: Easing.out(Easing.cubic) });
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
			onPress={onPress}
			onLongPress={onLongPress}
			className="flex-1 items-center justify-center py-1.5"
		>
			<View className="h-9 w-14 items-center justify-center">
				<Animated.View
					className="absolute inset-0 rounded-full bg-lime"
					style={[pill, { boxShadow: `0 0 18px ${BRAND.lime}99` } as Record<string, unknown>]}
				/>
				<View style={{ zIndex: 1 }}>
					<Icon size={20} color={focused ? BRAND.ink : 'rgba(247,249,242,0.62)'} />
				</View>
			</View>
			<Text
				className={
					focused
						? 'mt-1 font-semibold text-[10px] text-lime'
						: 'mt-1 font-medium text-[10px] text-bone/55'
				}
			>
				{label}
			</Text>
		</Pressable>
	);
}

/** Floating dark capsule that sits above the home indicator, same in both themes. */
function FloatingTabBar({ state, descriptors, navigation }: TabBarProps) {
	const insets = useSafeAreaInsets();
	return (
		<View
			pointerEvents="box-none"
			className="bg-transparent px-4"
			style={{ paddingBottom: Math.max(insets.bottom, 12), paddingTop: 6 }}
		>
			<View
				className="flex-row rounded-[28px] border border-bone/10 bg-ink/95 px-2 py-1.5"
				style={
					{
						boxShadow: '0 18px 40px rgba(0,0,0,0.35), 0 0 0 1px rgba(201,246,111,0.08)',
					} as Record<string, unknown>
				}
			>
				{state.routes.map((route, index) => {
					const { options } = descriptors[route.key];
					const label = typeof options.title === 'string' ? options.title : route.name;
					const focused = state.index === index;
					return (
						<TabItem
							key={route.key}
							label={label}
							Icon={TAB_ICONS[route.name] ?? Home}
							focused={focused}
							onPress={() => {
								const event = navigation.emit({
									type: 'tabPress',
									target: route.key,
									canPreventDefault: true,
								});
								if (!focused && !event.defaultPrevented) navigation.navigate(route.name);
							}}
							onLongPress={() => navigation.emit({ type: 'tabLongPress', target: route.key })}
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
				fontFamily: 'Unbounded_600SemiBold',
				fontSize: 15,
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
