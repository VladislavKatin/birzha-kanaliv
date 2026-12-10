import { useEffect } from 'react';
import PublicLayout from '../../components/layout/PublicLayout';
import { applyPageSeo } from '../../services/seo';
import { PRIVACY_SECTIONS, PRIVACY_UPDATED_AT } from '../../services/publicPagesContent';
import './PrivacyPolicyPage.css';

const updatedAt = PRIVACY_UPDATED_AT;

export default function PrivacyPolicyPage() {
    useEffect(() => {
        applyPageSeo({
            title: 'Privacy Policy — Біржа Каналів',
            description: 'Політика конфіденційності Біржа Каналів: які дані ми збираємо, як їх обробляємо, захищаємо та які права має користувач.',
            keywords: ['privacy policy', 'політика конфіденційності', 'біржа каналів', 'персональні дані'],
            path: '/privacy',
            type: 'website',
        });
    }, []);

    return (
        <PublicLayout>
            <section className="privacy-page">
                <div className="privacy-page-inner">
                    <header className="privacy-page-header">
                        <h1>Privacy Policy</h1>
                        <p>
                            Ця Політика конфіденційності пояснює, як сервіс «Біржа Каналів» збирає, використовує,
                            зберігає та захищає персональні дані користувачів.
                        </p>
                        <p className="privacy-updated">Останнє оновлення: {updatedAt}</p>
                    </header>

                    <article className="privacy-card">
                        {PRIVACY_SECTIONS.map((section) => (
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
