import { expect, it } from 'vitest';
import i18n, { i18nReady } from './index';

it('loads only the active language, and the next one before switching to it', async () => {
    await i18nReady;
    expect(i18n.language).toBe('en');
    expect(i18n.hasResourceBundle('ja', 'ui')).toBe(false);
    for (const namespace of ['common', 'topology', 'connectionStats', 'auth']) expect(i18n.hasResourceBundle('en', namespace)).toBe(true);
    const english = i18n.t('ui:pauseCollection');

    await i18n.changeLanguage('ja');
    expect(i18n.hasResourceBundle('ja', 'topology')).toBe(true);
    expect(i18n.hasResourceBundle('ko', 'ui')).toBe(false);
    expect(i18n.t('ui:pauseCollection')).not.toBe(english);
});
