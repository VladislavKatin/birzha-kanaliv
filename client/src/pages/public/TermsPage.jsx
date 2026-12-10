import { useEffect } from 'react';
import PublicLayout from '../../components/layout/PublicLayout';
import { applyPageSeo } from '../../services/seo';
import { TERMS_SECTIONS, TERMS_UPDATED_AT } from '../../services/publicPagesContent';
import './TermsPage.css';

const updatedAt = TERMS_UPDATED_AT;

export default function TermsPage() {
    useEffect(() => {
        applyPageSeo({
            title: 'Terms of Service — Біржа Каналів',
            description: 'Умови використання Біржа Каналів: правила користування платформою, права, обмеження та відповідальність сторін.',
            keywords: ['terms of service', 'умови використання', 'біржа каналів', 'правила платформи'],
            path: '/terms',
            type: 'website',
        });
    }, []);

    return (
        <PublicLayout>
            <section className="terms-page">
                <div className="terms-page-inner">
                    <header className="terms-page-header">
                        <h1>Terms of Service</h1>
                        <p>
                            Ці Умови використання регулюють доступ до сервісу «Біржа Каналів»
                            та правила роботи користувачів на платформі.
                        </p>
                        <p className="terms-updated">Останнє оновлення: {updatedAt}</p>
                    </header>

                    <article className="terms-card">
                        {TERMS_SECTIONS.map((section) => (
                            <section key={section.title}>
                                <h2>{section.title}</h2>
                                {(section.paragraphs || []).map((paragraph) => (
                                    <p key={paragraph}>{paragraph}</p>
                                ))}
                                {Array.isArray(section.bullets) && section.bullets.length > 0 && (
                                    <ul>
                                        {section.bullets.map((item) => (
                                            <li key={item}>{item}</li>
                                        ))}
                                    </ul>
                                )}
                            </section>
                        ))}
                    </article>
                </div>
            </section>
        </PublicLayout>
    );
}
