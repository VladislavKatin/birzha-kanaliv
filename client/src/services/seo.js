const BASE_URL = 'https://birzha-kanaliv.biz.ua';

function toAbsoluteUrl(path) {
    if (!path) {
        return BASE_URL;
    }

    if (path.startsWith('http://') || path.startsWith('https://')) {
        return path;
    }

    return `${BASE_URL}${path.startsWith('/') ? path : `/${path}`}`;
}

export function buildSeoPayload(input = {}) {
    const title = input.title || 'Біржа Каналів';
    const description = input.description || 'Платформа Біржа Каналів';
    const keywords = Array.isArray(input.keywords) ? input.keywords.join(', ') : '';
    const url = toAbsoluteUrl(input.path || '/');
    const image = toAbsoluteUrl(input.image || '/icons/icon-512.png');
    const imageAlt = input.imageAlt || title;

    return {
        title,
        description,
        keywords,
        url,
        image,
        imageAlt,
        type: input.type || 'website',
        robots: input.robots || 'index,follow,max-image-preview:large',
    };
}

export function buildBlogCollectionJsonLd(articles = []) {
    return {
        '@context': 'https://schema.org',
        '@type': 'Blog',
        '@id': `${BASE_URL}/blog#blog`,
        name: 'Блог Біржа Каналів',
        description: 'Практичні матеріали для розвитку YouTube-каналу',
        url: `${BASE_URL}/blog`,
        inLanguage: 'uk-UA',
        blogPost: articles.map(article => ({
            '@type': 'BlogPosting',
            headline: article.title,
            description: article.excerpt,
            image: toAbsoluteUrl(article.ogImage || article.coverImage),
            datePublished: article.publishedAtIso || article.publishedAt,
            url: `${BASE_URL}/blog/${article.slug}`,
        })),
    };
}

export function buildBlogArticleJsonLd(article) {
    if (!article) {
        return null;
    }

    return {
        '@context': 'https://schema.org',
        '@type': 'BlogPosting',
        headline: article.title,
        description: article.seoDescription,
        image: toAbsoluteUrl(article.ogImage || article.coverImage),
        datePublished: article.publishedAtIso || article.publishedAt,
        dateModified: article.updatedAtIso || article.publishedAtIso || article.publishedAt,
        author: {
            '@type': 'Organization',
            name: 'Біржа Каналів',
            url: BASE_URL,
        },
        publisher: {
            '@type': 'Organization',
            name: 'Біржа Каналів',
            logo: {
                '@type': 'ImageObject',
                url: toAbsoluteUrl('/icons/icon-512.png'),
            },
        },
        mainEntityOfPage: `${BASE_URL}/blog/${article.slug}`,
        inLanguage: 'uk-UA',
    };
}

export function buildBlogArticleFaqJsonLd(article) {
    if (!article || !Array.isArray(article.faq) || article.faq.length === 0) {
        return null;
    }

    return {
        '@context': 'https://schema.org',
        '@type': 'FAQPage',
        mainEntity: article.faq.map((item) => ({
            '@type': 'Question',
            name: item.q,
            acceptedAnswer: {
                '@type': 'Answer',
                text: item.a,
            },
        })),
    };
}

export function buildFaqPageJsonLd(items = [], pagePath = '/faq') {
    const entries = Array.isArray(items) ? items : [];

    return {
        '@context': 'https://schema.org',
        '@type': 'FAQPage',
        url: toAbsoluteUrl(pagePath),
        mainEntity: entries.map((item) => ({
            '@type': 'Question',
            name: item.q,
            acceptedAnswer: {
                '@type': 'Answer',
                text: item.a,
            },
        })),
    };
}

export function buildOrganizationJsonLd() {
    return {
        '@context': 'https://schema.org',
        '@type': 'Organization',
        name: 'Біржа Каналів',
        url: BASE_URL,
        logo: toAbsoluteUrl('/icons/icon-512.png'),
        contactPoint: {
            '@type': 'ContactPoint',
            contactType: 'customer support',
            email: 'vladkatintam@gmail.com',
            availableLanguage: ['uk', 'ru', 'en'],
        },
    };
}

