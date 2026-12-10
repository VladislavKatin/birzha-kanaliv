import assert from 'node:assert/strict';
import {
    filterBlogArticlesByTag,
    getAllBlogTags,
    getBlogArticleBySlug,
    getBlogArticlesPreview,
    getRelatedBlogArticles,
} from './blogArticles.js';

export function runBlogArticlesUnitTests() {
    const previews = getBlogArticlesPreview();
    assert.equal(previews.length >= 42, true);
    assert.equal(previews.some((article) => article.slug === 'how-to-get-first-1000-youtube-subscribers-2026'), true);

    const article = getBlogArticleBySlug('youtube-trust-score-and-reviews');
    assert.equal(article.tags.includes('Репутація'), true);
    assert.equal(article.sections.length > 0, true);
    assert.equal(Array.isArray(article.faq), true);
    // Charts are optional: rewritten articles only keep honest worked examples.
    assert.equal(article.chart === undefined || Array.isArray(article.chart.data), true);

    const tags = getAllBlogTags();
    assert.equal(tags.includes('All'), true);
    assert.equal(tags.includes('YouTube'), true);
    assert.equal(tags.includes('Монетизація'), true);

    const filtered = filterBlogArticlesByTag('Відгуки');
    assert.equal(filtered.length, 1);
    assert.equal(filtered[0].slug, 'youtube-trust-score-and-reviews');

    assert.equal(filterBlogArticlesByTag('All').length, previews.length);

    const related = getRelatedBlogArticles('youtube-collab-strategy-2026', 3);
    assert.equal(related.length, 3);
    assert.equal(related.some((item) => item.slug === 'youtube-collab-strategy-2026'), false);
}
