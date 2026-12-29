import { type ApiBlock, type ApiBlog, getBlogs, getBlogsByPage } from '@/lib/api';
import { extractTextFromBlocks, readingMinutes } from '@/lib/utils';

/** Everything derived from a blog post; the website's frontend/src/lib/blog.ts, for the app. */

const WORDS_PER_MINUTE = 200;

/** Minutes to read. The lists send the word count, so the whole text need not be counted. */
export const blogMinutes = (blog: Pick<ApiBlog, 'content' | 'wordCount'>) =>
	blog.wordCount
		? Math.max(1, Math.round(blog.wordCount / WORDS_PER_MINUTE))
		: readingMinutes(blog.content);

/** The editor's summary when there is one, else the opening paragraph. */
export function blogExcerpt(blog: Pick<ApiBlog, 'content' | 'SEO'>): string {
	const opening = blog.content?.find(
		(block) => block.type === 'paragraph' && extractTextFromBlocks([block]).trim(),
	);
	return (
		blog.SEO?.metaDescription?.trim() || (opening ? extractTextFromBlocks([opening]).trim() : '')
	);
}

const newestFirst = (posts: ApiBlog[]) =>
	[...posts].sort((a, b) => Date.parse(b.publishedAt) - Date.parse(a.publishedAt));

/** Every post, newest first. */
export const getNewestBlogs = async () => newestFirst(await getBlogs());

type Heading = {
	/** Its place in the article's blocks. */
	index: number;
	text: string;
	/** Under another heading of the list. */
	sub: boolean;
};

/**
 * Prepares a post for the screen: drops empty paragraphs and a leading image that repeats the
 * cover, and lists the headings of its two top levels.
 */
export function buildArticle(blog: Pick<ApiBlog, 'content' | 'image'>) {
	const blocks = (blog.content ?? []).filter(
		(block) => block.type !== 'paragraph' || extractTextFromBlocks([block]).trim(),
	);
	let coverCaption = blog.image?.caption?.trim() || null;
	const opening = blocks[0]?.type === 'image' ? (blocks[0].image as ApiBlog['image']) : undefined;
	if (opening && opening.url === blog.image?.url) {
		coverCaption = coverCaption || opening.caption?.trim() || null;
		blocks.shift();
	}
	const level = (block: ApiBlock) => (typeof block.level === 'number' ? block.level : 2);
	const headings = blocks.filter((block) => block.type === 'heading');
	const top = Math.min(...headings.map(level));
	const outline = blocks.flatMap((block, index): Heading[] => {
		if (block.type !== 'heading' || level(block) > top + 1) return [];
		const text = extractTextFromBlocks([block]).trim();
		return text ? [{ index, text, sub: level(block) > top }] : [];
	});
	return { blocks, coverCaption, outline };
}

/**
 * Posts to offer after this one: the editor's own picks first, then the newest in the same
 * category, then the newest of its page.
 */
export async function getMorePosts(blog: ApiBlog, pageSlug: string, limit = 3) {
	const others = newestFirst(await getBlogsByPage(pageSlug));
	// A related post comes without its page and cover; the list's copy of it is complete.
	const related = (blog.related_datas ?? []).map(
		(post) => others.find((other) => other.documentId === post.documentId) ?? post,
	);
	const candidates = [
		...related,
		...others.filter((post) => blog.category && post.category === blog.category),
		...others,
	];
	const picked = new Map(
		candidates
			.filter((post) => post.documentId !== blog.documentId)
			.map((post) => [post.documentId, post]),
	);
	return [...picked.values()].slice(0, limit);
}
