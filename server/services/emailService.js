const { User } = require('../models');
const { getDefaultClientUrl } = require('../config/clientOrigins');
const { logInfo, logWarn, logError } = require('./logger');

/**
 * Email notifications via Resend (https://resend.com).
 * Free plan: 3,000 emails/month, 100/day. Needs RESEND_API_KEY in env;
 * without it every call is a silent no-op, so the site works either way.
 *
 * Optional env:
 *   EMAIL_FROM  - sender, default "Біржа Каналів <noreply@birzha-kanaliv.biz.ua>"
 */

const RESEND_ENDPOINT = 'https://api.resend.com/emails';
const DEFAULT_FROM = 'Біржа Каналів <noreply@birzha-kanaliv.biz.ua>';

// Chat messages can come in bursts: send at most one email per chat per
// recipient in this window, so a conversation does not flood the inbox.
const MESSAGE_EMAIL_COOLDOWN_MS = 30 * 60 * 1000;
const recentMessageEmails = new Map();

const PREF_KEYS = {
    new_proposal: 'email_new_proposal',
    message: 'email_message',
    deal_complete: 'email_deal_complete',
};

function isEmailConfigured() {
    return Boolean(String(process.env.RESEND_API_KEY || '').trim());
}

function escapeHtml(value) {
    return String(value || '')
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;')
        .replace(/"/g, '&quot;')
        .replace(/'/g, '&#39;');
}

function buildAbsoluteLink(link) {
    const base = String(process.env.FRONTEND_URL || getDefaultClientUrl()).replace(/\/+$/, '');
    if (!link) return `${base}/dashboard`;
    if (/^https?:\/\//i.test(link)) return link;
    return `${base}${link.startsWith('/') ? link : `/${link}`}`;
}

function buildEmailHtml({ title, text, actionLabel, actionUrl }) {
    const settingsUrl = buildAbsoluteLink('/settings/notifications');
    return `<!doctype html>
<html lang="uk">
<body style="margin:0;padding:0;background:#f4f4f7;font-family:Arial,Helvetica,sans-serif;color:#1f2937;">
  <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="padding:24px 12px;">
    <tr><td align="center">
      <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="max-width:520px;background:#ffffff;border-radius:12px;padding:28px;">
        <tr><td style="font-size:14px;color:#6366f1;font-weight:bold;padding-bottom:12px;">Біржа Каналів</td></tr>
        <tr><td style="font-size:20px;font-weight:bold;padding-bottom:12px;">${escapeHtml(title)}</td></tr>
        <tr><td style="font-size:15px;line-height:1.5;padding-bottom:24px;">${escapeHtml(text)}</td></tr>
        <tr><td>
          <a href="${escapeHtml(actionUrl)}" style="display:inline-block;background:#4f46e5;color:#ffffff;text-decoration:none;padding:12px 20px;border-radius:8px;font-weight:bold;">${escapeHtml(actionLabel)}</a>
        </td></tr>
        <tr><td style="font-size:12px;color:#9ca3af;padding-top:28px;line-height:1.5;">
          Ви отримали цей лист, бо увімкнули email-сповіщення на birzha-kanaliv.biz.ua.
          <a href="${escapeHtml(settingsUrl)}" style="color:#6b7280;">Налаштувати сповіщення</a>
        </td></tr>
      </table>
    </td></tr>
  </table>
</body>
</html>`;
}

async function sendEmail({ to, subject, html, text }) {
    if (!isEmailConfigured()) {
        return { ok: false, reason: 'not_configured' };
    }

    try {
        const response = await fetch(RESEND_ENDPOINT, {
            method: 'POST',
            headers: {
                Authorization: `Bearer ${String(process.env.RESEND_API_KEY).trim()}`,
                'Content-Type': 'application/json',
            },
            body: JSON.stringify({
                from: String(process.env.EMAIL_FROM || '').trim() || DEFAULT_FROM,
                to: [to],
                subject,
                html,
                text,
            }),
        });

        if (!response.ok) {
            const body = await response.text().catch(() => '');
            logWarn('email.send.rejected', { status: response.status, body: body.slice(0, 300) });
            return { ok: false, reason: `http_${response.status}` };
        }

        return { ok: true };
    } catch (error) {
        logError('email.send.failed', { error });
        return { ok: false, reason: 'network_error' };
    }
}

function isCoolingDown(key) {
    const now = Date.now();
    const last = recentMessageEmails.get(key);
    if (last && now - last < MESSAGE_EMAIL_COOLDOWN_MS) {
        return true;
    }
    recentMessageEmails.set(key, now);

    // Keep the map small on a long-running process.
    if (recentMessageEmails.size > 5000) {
        for (const [entryKey, timestamp] of recentMessageEmails) {
            if (now - timestamp > MESSAGE_EMAIL_COOLDOWN_MS) recentMessageEmails.delete(entryKey);
        }
    }
    return false;
}

/**
 * Send a notification email to a user if they have this kind enabled.
 * Never throws: notification problems must not break the main request.
 *
 * @param {string} userId
 * @param {'new_proposal'|'message'|'deal_complete'} kind
 * @param {{ subject: string, title: string, text: string, link: string, actionLabel?: string, throttleKey?: string }} content
 */
async function sendEmailNotificationToUser(userId, kind, content) {
    try {
        if (!isEmailConfigured() || !userId) {
            return { ok: false, reason: 'not_configured_or_user_missing' };
        }

        const prefKey = PREF_KEYS[kind];
        if (!prefKey) return { ok: false, reason: 'unknown_kind' };

        const user = await User.findByPk(userId, { attributes: ['id', 'email', 'role', 'notificationPrefs'] });
        if (!user?.email || user.role === 'suspended') {
            return { ok: false, reason: 'user_unavailable' };
        }

        const prefs = user.notificationPrefs || {};
        // Email notifications are on by default; only an explicit false turns them off.
        if (prefs[prefKey] === false) {
            return { ok: false, reason: 'disabled_by_user' };
        }

        if (content.throttleKey && isCoolingDown(`${userId}:${content.throttleKey}`)) {
            return { ok: false, reason: 'throttled' };
        }

        const actionUrl = buildAbsoluteLink(content.link);
        const result = await sendEmail({
            to: user.email,
            subject: content.subject,
            html: buildEmailHtml({
                title: content.title,
                text: content.text,
                actionLabel: content.actionLabel || 'Відкрити в кабінеті',
                actionUrl,
            }),
            text: `${content.title}\n\n${content.text}\n\n${actionUrl}`,
        });

        if (result.ok) {
            logInfo('email.notification.sent', { userId, kind });
        }
        return result;
    } catch (error) {
        logError('email.notification.failed', { userId, kind, error });
        return { ok: false, reason: 'exception' };
    }
}

module.exports = {
    isEmailConfigured,
    sendEmail,
    sendEmailNotificationToUser,
    buildEmailHtml,
    buildAbsoluteLink,
};
