import { useState, useEffect, useCallback } from 'react';
import useAuthStore from '../../stores/authStore';
import api from '../../services/api';
import toast from 'react-hot-toast';
import './SettingsPage.css';

const DEFAULT_PREFS = {
    email_new_proposal: true,
    email_message: true,
    email_deal_complete: true,
    telegram: false,
    webpush: false,
};

function createDefaultTelegramInfo() {
    return {
        configured: null,
        botUsername: null,
        deepLink: null,
        connected: false,
        telegramUsername: null,
        telegramChatId: null,
        telegramLinkedAt: null,
    };
}

export default function NotificationSettingsPage() {
    const { dbUser } = useAuthStore();
    const [prefs, setPrefs] = useState(DEFAULT_PREFS);
    const [saving, setSaving] = useState(false);
    const [telegramInfo, setTelegramInfo] = useState(createDefaultTelegramInfo());
    const [loadingTelegram, setLoadingTelegram] = useState(false);
    const [telegramLoadError, setTelegramLoadError] = useState('');
    const [sendingTelegramTest, setSendingTelegramTest] = useState(false);
    const [disconnectingTelegram, setDisconnectingTelegram] = useState(false);

    useEffect(() => {
        // Reset user-specific view state on account change to avoid leaking data between sessions.
        setPrefs(DEFAULT_PREFS);
        setTelegramInfo(createDefaultTelegramInfo());
        setTelegramLoadError('');

        if (dbUser?.notificationPrefs && typeof dbUser.notificationPrefs === 'object') {
            setPrefs({ ...DEFAULT_PREFS, ...dbUser.notificationPrefs });
        }
    }, [dbUser?.id, dbUser?.notificationPrefs]);

    const loadTelegramInfo = useCallback(async () => {
        if (!dbUser?.id) return;
        setLoadingTelegram(true);
        setTelegramLoadError('');
        try {
            const response = await api.get('/profile/notifications/telegram-link');
            setTelegramInfo({ ...createDefaultTelegramInfo(), ...(response.data || {}) });
        } catch (error) {
            const message = error?.response?.data?.error || 'Не вдалося отримати Telegram-налаштування';
            setTelegramLoadError(message);
            setTelegramInfo(createDefaultTelegramInfo());
            setPrefs((prev) => ({ ...prev, telegram: false }));
            toast.error(message);
        } finally {
            setLoadingTelegram(false);
        }
    }, [dbUser?.id]);

    useEffect(() => {
        if (!dbUser?.id) return;
        loadTelegramInfo();
    }, [dbUser?.id, loadTelegramInfo]);

    function toggle(key) {
        setPrefs((prev) => ({ ...prev, [key]: !prev[key] }));
    }

    function applyPreset(type) {
        if (type === 'recommended') {
            setPrefs((prev) => ({
                ...prev,
                email_new_proposal: true,
                email_message: true,
                email_deal_complete: true,
                telegram: Boolean(telegramInfo.connected),
            }));
            return;
        }
        if (type === 'important') {
            setPrefs((prev) => ({
                ...prev,
                email_new_proposal: true,
                email_message: false,
                email_deal_complete: true,
                telegram: false,
            }));
            return;
        }
        setPrefs((prev) => ({
            ...prev,
            email_new_proposal: true,
            email_message: true,
            email_deal_complete: true,
            telegram: Boolean(telegramInfo.connected),
        }));
    }

    const canToggleTelegram = telegramInfo.configured === true && telegramInfo.connected;

    function handleToggleTelegram() {
        if (!canToggleTelegram) {
            toast.error('Спочатку підключіть Telegram-бота');
            return;
        }
        toggle('telegram');
    }

    async function handleSave() {
        setSaving(true);
        try {
            const payload = { ...prefs };
            if (payload.telegram && !telegramInfo.connected) {
                toast.error('Спочатку підключіть Telegram-бота');
                setSaving(false);
                return;
            }
            // Browser push is not implemented on the server: never enable it.
            payload.webpush = false;
            await api.put('/profile/notifications', { notificationPrefs: payload });
            toast.success('Сповіщення збережено');
        } catch (error) {
            toast.error(error?.response?.data?.error || 'Не вдалося зберегти');
        } finally {
            setSaving(false);
        }
    }

    async function handleSendTelegramTest() {
        setSendingTelegramTest(true);
        try {
            await api.post('/profile/notifications/telegram-test');
            toast.success('Тестове повідомлення надіслано');
        } catch (error) {
            toast.error(error?.response?.data?.error || 'Не вдалося надіслати тест');
        } finally {
            setSendingTelegramTest(false);
        }
    }

    async function handleDisconnectTelegram() {
        setDisconnectingTelegram(true);
        try {
            await api.delete('/profile/notifications/telegram-link');
            setPrefs((prev) => ({ ...prev, telegram: false }));
            await loadTelegramInfo();
            toast.success('Telegram відключено');
        } catch (error) {
            toast.error(error?.response?.data?.error || 'Не вдалося відключити Telegram');
        } finally {
            setDisconnectingTelegram(false);
        }
    }

    return (
        <div className="settings-page">
            <div className="settings-header">
                <h1>Сповіщення</h1>
                <button className="btn btn-primary" onClick={handleSave} disabled={saving}>
                    {saving ? 'Збереження...' : 'Зберегти'}
                </button>
            </div>

            <div className="card settings-section settings-presets">
                <h3>Швидкі пресети</h3>
                <p className="section-desc">Оберіть готовий набір для швидкого старту.</p>
                <div className="settings-presets-actions">
                    <button className="btn btn-secondary btn-sm" onClick={() => applyPreset('recommended')}>
                        Рекомендовано
                    </button>
                    <button className="btn btn-secondary btn-sm" onClick={() => applyPreset('important')}>
                        Тільки важливе
                    </button>
                    <button className="btn btn-secondary btn-sm" onClick={() => applyPreset('all')}>
                        Усе доступне
                    </button>
                </div>
            </div>

            {telegramInfo.configured !== false && (
            <div className="card settings-section">
                <h3>Telegram</h3>
                <p className="section-desc">Отримуйте миттєві сповіщення через Telegram-бота</p>
                <div className="toggle-row">
                    <span>Telegram-сповіщення</span>
                    <button
                        className={`toggle-switch ${prefs.telegram ? 'on' : ''}`}
                        onClick={handleToggleTelegram}
                        disabled={!canToggleTelegram}
                        title={!canToggleTelegram ? 'Спочатку підключіть Telegram-бота' : ''}
                    >
                        <span className="toggle-thumb" />
                    </button>
                </div>
                {!!telegramLoadError && !loadingTelegram && (
                    <div className="connect-hint">{telegramLoadError}</div>
                )}
                {telegramInfo.configured === false && !loadingTelegram && !telegramLoadError && (
                    <div className="connect-hint">Telegram-бот ще не налаштований на сервері.</div>
                )}
                {telegramInfo.configured === true && (
                    <div className="connect-hint">
                        {telegramInfo.connected
                            ? `Підключено як ${telegramInfo.telegramUsername ? `@${telegramInfo.telegramUsername}` : 'Telegram-користувач'}`
                            : 'Telegram не підключений'}
                    </div>
                )}
                {telegramInfo.configured === true && telegramInfo.deepLink && (
                    <div className="settings-actions-row">
                        <a className="btn btn-secondary btn-sm" href={telegramInfo.deepLink} target="_blank" rel="noopener noreferrer">
                            Підключити Telegram
                        </a>
                        <button className="btn btn-secondary btn-sm" onClick={loadTelegramInfo} disabled={loadingTelegram}>
                            {loadingTelegram ? 'Оновлення...' : 'Оновити статус'}
                        </button>
                        <button className="btn btn-secondary btn-sm" onClick={handleSendTelegramTest} disabled={!telegramInfo.connected || sendingTelegramTest}>
                            {sendingTelegramTest ? 'Надсилання...' : 'Тест повідомлення'}
                        </button>
                        <button className="btn btn-danger btn-sm" onClick={handleDisconnectTelegram} disabled={!telegramInfo.connected || disconnectingTelegram}>
                            {disconnectingTelegram ? 'Відключення...' : 'Відключити'}
                        </button>
                    </div>
                )}
            </div>
            )}

            <div className="card settings-section">
                <h3>Email-сповіщення</h3>
                <p className="section-desc">Оберіть, про що вас сповіщати на email{dbUser?.email ? ` (${dbUser.email})` : ''}</p>
                <div className="toggle-row">
                    <span>Нова пропозиція обміну</span>
                    <button className={`toggle-switch ${prefs.email_new_proposal ? 'on' : ''}`} onClick={() => toggle('email_new_proposal')}>
                        <span className="toggle-thumb" />
                    </button>
                </div>
                <div className="toggle-row">
                    <span>Нове повідомлення в чаті</span>
                    <button className={`toggle-switch ${prefs.email_message ? 'on' : ''}`} onClick={() => toggle('email_message')}>
                        <span className="toggle-thumb" />
                    </button>
                </div>
                <div className="toggle-row">
                    <span>Завершення угоди</span>
                    <button className={`toggle-switch ${prefs.email_deal_complete ? 'on' : ''}`} onClick={() => toggle('email_deal_complete')}>
                        <span className="toggle-thumb" />
                    </button>
                </div>
            </div>
        </div>
    );
}



