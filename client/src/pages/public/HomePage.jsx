import { useEffect } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import {
    ArrowRight,
    BadgeCheck,
    BarChart3,
    CircleHelp,
    Handshake,
    Languages,
    MessageCircleMore,
    RefreshCcw,
    Rocket,
    Search,
    ShieldCheck,
    Sparkles,
    UserRoundPlus,
} from 'lucide-react';
import PublicLayout from '../../components/layout/PublicLayout';
import { HOME_FEATURED_BLOG_PREVIEWS } from '../../services/blogFeaturedPreviews';
import { getLandingCtaPaths, getLandingMetricsSummary } from '../../services/homeLanding';
import {
    HOME_FACTS,
    HOME_FAQ,
    HOME_FEATURES,
    HOME_PERSONAS,
    HOME_STEPS,
} from '../../services/publicPagesContent';
import {
    applyPageSeo,
    applyJsonLd,
    buildBlogCollectionJsonLd,
    buildFaqPageJsonLd,
    buildOrganizationJsonLd,
    buildWebsiteJsonLd,
} from '../../services/seo';
import './HomePage.css';

const stepIcons = [UserRoundPlus, Rocket, Search, Handshake];
const steps = HOME_STEPS.map((step, index) => ({ ...step, icon: stepIcons[index] }));

const featureIcons = [ShieldCheck, BarChart3, BadgeCheck, RefreshCcw, MessageCircleMore, Languages];
const features = HOME_FEATURES.map((feature, index) => ({ ...feature, icon: featureIcons[index] }));

const stats = HOME_FACTS;
const personas = HOME_PERSONAS;
const faq = HOME_FAQ;

