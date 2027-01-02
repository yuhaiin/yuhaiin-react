import { base64ToBytes } from '@/common/base64';
import { certificateFingerprint, parsePEMCertificates, textToBase64, type PEMCertificate } from '@/common/x509';
import { Badge } from '@/ui/badge';
import { Button } from '@/ui/button';
import { Textarea } from '@/ui/input';
import { Plus, Trash } from 'lucide-react';
import { useEffect, useId, useState, type FC } from 'react';
import { useTranslation } from 'react-i18next';

const decodeText = (value: string | undefined) => new TextDecoder().decode(base64ToBytes(value));

const CertificateCard: FC<{ certificate: PEMCertificate; onRemove?: () => void }> = ({ certificate, onRemove }) => {
    const { t } = useTranslation('ui');
    const { info, der, pem } = certificate;
    const [fingerprint, setFingerprint] = useState<string>();
    useEffect(() => {
        let current = true;
        void certificateFingerprint(der).then(value => { if (current) setFingerprint(value); });
        return () => { current = false; };
        // eslint-disable-next-line react-hooks/exhaustive-deps -- der is decoded from pem on every render
    }, [pem]);

    const title = info?.name ?? t('certificateUnreadable');
    const [now] = useState(Date.now);
    const status = !info ? undefined
        : info.notAfter.getTime() <= now ? t('certificateExpired')
            : info.notBefore.getTime() > now ? t('certificateNotYetValid') : undefined;
    const rows: [string, string, boolean?][] = info ? [
        [t('certificateSubject'), info.subject],
        [t('certificateIssuer'), info.issuer],
        [t('certificateKeyAlgorithm'), info.keyAlgorithm],
        [t('certificateValidity'), `${info.notBefore.toLocaleDateString()} – ${info.notAfter.toLocaleDateString()}`],
        [t('certificateSerial'), info.serial, true],
        ...(fingerprint ? [[t('certificateFingerprint'), fingerprint, true] as [string, string, boolean]] : []),
    ] : [];
    return (
        <div className="grid min-w-0 gap-2 rounded-ui-md border border-ui-border p-3">
            <div className="flex min-h-8 items-center justify-between gap-2">
                <div className="flex min-w-0 flex-wrap items-center gap-2">
                    <span className="min-w-0 break-words text-sm font-medium text-ui-heading">{title}</span>
                    {status && <Badge variant="danger">{status}</Badge>}
                </div>
                {onRemove && (
                    <Button variant="ghost" size="icon" className="shrink-0 text-ui-muted hover:text-ui-danger" aria-label={`${t('removeCertificate')}: ${title}`} onClick={onRemove}>
                        <Trash size={16} />
                    </Button>
                )}
            </div>
            {rows.length > 0 && (
                <dl className="grid grid-cols-1 gap-x-4 gap-y-1 text-sm sm:grid-cols-[max-content_minmax(0,1fr)]">
                    {rows.map(([label, value, code]) => (
                        <div key={label} className="contents">
                            <dt className="text-ui-muted">{label}</dt>
                            <dd className={code ? 'm-0 break-all font-mono text-xs leading-5' : 'm-0 break-words'}>{value}</dd>
                        </div>
                    ))}
                </dl>
            )}
        </div>
    );
};

/** Shows the certificates of a Base64-encoded PEM text. */
export const CertificateDetails: FC<{ valueBase64: string | undefined }> = ({ valueBase64 }) => (
    <>{parsePEMCertificates(decodeText(valueBase64)).map((certificate, index) => <CertificateCard key={index} certificate={certificate} />)}</>
);

/** Edits a Base64-encoded PEM bundle one certificate at a time. */
export const CertificateBundleEditor: FC<{
    title: string;
    valueBase64: string | undefined;
    disabled?: boolean;
    onChange: (valueBase64: string) => void;
}> = ({ title, valueBase64, disabled, onChange }) => {
    const { t } = useTranslation('ui');
    const id = useId();
    const [draft, setDraft] = useState('');
    const [error, setError] = useState('');
    const text = decodeText(valueBase64);
    const certificates = parsePEMCertificates(text);
    // Without a certificate in it, saved text would otherwise be invisible and could not be removed.
    const unreadable = certificates.length === 0 && text.trim() !== '';

    const add = () => {
        const added = parsePEMCertificates(draft);
        if (added.length === 0 || added.some(({ info }) => !info)) {
            setError(t('certificateInvalid'));
            return;
        }
        // Only the certificates are kept: a private key pasted with them does not belong here.
        const pems = new Set([...(unreadable ? [] : [text.trim()]), ...added.map(({ pem }) => pem).filter(pem => !text.includes(pem))].filter(Boolean));
        onChange(textToBase64([...pems].join('\n') + '\n'));
        setDraft('');
        setError('');
    };
    const remove = ({ start, end }: PEMCertificate) => {
        const next = [text.slice(0, start).trimEnd(), text.slice(end).trimStart()].filter(Boolean).join('\n');
        onChange(next ? textToBase64(next.trimEnd() + '\n') : '');
    };

    return (
        <div className="grid min-w-0 gap-3">
            <div className="flex items-center justify-between gap-3">
                <label htmlFor={disabled ? undefined : id} className="min-w-0 truncate text-sm font-medium text-ui-heading">{title}</label>
                {certificates.length > 0 && <span className="shrink-0 text-xs tabular-nums text-ui-muted">{certificates.length}</span>}
            </div>
            {certificates.map((certificate, index) => (
                <CertificateCard key={`${index}-${certificate.pem}`} certificate={certificate} onRemove={disabled ? undefined : () => remove(certificate)} />
            ))}
            {unreadable && <CertificateCard certificate={{ start: 0, end: text.length, pem: text, der: new Uint8Array(0) }} onRemove={disabled ? undefined : () => onChange('')} />}
            {disabled && !text.trim() && <p className="m-0 text-sm text-ui-muted">{t('emptyEntries', { title })}</p>}
            {!disabled && (
                <div className="flex flex-col gap-2">
                    <Textarea
                        id={id}
                        code
                        rows={3}
                        placeholder="-----BEGIN CERTIFICATE-----"
                        value={draft}
                        error={error || undefined}
                        onChange={(event) => { setDraft(event.target.value); setError(''); }}
                    />
                    <Button size="sm" className="self-end" onClick={add} disabled={!draft.trim()} aria-label={`${t('add')} ${title}`}>
                        <Plus size={16} />{t('add')}
                    </Button>
                </div>
            )}
        </div>
    );
};
