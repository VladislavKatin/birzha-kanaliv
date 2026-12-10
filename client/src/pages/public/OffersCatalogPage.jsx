import { useCallback, useEffect, useMemo, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import toast from 'react-hot-toast';
import PublicLayout from '../../components/layout/PublicLayout';
import OfferPreviewModal from '../../components/offers/OfferPreviewModal';
import useAuthStore from '../../stores/authStore';
import api from '../../services/api';
import { buildFallbackAvatar, handleAvatarError, resolveChannelAvatar } from '../../services/avatar';
import { buildAuthRedirectPath } from '../../services/navigation';
import {
    buildOfferDetailsPath,
    buildPublicOffersQuery,
    formatPublicNumber,
    getLanguageLabel,
    getLanguageOptions,
    getLanguageSearchValue,
    getNicheLabel,
    getNicheOptions,
    getOfferTypeLabel,
    normalizeOfferDescription,
    prepareOffersForCatalog,
} from '../../services/publicOffers';
import { applyPageSeo } from '../../services/seo';
import { OFFERS_INTRO } from '../../services/publicPagesContent';
import './OffersCatalogPage.css';

function getApiErrorMessage(error, fallbackMessage) {
    return error?.response?.data?.error || fallbackMessage;
}

export default function OffersCatalogPage() {
    const navigate = useNavigate();
    const { user } = useAuthStore();
    const [offers, setOffers] = useState([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState('');
    const [filter, setFilter] = useState({ niche: '', language: '' });
    const [selectedOffer, setSelectedOffer] = useState(null);
    const [authPromptOfferId, setAuthPromptOfferId] = useState('');
    const [reloadTick, setReloadTick] = useState(0);

    const nicheOptions = useMemo(() => getNicheOptions(), []);
    const languageOptions = useMemo(() => getLanguageOptions(), []);
    const query = useMemo(() => buildPublicOffersQuery(filter), [filter]);
    const visibleOffers = useMemo(() => prepareOffersForCatalog(offers), [offers]);

    const loadOffers = useCallback(async (cancelledRef) => {
        setLoading(true);
        setError('');

        try {
            const params = new URLSearchParams(query.startsWith('?') ? query.slice(1) : query);
            const limit = 120;
            params.set('includeAll', 'true');
            params.set('limit', String(limit));

            const collectedOffers = [];
            let page = 1;
            let totalPages = 1;

            do {
                params.set('page', String(page));
                const response = await api.get(`/offers?${params.toString()}`);
                if (cancelledRef.current) {
                    return;
                }
                const pageOffers = response.data?.offers || [];
                const pagination = response.data?.pagination || {};
                totalPages = Number(pagination.pages || 1);
                collectedOffers.push(...pageOffers);
                page += 1;
            } while (page <= totalPages);

            if (cancelledRef.current) {
                return;
            }
            setOffers(collectedOffers);
        } catch (loadError) {
            if (!cancelledRef.current) {
                const message = getApiErrorMessage(loadError, 'Не вдалося завантажити каталог пропозицій.');
                setError(message);
                toast.error(message);
            }
        } finally {
            if (!cancelledRef.current) {
                setLoading(false);
            }
        }
    }, [query]);

    useEffect(() => {
        applyPageSeo({
            title: 'Каталог пропозицій обміну YouTube-каналів | Біржа Каналів',
            description: 'Переглядайте активні пропозиції обміну аудиторією між YouTube-каналами за нішами, мовами та метриками.',
            keywords: [
                'каталог youtube каналів',
                'обмін аудиторією youtube',
                'пропозиції обміну',
                'біржа каналів',
            ],
            path: '/offers',
            type: 'website',
        });
    }, []);

    useEffect(() => {
        try {
            const raw = window.localStorage.getItem('public_offers_filter');
            if (!raw) return;
            const parsed = JSON.parse(raw);
            if (typeof parsed === 'object' && parsed) {
                setFilter({
                    niche: typeof parsed.niche === 'string' ? parsed.niche : '',
                    language: typeof parsed.language === 'string' ? parsed.language : '',
                });
            }
        } catch {
            // ignore invalid local cache
        }
    }, []);

    useEffect(() => {
        const cancelledRef = { current: false };
        loadOffers(cancelledRef);

        return () => {
            cancelledRef.current = true;
        };
    }, [loadOffers, reloadTick]);

    return (
        <PublicLayout>
            <section className="offers-catalog-page">
                <div className="offers-catalog-inner">
                    <header className="offers-catalog-header">
                        <h1>Каталог пропозицій обміну</h1>
                        <p>{OFFERS_INTRO.intro}</p>
                    </header>

                    <div className="offers-catalog-filters">
                        <select
                            value={filter.niche}
                            onChange={(event) => {
                                const next = { ...filter, niche: event.target.value };
                                setFilter(next);
                                window.localStorage.setItem('public_offers_filter', JSON.stringify(next));
                            }}
                        >
                            <option value="">Ніша каналу</option>
                            {nicheOptions.map((option) => (
                                <option key={option.value} value={option.value}>
                                    {option.label}
                                </option>
                            ))}
                        </select>
                        <input
                            type="text"
                            list="offers-language-options"
                            placeholder="Мова каналу"
                            value={filter.language}
                            onChange={(event) => {
                                const next = { ...filter, language: event.target.value };
                                setFilter(next);
                                window.localStorage.setItem('public_offers_filter', JSON.stringify(next));
                            }}
                        />
                        <datalist id="offers-language-options">
                            {languageOptions.map((option) => (
                                <option key={option.code} value={getLanguageSearchValue(option)} />
                            ))}
                        </datalist>
                    </div>

                    {loading ? (
                        <div className="offers-catalog-empty">Завантаження каталогу...</div>
                    ) : error ? (
                        <div className="offers-catalog-empty">
                            <p>{error}</p>
                            <button type="button" onClick={() => setReloadTick((prev) => prev + 1)}>
                                Спробувати ще раз
                            </button>
                        </div>
                    ) : visibleOffers.length === 0 ? (
                        <div className="offers-catalog-empty">Поки немає відкритих пропозицій.</div>
                    ) : (
                        <div className="offers-catalog-grid">
                            {visibleOffers.map((offer) => (
                                <article key={offer.id} className="public-offer-card">
                                    <div className="public-offer-head">
                                        <img src={resolveChannelAvatar(offer.channel?.channelAvatar, offer.channel?.channelTitle)} data-fallback-src={buildFallbackAvatar(offer.channel?.channelTitle)} onError={handleAvatarError} alt={offer.channel?.channelTitle || 'Канал'} />
                                        <div>
                                            <h3>
                                                {offer.channel?.channelTitle || 'Канал'}
                                                {offer.__isDemo && <span className="demo-badge">DEMO</span>}
                                            </h3>
                                            <p>{formatPublicNumber(offer.channel?.subscribers)} підписників</p>
                                        </div>
                                        <span>{getOfferTypeLabel(offer.type)}</span>
                                    </div>

                                    {offer.description && (
                                        <p className="public-offer-desc">
                                            {normalizeOfferDescription(offer.description, offer.channel?.channelTitle)}
                                        </p>
                                    )}

                                    <div className="public-offer-meta">
                                        {offer.niche && <span>{getNicheLabel(offer.niche)}</span>}
                                        {offer.language && <span>{getLanguageLabel(offer.language)}</span>}
                                        {offer.minSubscribers > 0 && <span>від {formatPublicNumber(offer.minSubscribers)}</span>}
                                        {offer.channel?.totalViews > 0 && <span>{formatPublicNumber(offer.channel.totalViews)} переглядів</span>}
                                    </div>

                                    <div className="public-offer-actions">
                                        <button onClick={() => setSelectedOffer(offer)}>Переглянути</button>
                                        <button
                                            className="primary"
                                            onClick={() => {
                                                if (user) {
                                                    navigate(buildOfferDetailsPath(offer.id));
                                                    return;
                                                }
                                                setAuthPromptOfferId(offer.id);
                                            }}
                                        >
                                            Запропонувати обмін
                                        </button>
                                    </div>
                                </article>
                            ))}
                        </div>
                    )}

                    <div className="offers-catalog-guide">
                        {OFFERS_INTRO.sections.map((section) => (
                            <section key={section.title}>
                                <h2>{section.title}</h2>
                                {section.paragraphs.map((paragraph) => (
                                    <p key={paragraph}>{paragraph}</p>
                                ))}
                            </section>
                        ))}
                        <p>
                            Як підготувати канал до співпраці, читайте у{' '}
                            <Link to="/blog/obmin-trafikom-youtube-pravyla">статті про правила обміну трафіком</Link>
                            {' '}та в <Link to="/blog">блозі</Link>.
                        </p>
                    </div>
                </div>
            </section>

            {selectedOffer && (
                <OfferPreviewModal
                    offer={selectedOffer}
                    onClose={() => setSelectedOffer(null)}
                    onPropose={(offer) => {
                        setSelectedOffer(null);
                        if (user) {
                            navigate(buildOfferDetailsPath(offer.id));
                            return;
                        }
                        setAuthPromptOfferId(offer.id);
                    }}
                />
            )}
            {authPromptOfferId && (
                <div className="auth-required-modal" role="dialog" aria-modal="true">
                    <div className="auth-required-card">
                        <h3>Потрібна реєстрація</h3>
                        <p>Щоб запропонувати обмін, спочатку потрібно зареєструватися або увійти.</p>
                        <div className="auth-required-actions">
                            <button type="button" onClick={() => setAuthPromptOfferId('')}>
                                Скасувати
                            </button>
                            <button
                                type="button"
                                className="primary"
                                onClick={() => navigate(buildAuthRedirectPath(`/dashboard/offers?targetOfferId=${authPromptOfferId}`))}
                            >
                                Зареєструватися / Увійти
                            </button>
                        </div>
                    </div>
                </div>
            )}
        </PublicLayout>
    );
}
