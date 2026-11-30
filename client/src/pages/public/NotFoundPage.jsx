import { useEffect } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { applyPageSeo } from '../../services/seo';

export default function NotFoundPage() {
    const navigate = useNavigate();
    const location = useLocation();

    useEffect(() => {
        applyPageSeo({
            title: 'Сторінку не знайдено — Біржа Каналів',
            description: 'Можливо, посилання застаріло або сторінку було переміщено.',
            path: location.pathname,
            robots: 'noindex,follow',
        });
    }, [location.pathname]);

    return (
        <section className="offer-details-page" style={{ padding: '40px 16px' }}>
            <div className="offer-details-shell" style={{ textAlign: 'center' }}>
                <h1>Сторінку не знайдено</h1>
                <p>Можливо, посилання застаріло або сторінку було переміщено.</p>
                <button className="btn btn-primary" onClick={() => navigate('/')}>Повернутися на головну</button>
            </div>
        </section>
    );
}
