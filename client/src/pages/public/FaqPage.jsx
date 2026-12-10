import { useEffect } from 'react';
import PublicLayout from '../../components/layout/PublicLayout';
import { applyJsonLd, applyPageSeo, buildFaqPageJsonLd } from '../../services/seo';
import { FAQ_ITEMS } from '../../services/publicPagesContent';
import './FaqPage.css';

const faqItems = FAQ_ITEMS;

export default function FaqPage() {
    useEffect(() => {
        applyPageSeo({
            title: 'FAQ — Біржа Каналів',
            description: 'Поширені запитання про роботу Біржа Каналів: реєстрація, обмін, безпека, підтримка та підключення YouTube.',
            keywords: ['faq біржа каналів', 'питання та відповіді', 'youtube обмін', 'допомога'],
            path: '/faq',
            type: 'website',
        });
        applyJsonLd('faq-page-schema', buildFaqPageJsonLd(faqItems, '/faq'));
    }, []);

    return (
        <PublicLayout>
            <section className="faq-page">
                <div className="faq-page-inner">
                    <header className="faq-page-header">
                        <h1>FAQ</h1>
                        <p>Відповіді на найпоширеніші запитання про платформу Біржа Каналів.</p>
                    </header>

                    <div className="faq-page-list">
                        {faqItems.map((item) => (
                            <details key={item.q} className="faq-page-item">
                                <summary>{item.q}</summary>
                                <p>{item.a}</p>
                            </details>
                        ))}
                    </div>
                </div>
            </section>
        </PublicLayout>
    );
}