export function buildWebsiteJsonLd() {
    return {
        '@context': 'https://schema.org',
        '@type': 'WebSite',
        name: 'Біржа Каналів',
        url: BASE_URL,
        inLanguage: 'uk-UA',
        potentialAction: {
            '@type': 'SearchAction',
            target: `${BASE_URL}/offers`,
            'query-input': 'required name=search_term_string',
        },
    };
}

export function buildBreadcrumbJsonLd(items = []) {
    const list = Array.isArray(items) ? items : [];
    return {
        '@context': 'https://schema.org',
        '@type': 'BreadcrumbList',
        itemListElement: list.map((item, index) => ({
            '@type': 'ListItem',
            position: index + 1,
            name: item.name,
            item: toAbsoluteUrl(item.path || '/'),
        })),
    };
}

function upsertMeta(selector, attrName, attrValue, content) {
    if (!document) {
        return;
    }

    let tag = document.querySelector(selector);

    if (!tag) {
        tag = document.createElement('meta');
        tag.setAttribute(attrName, attrValue);
        document.head.appendChild(tag);
    }

    tag.setAttribute('content', content);
}

export function applyPageSeo(input = {}) {
    if (typeof document === 'undefined') {
        return buildSeoPayload(input);
    }

    const payload = buildSeoPayload(input);
    document.title = payload.title;

    upsertMeta('meta[name="description"]', 'name', 'description', payload.description);
    upsertMeta('meta[name="keywords"]', 'name', 'keywords', payload.keywords);
    upsertMeta('meta[property="og:title"]', 'property', 'og:title', payload.title);
    upsertMeta('meta[property="og:description"]', 'property', 'og:description', payload.description);
    upsertMeta('meta[property="og:type"]', 'property', 'og:type', payload.type);
    upsertMeta('meta[property="og:url"]', 'property', 'og:url', payload.url);
    upsertMeta('meta[property="og:image"]', 'property', 'og:image', payload.image);
    upsertMeta('meta[property="og:image:alt"]', 'property', 'og:image:alt', payload.imageAlt);
    upsertMeta('meta[name="twitter:card"]', 'name', 'twitter:card', 'summary_large_image');
    upsertMeta('meta[name="twitter:title"]', 'name', 'twitter:title', payload.title);
    upsertMeta('meta[name="twitter:description"]', 'name', 'twitter:description', payload.description);
    upsertMeta('meta[name="twitter:url"]', 'name', 'twitter:url', payload.url);
    upsertMeta('meta[name="twitter:image"]', 'name', 'twitter:image', payload.image);
    upsertMeta('meta[name="twitter:image:alt"]', 'name', 'twitter:image:alt', payload.imageAlt);
    upsertMeta('meta[name="robots"]', 'name', 'robots', payload.robots);
    upsertMeta('meta[property="og:site_name"]', 'property', 'og:site_name', 'Біржа Каналів');
    upsertMeta('meta[property="og:locale"]', 'property', 'og:locale', 'uk_UA');

    let canonical = document.querySelector('link[rel="canonical"]');

    if (!canonical) {
        canonical = document.createElement('link');
        canonical.setAttribute('rel', 'canonical');
        document.head.appendChild(canonical);
    }

    canonical.setAttribute('href', payload.url);

    function upsertAlternate(hrefLang, href) {
        const selector = `link[rel="alternate"][hreflang="${hrefLang}"]`;
        let tag = document.querySelector(selector);
        if (!tag) {
            tag = document.createElement('link');
            tag.setAttribute('rel', 'alternate');
            tag.setAttribute('hreflang', hrefLang);
            document.head.appendChild(tag);
        }
        tag.setAttribute('href', href);
    }

    upsertAlternate('uk-UA', payload.url);
    upsertAlternate('x-default', payload.url);

    return payload;
}

export function applyJsonLd(id, schemaObject) {
    if (typeof document === 'undefined' || !schemaObject) {
        return;
    }

    const existing = document.getElementById(id);

    if (existing) {
        existing.remove();
    }

    const script = document.createElement('script');
    script.id = id;
    script.type = 'application/ld+json';
    script.textContent = JSON.stringify(schemaObject);
    document.head.appendChild(script);
}