export default function HomePage() {
    const navigate = useNavigate();
    const location = useLocation();
    const { authPath, offersPath } = getLandingCtaPaths();
    const featuredArticles = HOME_FEATURED_BLOG_PREVIEWS;

    const metricsSummary = getLandingMetricsSummary({
        stats,
        steps,
        features,
        faq,
    });

    useEffect(() => {
        applyPageSeo({
            title: 'Біржа Каналів - Біржа YouTube-обмінів для українських креаторів',
            description: 'Біржа Каналів допомагає YouTube-креаторам знаходити надійних партнерів, запускати обміни та масштабувати канал органічно.',
            keywords: [
                'YouTube обмін',
                'колаборації YouTube',
                'просування YouTube каналу',
                'партнерство для креаторів',
                'біржа каналів',
            ],
            path: '/',
            type: 'website',
        });

        applyJsonLd('home-blog-schema', buildBlogCollectionJsonLd(featuredArticles));
        applyJsonLd('home-organization-schema', buildOrganizationJsonLd());
        applyJsonLd('home-website-schema', buildWebsiteJsonLd());
        applyJsonLd('home-faq-schema', buildFaqPageJsonLd(faq, '/'));
    }, [featuredArticles]);

    useEffect(() => {
        if (!location.hash) {
            return;
        }

        const sectionId = location.hash.replace('#', '');
        const section = document.getElementById(sectionId);

        if (section) {
            section.scrollIntoView({ behavior: 'smooth', block: 'start' });
        }
    }, [location.hash]);

    return (
        <PublicLayout>
            <div className="home-page">
                <section className="hero" id="hero">
                    <div className="hero-grid section-inner">
                        <div className="hero-copy">
                            <div className="hero-badge">
                                <Sparkles size={14} /> Платформа для YouTube-креаторів
                            </div>
                            <h1 className="hero-title">
                                Обмінюйтеся
                                <span className="hero-gradient"> якісною аудиторією </span>
                                швидко та безпечно
                            </h1>
                            <p className="hero-subtitle">
                                Безкоштовний сервіс для українських YouTube-каналів: знайдіть партнера своєї ніші, домовтеся про колаборацію і підтвердьте результат.
                            </p>
                            <div className="hero-actions">
                                <button className="hero-btn primary" onClick={() => navigate(authPath)}>
                                    Почати безкоштовно
                                </button>
                                <button className="hero-btn secondary" onClick={() => navigate(offersPath)}>
                                    Дивитись пропозиції
                                </button>
                            </div>
                        </div>

                        <div className="hero-panel" aria-label="Platform highlights">
                            <h3>Що всередині платформи</h3>
                            <ul>
                                <li>Пошук партнерів за нішею, мовою та форматом</li>
                                <li>Статуси угоди від заявки до відгуку</li>
                                <li>Чат і сповіщення в реальному часі</li>
                                <li>Рейтинг довіри за історією обмінів</li>
                            </ul>
                            <div className="hero-panel-metric">
                                <strong>Безкоштовно</strong>
                                <span>без плати за участь, пропозиції чи угоди</span>
                            </div>
                        </div>
                    </div>
                </section>

                <section className="social-proof-section" data-metric-groups={metricsSummary.statCount}>
                    <div className="section-inner">
                        <p className="social-proof-title">Шукайте партнерів у своїй ніші:</p>
                        <div className="social-proof-tags">
                            <span>Education</span>
                            <span>Gaming</span>
                            <span>Tech</span>
                            <span>Lifestyle</span>
                            <span>Business</span>
                            <span>Entertainment</span>
                        </div>
                    </div>
                </section>

                <section className="stats-section" id="advantages">
                    <div className="stats-inner section-inner">
                        {stats.map((item) => (
                            <div key={item.label} className="stats-item">
                                <span className="stats-value">{item.value}</span>
                                <span className="stats-label">{item.label}</span>
                            </div>
                        ))}
                    </div>
                </section>

                <section className="personas-section" id="who-is-for">
                    <div className="section-inner">
                        <h2 className="section-title">Кому підходить</h2>
                        <p className="section-subtitle">Сценарії для різних команд і рівнів досвіду</p>
                        <div className="personas-grid">
                            {personas.map((item) => (
                                <article key={item.title} className="persona-card">
                                    <h3>{item.title}</h3>
                                    <p>{item.desc}</p>
                                </article>
                            ))}
                        </div>
                    </div>
                </section>

                <section className="steps-section" id="how-it-works">
                    <div className="section-inner">
                        <h2 className="section-title">Як це працює</h2>
                        <p className="section-subtitle">Від реєстрації до першої угоди за 4 кроки</p>
                        <div className="steps-grid">
                            {steps.map((step) => {
                                const Icon = step.icon;

                                return (
                                    <div key={step.num} className="step-card">
                                        <div className="step-num">{step.num}</div>
                                        <div className="step-icon" aria-hidden="true">
                                            <Icon size={22} strokeWidth={2.2} />
                                        </div>
                                        <h3 className="step-title">{step.title}</h3>
                                        <p className="step-desc">{step.desc}</p>
                                    </div>
                                );
                            })}
                        </div>
                    </div>
                </section>

                <section className="features-section">
                    <div className="section-inner">
                        <h2 className="section-title">Чому обирають нас</h2>
                        <p className="section-subtitle">Інструменти, які закривають повний цикл партнерства</p>
                        <div className="features-grid">
                            {features.map((feature, index) => {
                                const Icon = feature.icon;

                                return (
                                    <article key={feature.title} className="feature-card">
                                        <div className={`feature-icon tone-${(index % 6) + 1}`} aria-hidden="true">
                                            <Icon size={24} strokeWidth={2.2} />
                                        </div>
                                        <h3 className="feature-title">{feature.title}</h3>
                                        <p className="feature-desc">{feature.desc}</p>
                                    </article>
                                );
                            })}
                        </div>
                    </div>
                </section>

                <section className="compare-section">
                    <div className="section-inner compare-wrap">
                        <div className="compare-col">
                            <h3>Без платформи</h3>
                            <ul>
                                <li>Ручний пошук партнерів у десятках чатів</li>
                                <li>Складно оцінити якість аудиторії до угоди</li>
                                <li>Втрата контексту та ризик зриву домовленостей</li>
                            </ul>
                        </div>
                        <div className="compare-col better">
                            <h3>З Біржею Каналів</h3>
                            <ul>
                                <li>Каталог релевантних пропозицій і швидкий відгук</li>
                                <li>Прозорі метрики, рейтинги та історія взаємодії</li>
                                <li>Зрозумілий процес від запиту до відгуку</li>
                            </ul>
                        </div>
                    </div>
                </section>

                <section className="blog-section" id="blog">
                    <div className="section-inner">
                        <h2 className="section-title">Блог Біржа Каналів</h2>
                        <p className="section-subtitle">Практичні матеріали для зростання YouTube-каналу в 2026 році</p>
                        <div className="blog-list-action">
                            <button className="hero-btn secondary" onClick={() => navigate('/blog')}>
                                Усі статті
                            </button>
                        </div>
                        <div className="blog-grid">
                            {featuredArticles.map((article) => (
                                <article key={article.slug} className="blog-card">
                                    <img
                                        src={article.coverImage}
                                        alt={article.coverAlt}
                                        loading="lazy"
                                        decoding="async"
                                    />
                                    <div className="blog-card-body">
                                        <div className="blog-card-meta">
                                            <span>{article.publishedAt}</span>
                                            <span>{article.readTime}</span>
                                        </div>
                                        <h3>{article.title}</h3>
                                        <p>{article.excerpt}</p>
                                        <Link
                                            className="blog-link"
                                            to={`/blog/${article.slug}`}
                                            aria-label={`Read article ${article.title}`}
                                        >
                                            Читати статтю <ArrowRight size={16} />
                                        </Link>
                                    </div>
                                </article>
                            ))}
                        </div>
                    </div>
                </section>

                <section className="faq-section" id="faq">
                    <div className="section-inner">
                        <h2 className="section-title">Поширені питання</h2>
                        <div className="faq-list">
                            {faq.map((item) => (
                                <details key={item.q} className="faq-item">
                                    <summary>
                                        <CircleHelp size={16} /> {item.q}
                                    </summary>
                                    <p>{item.a}</p>
                                </details>
                            ))}
                        </div>
                    </div>
                </section>

                <section className="cta-section">
                    <div className="cta-inner">
                        <h2 className="cta-title">Готові масштабувати канал?</h2>
                        <p className="cta-subtitle">
                            Підключайте YouTube, публікуйте першу пропозицію та запускайте партнерства вже сьогодні.
                        </p>
                        <div className="cta-actions">
                            <button className="hero-btn primary" onClick={() => navigate(authPath)}>
                                Зареєструватися безкоштовно
                            </button>
                            <button className="hero-btn secondary" onClick={() => navigate(offersPath)}>
                                Переглянути каталог
                            </button>
                        </div>
                    </div>
                </section>
            </div>
        </PublicLayout>
    );
}
