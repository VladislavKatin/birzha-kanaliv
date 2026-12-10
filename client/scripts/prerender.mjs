import fs from 'node:fs/promises';
import path from 'node:path';
import {
    buildBlogArticleFaqJsonLd,
    buildBlogArticleJsonLd,
    buildBlogCollectionJsonLd,
    buildBreadcrumbJsonLd,
    buildFaqPageJsonLd,
    buildOrganizationJsonLd,
    buildSeoPayload,
    buildWebsiteJsonLd,
} from '../src/services/seo.js';
import {
    getAllBlogArticles,
    getBlogArticlesPreview,
    getBlogArticleBySlug,
} from '../src/services/blogArticles.js';
import { HOME_FEATURED_BLOG_PREVIEWS } from '../src/services/blogFeaturedPreviews.js';
import {
    FAQ_ITEMS,
    HELP_SECTIONS,
    HOME_FACTS,
    HOME_FAQ,
    HOME_FEATURES,
    HOME_PERSONAS,
    HOME_STEPS,
    OFFERS_INTRO,
    PRIVACY_SECTIONS,
    PRIVACY_UPDATED_AT,
    TERMS_SECTIONS,
    TERMS_UPDATED_AT,
} from '../src/services/publicPagesContent.js';

const distDir = path.resolve('dist');
const templatePath = path.join(distDir, 'index.html');
const baseTemplate = await fs.readFile(templatePath, 'utf8');
const blogArticles = getAllBlogArticles();
const blogPreviews = getBlogArticlesPreview();
const buildDate = new Date().toISOString().slice(0, 10);

