import { Stack, useRouter } from 'expo-router';
import type { ReactNode } from 'react';
import { ScrollView, View } from 'react-native';
import { EmptyState, ErrorState, LoadingState } from '@/components/shared/states';
import { appHref } from '@/lib/routes';
import { YAZILI_BASE_PATH } from '@/lib/yazili';

/** The frame of the yazılı screens: loading, error and not-found states around the page. */
export function YaziliScreen<T>({
	title,
	state,
	children,
}: Readonly<{
	title: string;
	state: { data: T | null; loading: boolean; error: string | null; reload: () => void };
	children: (data: T) => ReactNode;
}>) {
	const router = useRouter();
	const { data, loading, error, reload } = state;

	let body: ReactNode;
	if (loading) body = <LoadingState />;
	else if (error) body = <ErrorState message={error} onRetry={reload} />;
	else if (data) {
		body = (
			<ScrollView
				testID="yazili-scroll"
				className="flex-1"
				contentContainerStyle={{ paddingBottom: 16 }}
			>
				{children(data)}
			</ScrollView>
		);
	} else {
		body = (
			<View className="flex-1 justify-center">
				<EmptyState
					title="Bu yazılı bulunamadı"
					description="Sınıfını ve dersini listeden seçebilirsin."
					actionLabel="Yazılı sorularına git"
					onAction={() => router.replace(appHref(YAZILI_BASE_PATH))}
				/>
			</View>
		);
	}

	return (
		<>
			<Stack.Screen options={{ title }} />
			{body}
		</>
	);
}
