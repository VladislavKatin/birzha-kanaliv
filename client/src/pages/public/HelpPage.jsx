import { useEffect } from 'react';
import PublicLayout from '../../components/layout/PublicLayout';
import { applyJsonLd, applyPageSeo, buildFaqPageJsonLd } from '../../services/seo';
import { HELP_SECTIONS } from '../../services/publicPagesContent';
import './FaqPage.css';

const helpSections = HELP_SECTIONS;

export default function HelpPage() {
    useEffect(() => {
        applyPageSeo({
            title: 'Help Center — Біржа Каналів',
            description: 'Довідковий центр Біржа Каналів: відповіді про акаунт, канали, обміни, безпеку та підтримку.',
            keywords: ['help center', 'довідка біржа каналів', 'підтримка youtube обмін'],
            path: '/help',
            type: 'website',
        });

        const faqItems = helpSections.flatMap((section) => section.items);
        applyJsonLd('help-page-faq-schema', buildFaqPageJsonLd(faqItems, '/help'));
    }, []);

    return (
        <PublicLayout>
            <section className="faq-page">
                <div className="faq-page-inner">
                    <header className="faq-page-header">
                        <h1>Help Center</h1>
                        <p>Операційні інструкції та відповіді на ключові питання по роботі платформи.</p>
                    </header>

                    <div className="faq-page-list">
                        {helpSections.map((section) => (
                            <section key={section.title}>
                                <h2 style={{ marginBottom: 12 }}>{section.title}</h2>
                                {section.items.map((item) => (
                                    <details key={item.q} className="faq-page-item">
                                        <summary>{item.q}</summary>
                                        <p>{item.a}</p>
                                    </details>
                                ))}
                            </section>
                        ))}
                    </div>
                </div>
            </section>
        </PublicLayout>
    );
}