function escapeHtml(value) {
    return String(value || '')
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;')
        .replace(/"/g, '&quot;')
        .replace(/'/g, '&#39;');
}

function escapeAttribute(value) {
    return escapeHtml(value).replace(/`/g, '&#96;');
}

function injectHead(baseHtml, { seo, jsonLd = [] }) {
    const tags = [
        `<title>${escapeHtml(seo.title)}</title>`,
        `<meta name="description" content="${escapeAttribute(seo.description)}" />`,
        seo.keywords ? `<meta name="keywords" content="${escapeAttribute(seo.keywords)}" />` : '',
        `<meta name="robots" content="${escapeAttribute(seo.robots)}" />`,
        `<link rel="canonical" href="${escapeAttribute(seo.url)}" />`,
        `<link rel="alternate" hreflang="uk-UA" href="${escapeAttribute(seo.url)}" />`,
        `<link rel="alternate" hreflang="x-default" href="${escapeAttribute(seo.url)}" />`,
        `<meta property="og:title" content="${escapeAttribute(seo.title)}" />`,
        `<meta property="og:description" content="${escapeAttribute(seo.description)}" />`,
        `<meta property="og:type" content="${escapeAttribute(seo.type)}" />`,
        `<meta property="og:url" content="${escapeAttribute(seo.url)}" />`,
        `<meta property="og:image" content="${escapeAttribute(seo.image)}" />`,
        `<meta property="og:image:alt" content="${escapeAttribute(seo.imageAlt)}" />`,
        '<meta property="og:site_name" content="Біржа Каналів" />',
        '<meta property="og:locale" content="uk_UA" />',
        '<meta name="twitter:card" content="summary_large_image" />',
        `<meta name="twitter:title" content="${escapeAttribute(seo.title)}" />`,
        `<meta name="twitter:description" content="${escapeAttribute(seo.description)}" />`,
        `<meta name="twitter:url" content="${escapeAttribute(seo.url)}" />`,
        `<meta name="twitter:image" content="${escapeAttribute(seo.image)}" />`,
        `<meta name="twitter:image:alt" content="${escapeAttribute(seo.imageAlt)}" />`,
        ...jsonLd.map((schema, index) => `<script type="application/ld+json" id="prerender-schema-${index}">${JSON.stringify(schema)}</script>`),
    ].filter(Boolean).join('\n    ');

    const cleanedHtml = baseHtml
        .replace(/<title>[\s\S]*?<\/title>/i, '')
        .replace(/<meta name="description" content="[^"]*"\s*\/?>/i, '');

    return cleanedHtml
        .replace('</head>', `    ${tags}\n  </head>`)
        .replace(
            '<div id="root"></div>',
            '<div id="root"><!--prerender-content--></div>',
        );
}

function withRootContent(html, content) {
    return html.replace('<!--prerender-content-->', content);
}

function articleCard(article) {
    return `
        <article>
            <h2><a href="/blog/${escapeAttribute(article.slug)}">${escapeHtml(article.title)}</a></h2>
            <p>${escapeHtml(article.excerpt)}</p>
        </article>
    `;
}

const SITE_NAV_LINKS = [
    { href: '/', label: 'Головна' },
    { href: '/offers', label: 'Каталог пропозицій' },
    { href: '/blog', label: 'Блог' },
    { href: '/faq', label: 'Питання та відповіді' },
    { href: '/help', label: 'Довідка' },
    { href: '/privacy', label: 'Політика конфіденційності' },
    { href: '/terms', label: 'Умови використання' },
];

function renderSiteNav(currentPath) {
    const items = SITE_NAV_LINKS
        .filter((item) => item.href !== currentPath)
        .map((item) => `<li><a href="${escapeAttribute(item.href)}">${escapeHtml(item.label)}</a></li>`)
        .join('');
    return `<nav aria-label="Розділи сайту"><ul>${items}</ul></nav>`;
}

function renderSections(sections = []) {
    return sections.map((section) => `
        <section>
            <h2>${escapeHtml(section.title)}</h2>
            ${(section.paragraphs || []).map((paragraph) => `<p>${escapeHtml(paragraph)}</p>`).join('\n')}
            ${Array.isArray(section.bullets) && section.bullets.length > 0
                ? `<ul>${section.bullets.map((item) => `<li>${escapeHtml(item)}</li>`).join('')}</ul>`
                : ''}
        </section>
    `).join('\n');
}

function renderQuestions(items = []) {
    return items.map((item) => `
        <article>
            <h3>${escapeHtml(item.q)}</h3>
            <p>${escapeHtml(item.a)}</p>
        </article>
    `).join('\n');
}

function renderPageShell({ path: currentPath, heading, intro, meta = '', body = '', links = [] }) {
    const linksMarkup = links.length > 0
        ? `<ul>${links.map((item) => `<li><a href="${escapeAttribute(item.href)}">${escapeHtml(item.label)}</a></li>`).join('')}</ul>`
        : '';

    return `
        <main style="max-width:960px;margin:0 auto;padding:48px 20px;font-family:Arial,sans-serif;line-height:1.6;color:#102a43;">
            <header>
                <h1>${escapeHtml(heading)}</h1>
                <p>${escapeHtml(intro)}</p>
                ${meta ? `<p>${escapeHtml(meta)}</p>` : ''}
            </header>
            ${body}
            ${linksMarkup}
            ${renderSiteNav(currentPath)}
        </main>
    `;
}

function renderHomePage() {
    const featured = HOME_FEATURED_BLOG_PREVIEWS.map(articleCard).join('\n');
    const featuredSlugs = new Set(HOME_FEATURED_BLOG_PREVIEWS.map((item) => item.slug));
    const moreArticles = blogPreviews
        .filter((item) => !featuredSlugs.has(item.slug))
        .slice(0, 9)
        .map((item) => `<li><a href="/blog/${escapeAttribute(item.slug)}">${escapeHtml(item.title)}</a></li>`)
        .join('');

    return `
        <main style="max-width:1120px;margin:0 auto;padding:48px 20px;font-family:Arial,sans-serif;line-height:1.6;color:#102a43;">
            <section>
                <h1>Біржа Каналів - біржа YouTube-обмінів для українських креаторів</h1>
                <p>Безкоштовний сервіс для українських YouTube-каналів: знайдіть партнера своєї ніші, домовтеся про колаборацію і підтвердьте результат.</p>
                <p><a href="/offers">Перейти до каталогу пропозицій</a> | <a href="/blog">Перейти до блогу</a></p>
                <ul>${HOME_FACTS.map((item) => `<li><strong>${escapeHtml(item.value)}</strong> ${escapeHtml(item.label)}</li>`).join('')}</ul>
            </section>
            <section>
                <h2>Кому підходить</h2>
                ${HOME_PERSONAS.map((item) => `<h3>${escapeHtml(item.title)}</h3><p>${escapeHtml(item.desc)}</p>`).join('\n')}
            </section>
            <section>
                <h2>Як це працює</h2>
                <ol>${HOME_STEPS.map((item) => `<li><strong>${escapeHtml(item.title)}.</strong> ${escapeHtml(item.desc)}</li>`).join('')}</ol>
            </section>
            <section>
                <h2>Що є на платформі</h2>
                ${HOME_FEATURES.map((item) => `<h3>${escapeHtml(item.title)}</h3><p>${escapeHtml(item.desc)}</p>`).join('\n')}
            </section>
            <section>
                <h2>Рекомендовані статті</h2>
                ${featured}
                <h3>Ще з блогу</h3>
                <ul>${moreArticles}</ul>
                <p><a href="/blog">Усі статті блогу</a></p>
            </section>
            <section>
                <h2>Поширені питання</h2>
                ${renderQuestions(HOME_FAQ)}
            </section>
            ${renderSiteNav('/')}
        </main>
    `;
}

function renderBlogListPage() {
    return `
        <main style="max-width:960px;margin:0 auto;padding:48px 20px;font-family:Arial,sans-serif;line-height:1.6;color:#102a43;">
            <header>
                <h1>Блог Біржа Каналів</h1>
                <p>Практичні статті про YouTube-колаборації, монетизацію, trust score, SEO і системний ріст каналу.</p>
            </header>
            ${blogPreviews.map(articleCard).join('\n')}
            ${renderSiteNav('/blog')}
        </main>
    `;
}

function renderBlogArticlePage(article) {
    // Internal links to related articles help search engines discover and
    // rank the whole blog, not only the pages linked from /blog.
    const related = (article.relatedSlugs || [])
        .map((relatedSlug) => getBlogArticleBySlug(relatedSlug))
        .filter(Boolean)
        .slice(0, 4);
    const relatedMarkup = related.length > 0
        ? `<ul>${related.map((item) => `<li><a href="/blog/${escapeAttribute(item.slug)}">${escapeHtml(item.title)}</a></li>`).join('')}</ul>`
        : '';

    const faqMarkup = Array.isArray(article.faq) && article.faq.length > 0
        ? `
            <section>
                <h2>FAQ</h2>
                ${article.faq.map((item) => `
                    <article>
                        <h3>${escapeHtml(item.q)}</h3>
                        <p>${escapeHtml(item.a)}</p>
                    </article>
                `).join('\n')}
            </section>
        `
        : '';

    return `
        <main style="max-width:960px;margin:0 auto;padding:48px 20px;font-family:Arial,sans-serif;line-height:1.7;color:#102a43;">
            <article>
                <header>
                    <p>${escapeHtml(article.publishedAt)} · ${escapeHtml(article.readTime)}</p>
                    <h1>${escapeHtml(article.title)}</h1>
                    <p>${escapeHtml(article.excerpt)}</p>
                    <img src="${escapeAttribute(article.coverImage)}" alt="${escapeAttribute(article.coverAlt)}" style="width:100%;max-width:920px;height:auto;border-radius:16px;" />
                </header>
                ${article.sections.map((section) => `
                    <section>
                        <h2>${escapeHtml(section.heading)}</h2>
                        ${section.paragraphs.map((paragraph) => `<p>${escapeHtml(paragraph)}</p>`).join('\n')}
                        ${Array.isArray(section.bullets) && section.bullets.length > 0
                            ? `<ul>${section.bullets.map((item) => `<li>${escapeHtml(item)}</li>`).join('')}</ul>`
                            : ''}
                    </section>
                `).join('\n')}
                ${faqMarkup}
                <section>
                    <h2>Читайте також</h2>
                    ${relatedMarkup}
                    <p><a href="/blog">Усі статті блогу</a></p>
                </section>
            </article>
            ${renderSiteNav('')}
        </main>
    `;
}

const staticPages = [
    {
        route: '/',
        seo: buildSeoPayload({
            title: 'Біржа Каналів - Біржа YouTube-обмінів для українських креаторів',
            description: 'Біржа Каналів допомагає YouTube-креаторам знаходити надійних партнерів, запускати обміни та масштабувати канал органічно.',
            keywords: ['YouTube обмін', 'колаборації YouTube', 'просування YouTube каналу', 'партнерство для креаторів', 'біржа каналів'],
            path: '/',
            type: 'website',
        }),
        jsonLd: [
            buildBlogCollectionJsonLd(HOME_FEATURED_BLOG_PREVIEWS),
            buildOrganizationJsonLd(),
            buildWebsiteJsonLd(),
            buildFaqPageJsonLd(HOME_FAQ, '/'),
        ],
        render: renderHomePage,
    },
    {
        route: '/blog',
        seo: buildSeoPayload({
            title: 'Блог Біржа Каналів - практичні статті для росту YouTube-каналу',
            description: 'Блог Біржа Каналів: стратегії колаборацій, репутації та системного росту YouTube-каналу у 2026 році.',
            keywords: ['блог youtube', 'просування youtube', 'колаборації youtube', 'trust score youtube'],
            path: '/blog',
            type: 'website',
        }),
        jsonLd: [
            buildBlogCollectionJsonLd(blogPreviews),
            buildBreadcrumbJsonLd([
                { name: 'Головна', path: '/' },
                { name: 'Блог', path: '/blog' },
            ]),
        ],
        render: renderBlogListPage,
    },
    {
        route: '/offers',
        seo: buildSeoPayload({
            title: 'Каталог пропозицій YouTube-обміну | Біржа Каналів',
            description: 'Каталог відкритих пропозицій для YouTube-обміну: пошук партнерів за нішею, мовою та розміром каналу.',
            keywords: ['каталог youtube обмінів', 'пропозиції youtube', 'обмін аудиторією youtube', 'колаборації youtube'],
            path: '/offers',
            type: 'website',
        }),
        jsonLd: [
            buildBreadcrumbJsonLd([
                { name: 'Головна', path: '/' },
                { name: 'Каталог пропозицій', path: '/offers' },
            ]),
        ],
        render: () => renderPageShell({
            path: '/offers',
            heading: OFFERS_INTRO.heading,
            intro: OFFERS_INTRO.intro,
            body: renderSections(OFFERS_INTRO.sections.map((section) => ({ title: section.title, paragraphs: section.paragraphs }))),
            links: [
                { href: '/auth', label: 'Увійти через Google' },
                { href: '/blog/obmin-trafikom-youtube-pravyla', label: 'Що дозволено при обміні трафіком на YouTube' },
                { href: '/blog/vzayemnyi-pr-youtube-kanaliv', label: 'Взаємний піар YouTube-каналів' },
            ],
        }),
    },
    {
        route: '/faq',
        seo: buildSeoPayload({
            title: 'FAQ - Біржа Каналів',
            description: 'Відповіді на поширені питання про біржу YouTube-обмінів, безпеку угод, канали та авторизацію.',
            keywords: ['faq біржа каналів', 'питання та відповіді', 'youtube обмін', 'допомога'],
            path: '/faq',
            type: 'website',
        }),
        jsonLd: [
            buildFaqPageJsonLd(FAQ_ITEMS, '/faq'),
        ],
        render: () => renderPageShell({
            path: '/faq',
            heading: 'FAQ Біржа Каналів',
            intro: 'Відповіді на найпоширеніші запитання про платформу Біржа Каналів.',
            body: `<section>${renderQuestions(FAQ_ITEMS)}</section>`,
        }),
    },
    {
        route: '/help',
        seo: buildSeoPayload({
            title: 'Help Center - Біржа Каналів',
            description: 'Довідковий центр Біржа Каналів: авторизація, підключення каналу, відповіді по угодах та роботі з платформою.',
            keywords: ['help center', 'довідка біржа каналів', 'підтримка youtube обмін'],
            path: '/help',
            type: 'website',
        }),
        jsonLd: [
            buildFaqPageJsonLd(HELP_SECTIONS.flatMap((section) => section.items), '/help'),
        ],
        render: () => renderPageShell({
            path: '/help',
            heading: 'Help Center',
            intro: 'Інструкції та відповіді на ключові питання про роботу платформи.',
            body: HELP_SECTIONS.map((section) => `
                <section>
                    <h2>${escapeHtml(section.title)}</h2>
                    ${renderQuestions(section.items)}
                </section>
            `).join('\n'),
        }),
    },
    {
        route: '/privacy',
        seo: buildSeoPayload({
            title: 'Privacy Policy - Біржа Каналів',
            description: 'Політика конфіденційності Біржа Каналів: які дані збираються, як вони використовуються та як захищається акаунт користувача.',
            keywords: ['privacy policy', 'політика конфіденційності', 'біржа каналів', 'персональні дані'],
            path: '/privacy',
            type: 'website',
        }),
        jsonLd: [
            buildBreadcrumbJsonLd([
                { name: 'Головна', path: '/' },
                { name: 'Privacy Policy', path: '/privacy' },
            ]),
        ],
        render: () => renderPageShell({
            path: '/privacy',
            heading: 'Privacy Policy',
            intro: 'Ця Політика конфіденційності пояснює, як сервіс «Біржа Каналів» збирає, використовує, зберігає та захищає персональні дані користувачів.',
            meta: `Останнє оновлення: ${PRIVACY_UPDATED_AT}`,
            body: renderSections(PRIVACY_SECTIONS),
        }),
    },
    {
        route: '/terms',
        seo: buildSeoPayload({
            title: 'Terms of Service - Біржа Каналів',
            description: 'Умови використання Біржа Каналів: правила роботи з платформою, контентом, каналами та партнерськими взаємодіями.',
            keywords: ['terms of service', 'умови використання', 'біржа каналів', 'правила платформи'],
            path: '/terms',
            type: 'website',
        }),
        jsonLd: [
            buildBreadcrumbJsonLd([
                { name: 'Головна', path: '/' },
                { name: 'Terms of Service', path: '/terms' },
            ]),
        ],
        render: () => renderPageShell({
            path: '/terms',
            heading: 'Terms of Service',
            intro: 'Ці Умови використання регулюють доступ до сервісу «Біржа Каналів» та правила роботи користувачів на платформі.',
            meta: `Останнє оновлення: ${TERMS_UPDATED_AT}`,
            body: renderSections(TERMS_SECTIONS),
        }),
    },
];

async function writeRoute(route, html) {
    const normalized = route === '/' ? '' : route.replace(/^\/+|\/+$/g, '');
    // Write "/blog/slug" as "blog/slug.html" (not "blog/slug/index.html"):
    // Cloudflare Pages serves "x.html" at "/x" directly, while "x/index.html"
    // forces a 308 redirect to "/x/", which breaks canonical/sitemap URLs.
    const filePath = normalized
        ? path.join(distDir, `${normalized}.html`)
        : path.join(distDir, 'index.html');

    await fs.mkdir(path.dirname(filePath), { recursive: true });
    await fs.writeFile(filePath, html, 'utf8');
}

async function writeBlogSitemap() {
    const xml = `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${blogArticles.map((article) => `    <url>\n        <loc>https://birzha-kanaliv.biz.ua/blog/${article.slug}</loc>\n        <lastmod>${article.updatedAtIso || article.publishedAtIso}</lastmod>\n        <changefreq>monthly</changefreq>\n        <priority>0.7</priority>\n    </url>`).join('\n')}\n</urlset>\n`;
    await fs.writeFile(path.join(distDir, 'sitemap-blog.xml'), xml, 'utf8');
}

async function writePagesSitemap() {
    const pageMeta = [
        { route: '/', changefreq: 'daily', priority: '1.0' },
        { route: '/offers', changefreq: 'hourly', priority: '0.9' },
        { route: '/blog', changefreq: 'daily', priority: '0.8' },
        { route: '/help', changefreq: 'monthly', priority: '0.7' },
        { route: '/faq', changefreq: 'monthly', priority: '0.6' },
        { route: '/privacy', changefreq: 'yearly', priority: '0.3' },
        { route: '/terms', changefreq: 'yearly', priority: '0.3' },
    ];

    const xml = `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${pageMeta.map((page) => `    <url>\n        <loc>https://birzha-kanaliv.biz.ua${page.route === '/' ? '/' : page.route}</loc>\n        <lastmod>${buildDate}</lastmod>\n        <changefreq>${page.changefreq}</changefreq>\n        <priority>${page.priority}</priority>\n    </url>`).join('\n')}\n</urlset>\n`;
    await fs.writeFile(path.join(distDir, 'sitemap-pages.xml'), xml, 'utf8');
}

async function writeSitemapIndex() {
    const blogLastmod = blogArticles.reduce((latest, article) => {
        const modified = article.updatedAtIso || article.publishedAtIso;
        return modified > latest ? modified : latest;
    }, buildDate);

    const xml = `<?xml version="1.0" encoding="UTF-8"?>\n<sitemapindex xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n    <sitemap>\n        <loc>https://birzha-kanaliv.biz.ua/sitemap-pages.xml</loc>\n        <lastmod>${buildDate}</lastmod>\n    </sitemap>\n    <sitemap>\n        <loc>https://birzha-kanaliv.biz.ua/sitemap-blog.xml</loc>\n        <lastmod>${blogLastmod}</lastmod>\n    </sitemap>\n</sitemapindex>\n`;
    await fs.writeFile(path.join(distDir, 'sitemap.xml'), xml, 'utf8');
}

for (const page of staticPages) {
    const htmlWithHead = injectHead(baseTemplate, { seo: page.seo, jsonLd: page.jsonLd });
    await writeRoute(page.route, withRootContent(htmlWithHead, page.render()));
}

for (const article of blogArticles) {
    const seo = buildSeoPayload({
        title: article.seoTitle,
        description: article.seoDescription,
        keywords: article.keywords,
        path: `/blog/${article.slug}`,
        image: article.ogImage || article.coverImage,
        imageAlt: article.coverAlt,
        type: 'article',
    });

    const htmlWithHead = injectHead(baseTemplate, {
        seo,
        jsonLd: [
            buildBlogArticleJsonLd(article),
            buildBlogArticleFaqJsonLd(article),
            buildBreadcrumbJsonLd([
                { name: 'Головна', path: '/' },
                { name: 'Блог', path: '/blog' },
                { name: article.title, path: `/blog/${article.slug}` },
            ]),
        ].filter(Boolean),
    });

    await writeRoute(`/blog/${article.slug}`, withRootContent(htmlWithHead, renderBlogArticlePage(article)));
}

const blog404 = getBlogArticleBySlug('missing-slug');
if (blog404 !== null) {
    throw new Error('Unexpected blog lookup result while prerendering.');
}

await writeBlogSitemap();
await writePagesSitemap();
await writeSitemapIndex();
