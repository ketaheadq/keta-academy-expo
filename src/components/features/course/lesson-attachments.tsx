import { ExternalLink, FileDown, FileText } from 'lucide-react-native';
import { Pressable, Text, View } from 'react-native';
import { type ApiLesson, mediaUrl } from '@/lib/api';
import { openExternalUrl } from '@/lib/routes';
import { useThemeColors } from '@/lib/theme';
import { formatNumberTR, normalizeTurkish } from '@/lib/utils';

type Attachment = NonNullable<ApiLesson['attachments']>[number];

const EXTENSION = /\.([a-z0-9]{1,5})$/i;

/** The file's name as a visitor reads it: "Köklü İfadeler 3.pdf" is shown as "Köklü İfadeler 3". */
function readableName(name: string) {
	return name.replace(EXTENSION, '').replaceAll('_', ' ').trim();
}

function extensionOf({ ext, name, url }: Attachment) {
	const path = url.split(/[?#]/)[0];
	return (EXTENSION.exec(ext || name) ?? EXTENSION.exec(path))?.[1]?.toLowerCase() ?? '';
}

/** The name the file is saved under: plain ASCII, so every phone and the media host accept it. */
function downloadName(name: string) {
	const words = normalizeTurkish(readableName(name))
		.split(/[^a-z0-9]+/)
		.filter(Boolean);
	return `ketalearn-${words.join('-') || 'ders-notu'}`;
}

/** The address that saves the file instead of opening it (Cloudinary sends it as an attachment). */
function downloadUrl(attachment: Attachment) {
	const url = mediaUrl(attachment.url) ?? attachment.url;
	if (!url.startsWith('https://res.cloudinary.com/')) return url;
	return url.replace('/upload/', `/upload/fl_attachment:${downloadName(attachment.name)}/`);
}

/** `kilobytes` as stored with the file: "353 KB", "1,1 MB". */
function formatSize(kilobytes: number) {
	if (kilobytes < 1000) return `${Math.max(1, Math.round(kilobytes))} KB`;
	return `${formatNumberTR(Math.round((kilobytes / 1024) * 10) / 10)} MB`;
}

function AttachmentCard({ file }: Readonly<{ file: Attachment }>) {
	const colors = useThemeColors();
	const extension = extensionOf(file);
	const isPdf = extension === 'pdf';
	const title = readableName(file.name || '') || 'Ders notu';
	const details = [
		isPdf ? 'KetaLearn ders notu' : 'Ek dosya',
		extension.toUpperCase(),
		file.size ? formatSize(file.size) : null,
	]
		.filter(Boolean)
		.join(' · ');

	return (
		<View className="gap-4 rounded-xl border border-border bg-secondary/50 p-4">
			<View className="flex-row items-center gap-3">
				<View className="size-11 items-center justify-center rounded-lg bg-primary/10">
					<FileText size={20} color={colors.primary} />
				</View>
				<View className="flex-1">
					<Text className="font-semibold text-foreground">{title}</Text>
					<Text className="mt-0.5 text-sm text-muted-foreground">{details}</Text>
				</View>
			</View>
			<View className="flex-row gap-2">
				{isPdf ? (
					<Pressable
						onPress={() => openExternalUrl(mediaUrl(file.url) ?? file.url)}
						accessibilityRole="link"
						accessibilityLabel={`${title}: aç`}
						className="flex-1 flex-row items-center justify-center gap-2 rounded-full border border-input bg-card py-2.5 active:bg-muted"
					>
						<ExternalLink size={16} color={colors.foreground} />
						<Text className="text-sm font-semibold text-foreground">Aç</Text>
					</Pressable>
				) : null}
				<Pressable
					onPress={() => openExternalUrl(downloadUrl(file))}
					accessibilityRole="link"
					accessibilityLabel={`${title}: indir`}
					className="flex-1 flex-row items-center justify-center gap-2 rounded-full bg-primary py-2.5 active:bg-primary/90"
				>
					<FileDown size={16} color={colors.primaryForeground} />
					<Text className="text-sm font-semibold text-primary-foreground">İndir</Text>
				</Pressable>
			</View>
		</View>
	);
}

/** The files of a lesson: a PDF is offered as its lecture note, anything else as a plain file. */
export function LessonAttachments({
	attachments,
}: Readonly<{ attachments?: Attachment[] | null }>) {
	const files = attachments?.filter((attachment) => attachment.url) ?? [];
	if (!files.length) return null;
	return (
		<View className="gap-3">
			{files.map((file) => (
				<AttachmentCard key={file.url} file={file} />
			))}
		</View>
	);
}
