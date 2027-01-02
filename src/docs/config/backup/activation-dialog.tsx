import { useContext, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { activateRecoveryImport } from '@/api/backup-import';
import type { RecoveryImport } from '@/api/backup-import';
import { Button } from '@/ui/button';
import { Modal, ModalBody, ModalContent, ModalFooter, ModalHeader, ModalTitle } from '@/ui/modal';
import { GlobalToastContext } from '@/ui/toast';

export function RecoveryActivationDialog({ item, onClose, onAdmitted }: {
    item: RecoveryImport; onClose: () => void; onAdmitted: (uncertain: boolean) => void;
}) {
    const { t } = useTranslation('ui');
    const toast = useContext(GlobalToastContext);
    const [pending, setPending] = useState(false);
    const [error, setError] = useState('');
    const preview = item.preview;
    if (!preview) return null;
    const original = preview.mode === 'original';
    const replacesIdentity = preview.targetInstanceId !== preview.instanceId;
    const consequences = ['maintenance', 'startup', ...(original ? ['sourceStopped', 'revival'] : ['enrollment']), ...(replacesIdentity ? ['replacement'] : [])];
    const activate = async () => {
        if (pending) return;
        setPending(true); setError('');
        try {
            const admission = await activateRecoveryImport(item);
            const uncertain = admission.errorCode === 'launch_uncertain';
            toast.Info(t(uncertain ? 'recoveryActivation.uncertain' : 'recoveryActivation.admitted'));
            onAdmitted(uncertain); onClose();
        } catch (failure) {
            const code = typeof failure === 'object' && failure !== null && 'code' in failure ? failure.code : undefined;
            if (typeof code === 'number' && code > 0) {
                setError(typeof failure === 'object' && failure !== null && 'msg' in failure ? String(failure.msg) : t('recoveryActivation.error'));
            } else {
                // The server can stop after persisting admission but before its
                // response arrives. Observe that single request; never replay it.
                toast.Info(t('recoveryActivation.uncertain'));
                onAdmitted(true); onClose();
            }
        } finally { setPending(false); }
    };
    return <Modal open onOpenChange={open => { if (!open && !pending) onClose(); }}><ModalContent width={640}>
        <ModalHeader><ModalTitle>{t('recoveryActivation.title')}</ModalTitle></ModalHeader>
        <ModalBody>
            <p className="text-sm text-ui-danger">{t('recoveryActivation.warning')}</p>
            <dl className="my-4 grid min-w-0 gap-3 text-xs">
                {[[t('recoveryResult.backup'), preview.manifest.id], [t('recoveryResult.transaction'), item.previewId ?? ''], [t('recoveryActivation.target'), preview.targetInstanceId],
                    [t('recoveryResult.instance'), preview.instanceId], [t('recoveryActivation.listener'), preview.runtime.listenAddress || t('recoveryActivation.hostListener')],
                    [t('recoveryActivation.tls'), preview.runtime.managementTLS], ...(preview.runtime.managedCertificateId ? [[t('recoveryActivation.managedCertificate'), preview.runtime.managedCertificateId]] : [])].map(([label, value]) => <div key={label} className="min-w-0">
                        <dt className="text-ui-muted">{label}</dt><dd className="mt-1 break-all font-mono">{value}</dd>
                    </div>)}
            </dl>
            <p className="text-sm font-medium">{t('recoveryActivation.consent')}</p>
            <ul className="mt-2 list-disc space-y-1 pl-5 text-sm">{consequences.map(key => <li key={key}>{t(`recoveryActivation.${key}`)}</li>)}</ul>
            {error && <p role="alert" className="mt-3 break-words text-sm text-ui-danger">{error}</p>}
        </ModalBody>
        <ModalFooter><Button disabled={pending} onClick={onClose}>{t('recoveryActivation.cancel')}</Button>
            <Button variant="outline-danger" disabled={!item.previewId || pending} onClick={() => void activate()}>{t('recoveryActivation.activate')}</Button></ModalFooter>
    </ModalContent></Modal>;
}
