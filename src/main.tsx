import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import App from './App';
import { SessionBootstrap } from './auth/context';
import './global.css';
import { i18nReady } from './i18n';
import { LanguageProvider } from './i18n/LanguageProvider';

// Render the app
const rootElement = document.getElementById('root')!
if (!rootElement.innerHTML) {
    const root = createRoot(rootElement)
    const render = () => root.render(
        <StrictMode>
            <LanguageProvider>
                <SessionBootstrap><App /></SessionBootstrap>
            </LanguageProvider>
        </StrictMode>,
    )
    // Without translations the app still works, so a failed download must not leave a blank page.
    void i18nReady.then(render, render)
}
