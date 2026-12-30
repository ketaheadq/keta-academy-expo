import { type Href, useRouter } from 'expo-router';
import { ArrowUpRight } from 'lucide-react-native';
import type { ReactNode } from 'react';
import { Pressable, Text, View } from 'react-native';
import { MediaImage } from '@/components/features/deneme/media-image';
import { SHADOW_FLOAT } from '@/components/shared/fx';
import { PenFrame } from '@/components/shared/pen';
import { RichText } from '@/components/shared/rich-text';
import type { YaziliKonu } from '@/lib/api';
import type { Soru } from '@/lib/deneme';
import { appHref, toAppRoute } from '@/lib/routes';
import { useThemeColors } from '@/lib/theme';
import { cn } from '@/lib/utils';
import { type YaziliGroup, yaziliDonemi, yaziliLabel, yaziliPath } from '@/lib/yazili';

export function Section({ title, children }: Readonly<{ title: string; children: ReactNode }>) {
	return (
		<View className="px-5 pb-10">
			<Text
				accessibilityRole="header"
				className="mb-4 font-display-bold text-[21px] leading-[26px] tracking-tight text-foreground"
			>
				{title}
			</Text>
			{children}
		</View>
	);
}

/** A link inside a sentence. */
export function InlineLink({ href, children }: Readonly<{ href: Href; children: ReactNode }>) {
	const router = useRouter();
	return (
		<Text
			accessibilityRole="link"
			className="font-semibold text-foreground underline"
			onPress={() => router.push(href)}
		>
			{children}
		</Text>
	);
}

/** A rounded link, used for lists of grades and subjects. */
export function LinkChip({
	href,
	label,
	testID,
}: Readonly<{ href: Href; label: string; testID?: string }>) {
	const router = useRouter();
	return (
		<Pressable
			testID={testID}
			onPress={() => router.push(href)}
			accessibilityRole="link"
			className="rounded-full border border-border bg-card px-4 py-2.5 active:bg-muted"
		>
			<Text className="text-sm font-semibold text-foreground">{label}</Text>
		</Pressable>
	);
}

/** A link card to one yazılı page: when it is held, its topics and its number of questions. */
export function YaziliCard({ group, title }: Readonly<{ group: YaziliGroup; title?: string }>) {
	const router = useRouter();
	const colors = useThemeColors();
	const soru = group.denemeler.reduce((total, deneme) => total + deneme.soruSayisi, 0);
	const count = group.denemeler.length > 1 ? `${group.denemeler.length} deneme · ` : '';
	return (
		<PenFrame>
			<Pressable
				testID={`yazili-${group.donem}-${group.yazili}`}
				onPress={() => router.push(appHref(yaziliPath(group)))}
				accessibilityRole="link"
				className="rounded-[22px] border border-border bg-card p-5 active:bg-muted"
				style={SHADOW_FLOAT}
			>
				<View className="flex-row items-start justify-between gap-3">
					<View className="rounded-full bg-secondary px-3 py-1">
						<Text className="text-xs font-semibold text-secondary-foreground">
							{yaziliDonemi(group)}
						</Text>
					</View>
					<ArrowUpRight size={16} color={colors.mutedForeground} />
				</View>
				<Text className="mt-3 font-display text-[17px] leading-snug tracking-tight text-foreground">
					{title ?? `${yaziliLabel(group)} Soruları`}
				</Text>
				{group.konular.length ? (
					<Text className="mt-2 text-sm leading-relaxed text-muted-foreground" numberOfLines={3}>
						{group.konular.map((konu) => konu.ad).join(' · ')}
					</Text>
				) : null}
				<Text className="mt-4 text-xs font-medium text-muted-foreground">
					{count}
					{soru} soru · online çöz, netin hemen
				</Text>
			</Pressable>
		</PenFrame>
	);
}

export function TopicList({ topics }: Readonly<{ topics: string[] }>) {
	return (
		<View className="gap-1.5">
			{topics.map((topic) => (
				<View key={topic} className="flex-row gap-2">
					<Text className="text-muted-foreground">•</Text>
					<Text className="flex-1 leading-relaxed text-muted-foreground">{topic}</Text>
				</View>
			))}
		</View>
	);
}

/** Each topic with its number of questions and the lessons to watch for it. */
export function KonuDagilimi({ konular }: Readonly<{ konular: YaziliKonu[] }>) {
	const router = useRouter();
	return (
		<View testID="yazili-topics" className="rounded-2xl border border-border bg-card">
			{konular.map((konu, index) => (
				<View key={konu.slug} className={cn('px-4 py-3.5', index && 'border-t border-border')}>
					<View className="flex-row items-baseline justify-between gap-4">
						<Text className="flex-1 font-semibold text-foreground">{konu.ad}</Text>
						<Text className="text-sm font-medium text-muted-foreground">{konu.soru} soru</Text>
					</View>
					{konu.dersler.map((ders) => (
						<Pressable
							key={ders.href}
							testID="yazili-topic-lesson"
							onPress={() => router.push(appHref(toAppRoute(ders.href) ?? '/courses'))}
							accessibilityRole="link"
							hitSlop={{ left: 8, right: 8 }}
							className="min-h-9 justify-center active:opacity-70"
						>
							<Text className="text-sm text-foreground underline">{ders.title}</Text>
						</Pressable>
					))}
				</View>
			))}
		</View>
	);
}

/** The first questions of an exam, without answers, so a student sees the level first. */
export function SoruOnizleme({ sorular }: Readonly<{ sorular: Soru[] }>) {
	return (
		<View className="gap-4">
			{sorular.map((soru) => (
				<View key={soru.no} className="rounded-3xl border border-border bg-card p-4">
					<Text className="mb-3 text-sm font-semibold text-muted-foreground">{soru.no}. soru</Text>
					<RichText blocks={soru.metin} />
					{soru.gorsel ? <MediaImage media={soru.gorsel} className="mt-1" /> : null}
					<View className="mt-4 gap-2">
						{soru.secenekler.map((secenek) => (
							<View
								key={secenek.harf}
								className="flex-row items-start gap-3 rounded-xl border border-border p-3"
							>
								<View className="size-7 items-center justify-center rounded-full bg-secondary">
									<Text className="text-sm font-bold text-foreground">{secenek.harf}</Text>
								</View>
								<View className="flex-1">
									<Text className="leading-6 text-foreground">{secenek.metin}</Text>
									{secenek.gorsel ? <MediaImage media={secenek.gorsel} className="mt-2" /> : null}
								</View>
							</View>
						))}
					</View>
				</View>
			))}
		</View>
	);
}
