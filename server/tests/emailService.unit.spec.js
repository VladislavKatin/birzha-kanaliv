const assert = require('node:assert/strict');

async function runEmailServiceUnitTests() {
    const previousKey = process.env.RESEND_API_KEY;
    const previousFrontend = process.env.FRONTEND_URL;

    try {
        delete process.env.RESEND_API_KEY;
        process.env.FRONTEND_URL = 'https://example.test/';

        const {
            isEmailConfigured,
            sendEmail,
            sendEmailNotificationToUser,
            buildEmailHtml,
            buildAbsoluteLink,
        } = require('../services/emailService');

        // Without an API key email is a silent no-op.
        assert.equal(isEmailConfigured(), false);
        const sent = await sendEmail({ to: 'a@example.test', subject: 's', html: '<p>x</p>', text: 'x' });
        assert.deepEqual(sent, { ok: false, reason: 'not_configured' });
        const notified = await sendEmailNotificationToUser('11111111-1111-4111-8111-111111111111', 'message', {
            subject: 's', title: 't', text: 'x', link: '/x',
        });
        assert.equal(notified.ok, false);

        // Links are made absolute against the frontend URL.
        assert.equal(buildAbsoluteLink('/swaps/incoming'), 'https://example.test/swaps/incoming');
        assert.equal(buildAbsoluteLink('exchanges'), 'https://example.test/exchanges');
        assert.equal(buildAbsoluteLink('https://other.test/a'), 'https://other.test/a');

        // User-provided text (channel titles) is HTML-escaped.
        const html = buildEmailHtml({
            title: '<script>alert(1)</script>',
            text: 'Канал «A & B»',
            actionLabel: 'Open',
            actionUrl: 'https://example.test/x?a=1&b=2',
        });
        assert.equal(html.includes('<script>'), false);
        assert.equal(html.includes('&lt;script&gt;'), true);
        assert.equal(html.includes('A &amp; B'), true);
    } finally {
        if (previousKey === undefined) delete process.env.RESEND_API_KEY;
        else process.env.RESEND_API_KEY = previousKey;
        if (previousFrontend === undefined) delete process.env.FRONTEND_URL;
        else process.env.FRONTEND_URL = previousFrontend;
    }
}

module.exports = {
    runEmailServiceUnitTests,
};
