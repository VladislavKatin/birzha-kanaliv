import { SEO_GROWTH_ARTICLES } from './blogArticles.seoGrowth.js';
import { COLLAB_ARTICLES } from './blogArticles.collab.js';
import { EXCHANGE_ARTICLES } from './blogArticles.exchange.js';

const SEO_TITLE_MIN = 52;
const SEO_TITLE_MAX = 75;
const SEO_DESC_MIN = 120;
const SEO_DESC_MAX = 165;
const DANGLING_WORDS = new Set(['для', 'і', 'й', 'та', 'в', 'у', 'з', 'із', 'на', 'по', 'від', 'до', 'а', 'але', 'або', 'про', 'як', 'що']);

function trimToLength(input, maxLength) {
    const value = String(input || '').trim();
    if (value.length <= maxLength) {
        return value;
    }

    // Cut on a word boundary without adding "…": search engines shorten long
    // snippets themselves, and a forced ellipsis looks broken in results.
    const cut = value.slice(0, maxLength);
    const spaceIndex = cut.lastIndexOf(' ');
    const words = (spaceIndex > 36 ? cut.slice(0, spaceIndex) : cut).trim().split(/\s+/);
    // Do not end on a dangling preposition or conjunction ("гайд для").
    while (words.length > 1 && DANGLING_WORDS.has(words[words.length - 1].toLowerCase())) {
        words.pop();
    }
    return words.join(' ').replace(/[\s,;:—–-]+$/, '');
}

function buildSeoTitle(article) {
    const base = String(article.seoTitle || article.title || '').trim();
    if (!base) {
        return 'Біржа Каналів: практичний гайд для YouTube-креаторів';
    }

    let title = trimToLength(base, SEO_TITLE_MAX);
    if (title.length < SEO_TITLE_MIN) {
        title = trimToLength(`${title} для YouTube-креаторів`, SEO_TITLE_MAX);
    }
    return title;
}

function buildSeoDescription(article) {
    const base = String(article.seoDescription || article.excerpt || '').trim();
    const fallbackTail = 'Покрокова логіка, метрики, кейси та безпечна модель обміну аудиторією на Біржа Каналів.';
    let description = base;

    if (description.length < SEO_DESC_MIN) {
        description = `${description} ${fallbackTail}`.trim();
    }

    if (description.length > SEO_DESC_MAX) {
        description = trimToLength(description, SEO_DESC_MAX);
    }

    return description;
}

function buildCoverAlt(article) {
    const alt = String(article.coverAlt || '').trim();
    if (alt.length >= 40) {
        return alt;
    }
    return `Обкладинка статті «${article.title}» для блогу Біржа Каналів про YouTube-обміни.`;
}

function buildKeywords(article) {
    const base = Array.isArray(article.keywords) ? article.keywords : [];
    const fromTags = Array.isArray(article.tags)
        ? article.tags.map((tag) => `${String(tag).toLowerCase()} youtube`)
        : [];
    const defaults = ['біржа каналів', 'обмін каналами', 'просування youtube', 'колаборації youtube'];
    const ordered = [...base, ...fromTags, ...defaults]
        .map((value) => String(value || '').trim())
        .filter(Boolean);

    const deduped = [];
    const seen = new Set();
    for (const value of ordered) {
        const key = value.toLowerCase();
        if (seen.has(key)) continue;
        seen.add(key);
        deduped.push(value);
    }

    return deduped.slice(0, 6);
}

function normalizeRelatedSlugs(article, allArticles) {
    const ownSlug = article.slug;
    const source = Array.isArray(article.relatedSlugs) ? article.relatedSlugs : [];
    const valid = source.filter((slug, index) => (
        typeof slug === 'string'
        && slug !== ownSlug
        && allArticles.some((candidate) => candidate.slug === slug)
        && source.indexOf(slug) === index
    ));

    if (valid.length >= 3) {
        return valid.slice(0, 4);
    }

    const sourceTags = new Set(Array.isArray(article.tags) ? article.tags : []);
    const fallback = allArticles
        .filter((candidate) => candidate.slug !== ownSlug && !valid.includes(candidate.slug))
        .sort((a, b) => {
            const aShared = (a.tags || []).filter((tag) => sourceTags.has(tag)).length;
            const bShared = (b.tags || []).filter((tag) => sourceTags.has(tag)).length;
            return bShared - aShared;
        })
        .map((candidate) => candidate.slug);

    return [...valid, ...fallback].slice(0, 4);
}

