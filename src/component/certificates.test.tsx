import { act } from 'react';
import { createRoot } from 'react-dom/client';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { base64ToBytes } from '@/common/base64';
import { textToBase64 } from '@/common/x509';
import { ecdsa, mldsa44, rsa } from '@/common/x509.fixtures';
import { createDefaultTransport } from '@/contract/inbound';
import { TLSAutoCAEditor } from '@/docs/inbound/tls-auto-editor';
import { CertificateBundleEditor } from './certificates';

vi.mock('react-i18next', () => ({ useTranslation: () => ({ t: (key: string) => key }) }));

let host: HTMLDivElement;
let root: ReturnType<typeof createRoot>;
let value: string | undefined;
const render = (disabled = false) => root.render(<CertificateBundleEditor title="CA" valueBase64={value} disabled={disabled} onChange={(next) => { value = next; render(disabled); }} />);
const show = (next?: string, disabled?: boolean) => act(async () => { value = next; render(disabled); });
const button = (label: string) => host.querySelector<HTMLButtonElement>(`button[aria-label^="${label}"]`);
const text = () => new TextDecoder().decode(base64ToBytes(value));
const paste = async (pem: string) => {
    await act(async () => {
        const input = host.querySelector('textarea')!;
        Object.getOwnPropertyDescriptor(HTMLTextAreaElement.prototype, 'value')!.set!.call(input, pem);
        input.dispatchEvent(new Event('input', { bubbles: true }));
    });
    await act(async () => button('add')!.click());
};

beforeEach(() => {
    host = document.createElement('div');
    document.body.append(host);
    root = createRoot(host);
});
afterEach(() => { act(() => root.unmount()); host.remove(); });

it('adds and removes single certificates of a bundle', async () => {
    await show();
    await paste(ecdsa);
    expect(text()).toBe(ecdsa);
    await paste(`${ecdsa}${rsa}-----BEGIN PRIVATE KEY-----\nc2VjcmV0\n-----END PRIVATE KEY-----`);
    expect(text()).toBe(ecdsa + rsa);
    expect(host.textContent).toContain('ECDSA P-256');
    expect(host.textContent).toContain('RSA 2048');
    await act(async () => button('removeCertificate')!.click());
    expect(text()).toBe(rsa);
    await act(async () => button('removeCertificate')!.click());
    expect(value).toBe('');
});

it('refuses text without a readable certificate', async () => {
    await show();
    await paste('not a certificate');
    expect(host.textContent).toContain('certificateInvalid');
    expect(value).toBeUndefined();
});

it('shows unreadable saved text so that it can be removed', async () => {
    await show(textToBase64('broken'));
    expect(host.textContent).toContain('certificateUnreadable');
    await act(async () => button('removeCertificate')!.click());
    expect(value).toBe('');
});

it('only shows the certificates when it is not editable', async () => {
    await show(textToBase64(mldsa44), true);
    expect(host.textContent).toContain('ML-DSA-44');
    expect(host.querySelector('button, textarea')).toBeNull();
});

it('describes the CA of an automatic TLS listener and clears it for replacement', async () => {
    const transport = createDefaultTransport('tls_auto');
    if (transport.type !== 'tls_auto') throw new Error('unexpected transport');
    const onChange = vi.fn();
    const editor = (caCertBase64: string) => <TLSAutoCAEditor value={{ ...transport.tls_auto, caCertBase64, caKeyBase64: caCertBase64 && 'a2V5' }} onChange={onChange} />;
    await act(async () => root.render(editor('')));
    expect(host.textContent).toContain('caPendingGenerate');
    expect(host.querySelector('button')).toBeNull();
    await act(async () => root.render(editor(textToBase64(mldsa44))));
    expect(host.textContent).toContain('ML-DSA-44');
    await act(async () => host.querySelector('button')!.click());
    expect(onChange).toHaveBeenCalledWith({ ...transport.tls_auto, caCertBase64: '', caKeyBase64: '' });
});

it('shows the additional CAs of an older Core without offering a replacement', async () => {
    const value = { serverNames: [], cas: [{ caCertBase64: textToBase64(ecdsa) }, { caCertBase64: textToBase64(mldsa44) }] };
    await act(async () => root.render(<TLSAutoCAEditor value={value} onChange={vi.fn()} />));
    expect(host.textContent).toContain('ECDSA P-256');
    expect(host.textContent).toContain('ML-DSA-44');
    expect(host.textContent).not.toContain('caPendingGenerate');
    expect(host.querySelector('button')).toBeNull();
});
