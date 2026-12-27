import { keys } from '@/api/keys';
import { androidUpdateAction, getAndroidApp, getAndroidUpdate, type AndroidUpdate } from '@/api/android';
import { Button } from '@/component/v2/button';
import { Card, CardBody, CardHeader } from '@/component/v2/card';
import { IconBox } from '@/component/v2/icon-box';
import Loading from '@/component/v2/loading';
import { Select } from '@/component/v2/select';
import { useState, type FC } from 'react';
import { useTranslation } from 'react-i18next';
import useSWR from 'swr';
import { Smartphone } from 'lucide-react';
import { errorText } from '../AndroidOnly';
import { formatBytes } from '@/common/format';

const busyStages = new Set(['CHECKING', 'DOWNLOADING', 'VERIFYING', 'INSTALLING']);
export const updateBusy = (u: AndroidUpdate) => u.checking || busyStages.has(u.stage);
/** Keep polling while the system permission screen is open: the app resumes the install on return. */
export const updatePolling = (u: AndroidUpdate) => updateBusy(u) || u.stage === 'WAITING_PERMISSION';

/** App update for the Android app, shown on About in place of the desktop self-update. */
export const AndroidAppUpdate: FC<{ className?: string }> = ({ className }) => {
    const { t } = useTranslation('android');
    const { data: app } = useSWR(keys.android.app, getAndroidApp);
    const { data, error, mutate } = useSWR(keys.android.update, getAndroidUpdate, {
        refreshInterval: current => current && updatePolling(current) ? 1000 : 0,
    });
    const [actionError, setActionError] = useState<string>();
    if (error) return <Card className={className}><CardBody><p className="m-0 text-sm text-ui-danger">{errorText(error)}</p></CardBody></Card>;
    if (!data) return <Card className={className}><CardBody><Loading /></CardBody></Card>;
    const act = async (action: 'check' | 'apply' | 'permission' | 'cancel' | 'channel', channel?: string) => {
        setActionError(undefined);
        try { await mutate(await androidUpdateAction(action, channel), { revalidate: false }); }
        catch (e) { setActionError(errorText(e)); }
    };
    const busy = updateBusy(data);
    // The core reports at most 99% until the APK is in place; match it so the bar never looks finished early.
    const percent = Math.min(99, Math.max(0, data.totalBytes > 0 ? Math.floor(data.downloadedBytes * 100 / data.totalBytes) : data.progress));
    const downloading = data.stage === 'DOWNLOADING';
    // Verifying and installing have no measurable progress: show motion rather than a full, finished-looking bar.
    const indeterminate = data.stage === 'VERIFYING' || data.stage === 'INSTALLING';
    return <Card className={className}>
        <CardHeader className="py-3">
            <IconBox icon={Smartphone} tone="success" title={t('update.software')} description={t('update.description')} />
            <Select ariaLabel={t('update.channel')} size="sm" value={data.channel} disabled={busy}
                onValueChange={channel => act('channel', channel)}
                items={data.channels.map(value => ({ value, label: t(`update.channels.${value}`, { defaultValue: value }) }))} />
        </CardHeader>
        <CardBody className="flex flex-col gap-3 text-sm">
            {app && <dl className="m-0 flex flex-col gap-3 border-b border-ui-border pb-3 sm:grid sm:grid-cols-3 sm:gap-x-6">
                {([
                    [t('update.app'), app.app ? `${app.app.versionName} (${app.app.versionCode})` : '—'],
                    [t('update.package'), app.app?.applicationId ?? '—'],
                    [t('update.core'), `${app.core.version} ${app.core.commit}`],
                ] as const).map(([label, value]) => <div key={label} className="min-w-0">
                    <dt className="text-xs text-ui-muted">{label}</dt>
                    <dd className="m-0 break-all font-medium text-ui-heading">{value}</dd>
                </div>)}
            </dl>}
            <p className="m-0 break-all text-ui-muted">{t('update.current', { version: data.currentVersion })}</p>
            {data.release
                ? <div className="flex flex-col gap-1">
                    <span className="break-all font-medium text-ui-heading">{t('update.available', { version: data.release.version })}</span>
                    {data.release.notes && <pre className="m-0 max-h-60 overflow-auto whitespace-pre-wrap rounded-ui-md bg-ui-surface-muted p-2 text-xs">{data.release.notes}</pre>}
                </div>
                : data.stage === 'IDLE' && !data.checking && <span>{t('update.none')}</span>}
            {busy && <div role="status" className="flex flex-col gap-1.5 rounded-ui-md border border-ui-border bg-ui-surface-muted p-3">
                <div className="flex items-center justify-between gap-3 font-medium text-ui-heading">
                    <span>{t(`update.stages.${data.stage}`)}</span>
                    {downloading && <span className="tabular-nums">{percent}%</span>}
                </div>
                {(downloading || indeterminate) && <div role="progressbar" aria-valuemin={0} aria-valuemax={100} aria-valuenow={downloading ? percent : undefined}
                    className="relative h-2 w-full overflow-hidden rounded-full bg-ui-border">
                    {downloading
                        ? <div className="h-full rounded-full bg-ui-primary transition-[width] duration-1000 ease-linear motion-reduce:transition-none" style={{ width: `${Math.max(2, percent)}%` }} />
                        : <div className="progress-indeterminate absolute inset-y-0 w-2/5 rounded-full bg-ui-primary" />}
                </div>}
                {downloading && data.totalBytes > 0 &&
                    <span className="text-xs tabular-nums text-ui-muted">{formatBytes(data.downloadedBytes)} / {formatBytes(data.totalBytes)}</span>}
                {data.stage === 'INSTALLING' && data.reason && <span className="text-xs text-ui-muted">{data.reason}</span>}
            </div>}
            {data.stage === 'WAITING_PERMISSION' && <p className="m-0 text-ui-warning">{data.reason ?? t('update.permission')}</p>}
            {data.stage === 'COMPLETED' && <p className="m-0 text-ui-success">{data.reason ?? t('update.stages.COMPLETED')}</p>}
            {(data.error || actionError) && <p className="m-0 break-all text-ui-danger">{actionError ?? data.error}</p>}
            <div className="flex flex-wrap gap-2">
                <Button size="sm" variant="outline-primary" disabled={busy} onClick={() => act('check')}>{t('update.check')}</Button>
                {data.release && <Button size="sm" variant="primary" disabled={busy} onClick={() => act('apply')}>{t('update.install')}</Button>}
                {data.stage === 'WAITING_PERMISSION' && <Button size="sm" variant="outline-secondary" onClick={() => act('permission')}>{t('update.grant')}</Button>}
                {/* The system dialog can be dismissed without a result; let the user abandon the session and install again. */}
                {data.stage === 'INSTALLING' && <Button size="sm" variant="outline-secondary" onClick={() => act('cancel')}>{t('update.cancelInstall')}</Button>}
            </div>
        </CardBody>
    </Card>;
};