function normalizeArticle(article, allArticles) {
    return {
        ...article,
        coverImage: article.coverImage || `/images/blog/${article.slug}.svg`,
        // Social networks do not render SVG previews, so every article also
        // has a 1200x630 JPEG for og:image / twitter:image.
        ogImage: article.ogImage || `/images/blog/og/${article.slug}.jpg`,
        seoTitle: buildSeoTitle(article),
        seoDescription: buildSeoDescription(article),
        coverAlt: buildCoverAlt(article),
        keywords: buildKeywords(article),
        relatedSlugs: normalizeRelatedSlugs(article, allArticles),
    };
}

const ALL_BLOG_ARTICLES = [...EXCHANGE_ARTICLES, ...SEO_GROWTH_ARTICLES, ...COLLAB_ARTICLES];

const NORMALIZED_BLOG_ARTICLES = ALL_BLOG_ARTICLES.map((article) => normalizeArticle(article, ALL_BLOG_ARTICLES));

export function getBlogArticlesPreview() {
    return NORMALIZED_BLOG_ARTICLES.map((article) => ({
        slug: article.slug,
        title: article.title,
        excerpt: article.excerpt,
        coverImage: article.coverImage,
        coverAlt: article.coverAlt,
        publishedAt: article.publishedAt,
        publishedAtIso: article.publishedAtIso,
        readTime: article.readTime,
        tags: article.tags,
    }));
}

export function getBlogArticleBySlug(slug) {
    return NORMALIZED_BLOG_ARTICLES.find((article) => article.slug === slug) || null;
}

export function getAllBlogArticles() {
    return NORMALIZED_BLOG_ARTICLES;
}

export function getRelatedBlogArticles(slug, limit = 3) {
    const source = NORMALIZED_BLOG_ARTICLES.find((article) => article.slug === slug);
    const sourceTags = new Set(source?.tags || []);
    const sourceDate = source?.publishedAtIso ? new Date(source.publishedAtIso).getTime() : 0;

    return NORMALIZED_BLOG_ARTICLES
        .filter((article) => article.slug !== slug)
        .map((article) => {
            const sharedTags = (article.tags || []).filter((tag) => sourceTags.has(tag)).length;
            const dateScore = sourceDate && article.publishedAtIso
                ? Math.max(0, 30 - Math.abs(new Date(article.publishedAtIso).getTime() - sourceDate) / (1000 * 60 * 60 * 24))
                : 0;

            return {
                ...article,
                _score: sharedTags * 10 + dateScore,
            };
        })
        .sort((a, b) => b._score - a._score)
        .slice(0, limit)
        .map((article) => ({
            slug: article.slug,
            title: article.title,
            excerpt: article.excerpt,
            coverImage: article.coverImage,
        }));
}

export function getAllBlogTags() {
    const tags = NORMALIZED_BLOG_ARTICLES.flatMap((article) => article.tags || []);
    const unique = Array.from(new Set(tags));
    return ['All', ...unique];
}

export function filterBlogArticlesByTag(tag) {
    if (!tag || tag === 'All') {
        return getBlogArticlesPreview();
    }

    return getBlogArticlesPreview().filter((article) => article.tags.includes(tag));
}

// Every article has three section illustrations in
// /images/blog/content/<slug>-section-<n>.svg.
export function getBlogVisualSectionPaths(slug) {
    if (!slug || !ALL_BLOG_ARTICLES.some((article) => article.slug === slug)) {
        return [];
    }

    return [1, 2, 3].map((index) => `/images/blog/content/${slug}-section-${index}.svg`);
}
