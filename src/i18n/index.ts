import i18n, { type BackendModule, type ResourceKey } from 'i18next';
import { initReactI18next } from 'react-i18next';
import { readLanguagePreference, resolveLanguage } from './detect';
import { fallbackLanguage, isSupportedLanguage, supportedLanguages, type SupportedLanguage } from './languages';

const namespaces = [
    'android',
    'auth',
    'bypass',
    'certificates',
    'common',
    'config',
    'connectionStats',
    'connections',
    'diagnostics',
    'dns',
    'gateway',
    'group',
    'home',
    'inbound',
    'login',
    'nav',
    'node',
    'routing',
    'systemNetwork',
    'topology',
    'trafficControl',
    'ui',
    'webui',
] as const;

type Locale = Record<typeof namespaces[number], ResourceKey>;

/** One chunk per language, so a browser downloads only the one it shows. */
const locales: Record<SupportedLanguage, () => Promise<{ default: Locale }>> = {
    en: () => import('./locales/en'),
    ja: () => import('./locales/ja'),
    ko: () => import('./locales/ko'),
};

const localeBackend: BackendModule = {
    type: 'backend',
    init: () => undefined,
    read(language, namespace, callback) {
        const load = locales[isSupportedLanguage(language) ? language : fallbackLanguage];
        load()
            // English text is still usable when another language fails to download.
            .catch(() => locales[fallbackLanguage]())
            .then(
                locale => callback(null, locale.default[namespace as keyof Locale]),
                (error: Error) => callback(error, null),
            );
    },
};

/** Settles once the initial language is loaded; components must not render before it. */
export const i18nReady = i18n.use(localeBackend).use(initReactI18next).init({
    lng: resolveLanguage(readLanguagePreference()),
    // `npm run i18n:check` keeps every language complete, so no second one is loaded as a fallback.
    fallbackLng: false,
    supportedLngs: [...supportedLanguages],
    ns: [...namespaces],
    defaultNS: 'common',
    interpolation: {
        escapeValue: false,
    },
    returnEmptyString: false,
});

export default i18n;
