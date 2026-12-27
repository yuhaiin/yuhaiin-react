import { keys } from '@/api/keys';
import { confirmAction } from '@/component/v2/confirmation';
import { useState, useContext } from 'react';
import useSWR from 'swr';
import { Download, RefreshCw, RotateCcw, PanelsTopLeft } from 'lucide-react';
import { usePermission } from '@/auth/context';
import { frontendStatus, frontendCheck, frontendApply, frontendRollback, type FrontendCheck } from '@/api/frontend';
import { Card, CardBody, CardHeader } from '@/component/v2/card';
import { IconBox } from '@/component/v2/icon-box';
import { Button } from '@/component/v2/button';
import { Badge } from '@/component/v2/badge';
import { cn } from '@/component/v2/styles';
import { GlobalToastContext } from '@/component/v2/toast';
import { useTranslation } from 'react-i18next';

function updateErrorMessage(error: unknown): string {
  if (error instanceof Error) return error.message;
  if (error !== null && typeof error === 'object') {
    const response = error as { msg?: unknown; code?: unknown };
    if (typeof response.msg === 'string' && response.msg) return response.msg;
    if (typeof response.code === 'number') return `HTTP ${response.code}`;
  }
  return String(error);
}

export function FrontendUpdatePanel() {
  const { t } = useTranslation('ui');
  const notice = useContext(GlobalToastContext);
  const canUpdate = usePermission('update:manage');
  const { data: status, error, mutate } = useSWR(keys.frontendStatus, frontendStatus, {
    shouldRetryOnError: false,
  });
  const [check, setCheck] = useState<FrontendCheck>();
  // Which action runs; its icon spins and its button reports aria-busy.
  const [running, setRunning] = useState<'check' | 'apply' | 'rollback'>();
  const busy = running !== undefined;

  async function perform(action: 'check' | 'apply' | 'rollback', task: () => Promise<unknown>, refresh = false, clearCheck = true) {
    setRunning(action);
    try {
      await task();
      if (clearCheck) setCheck(undefined);
      await mutate();
      // A check only shows its result below; nothing was switched yet.
      if (action !== 'check') notice.Info(t('frontendUpdateComplete'));
      if (refresh) window.location.reload();
    } catch (error) {
      notice.Error(updateErrorMessage(error));
    } finally {
      setRunning(undefined);
    }
  }

  // This page also runs against Core versions from before UI OTA existed.
  if (!status && error) return (
    <Card className="order-1">
      <CardHeader><IconBox icon={PanelsTopLeft} title={t('frontendUpdate')} description={t('frontendRequiresNewCore')} tone="violet" /></CardHeader>
    </Card>
  );

  return <Card className="order-1">
    <CardHeader>
      <IconBox icon={PanelsTopLeft} title={t('frontendUpdate')}
        description={t('frontendUpdateDescription')} tone="violet" />
    </CardHeader>
    <CardBody className="space-y-4">
      <dl className="grid gap-3 sm:grid-cols-[minmax(0,1fr)_minmax(0,1fr)_auto]">
        <VersionTile label={t('frontendActiveVersion')} value={status?.active.version} mono highlight />
        <VersionTile label={t('frontendEmbeddedVersion')} value={status?.embedded.version} mono />
        <VersionTile label={t('frontendSource')} value={status?.source}
          badge={status?.source ? (status.source === 'external' ? 'warning' : status.source === 'downloaded' ? 'primary' : 'secondary') : undefined} />
      </dl>
      {status?.reason === 'embedded_frontend_newer_or_equal' && (
        <p role="status" className="text-sm text-ui-muted">{t('frontendEmbeddedTakesPriority')}</p>
      )}
      {/* Keyed by the result, so each new answer settles in instead of swapping silently. */}
      {check && <div key={`${check.release.version}:${check.available}:${check.reason ?? ''}`} role="status" className="animate-slideDownAndFadeIn rounded-ui-md border border-ui-border p-3 text-sm space-y-1">
        <div className="font-medium">{check.release.version}</div>
        <p className="text-ui-muted">{check.available ? t('frontendAvailable') :
          check.reason ? t('frontendUnavailable', { reason: check.reason }) : t('frontendUpToDate')}</p>
        {check.available && <p className="text-ui-muted">{t('frontendUpdateRequiresReload')}</p>}
      </div>}
      <div className="flex flex-wrap items-center gap-2">
        <Button variant="default" permission="update:manage"
          disabled={busy || !canUpdate || !status || status.source === 'external'} aria-busy={running === 'check' || undefined}
          onClick={() => void perform('check', async () => setCheck(await frontendCheck()), false, false)}>
          <RefreshCw size={16} className={running === 'check' ? 'mr-2 motion-safe:animate-spin' : 'mr-2'} />{t('checkForUpdates')}
        </Button>
        {check?.available && <Button variant="default" permission="update:manage"
          loading={running === 'apply'} disabled={busy || !canUpdate} onClick={async () => {
            if (!await confirmAction(t('frontendApplyConfirmation'))) return;
            void perform('apply', () => frontendApply(check.release.version, check.release.sha256), true);
          }}>
          <Download size={16} className="mr-2" />{t('frontendApply')}
        </Button>}
        {status?.installed && status.source === 'downloaded' && <Button variant="default"
          permission="update:manage" loading={running === 'rollback'} disabled={busy || !canUpdate}
          onClick={async () => {
            if (!await confirmAction(t('frontendRollbackConfirmation'))) return;
            void perform('rollback', frontendRollback, true);
          }}>
          <RotateCcw size={16} className="mr-2" />{t('frontendRollback')}
        </Button>}
      </div>
      {status?.source === 'external' && <p className="text-sm text-ui-muted">{t('frontendExternalOverride')}</p>}
    </CardBody>
  </Card>;
}

function VersionTile({ label, value, mono, highlight, badge }: {
  label: string; value?: string; mono?: boolean; highlight?: boolean; badge?: 'primary' | 'secondary' | 'warning';
}) {
  return <div className={cn('min-w-0 rounded-ui-md border border-ui-border px-3 py-2.5', highlight && 'border-l-4 border-l-ui-primary bg-ui-selected/40')}>
    <dt className="text-xs text-ui-muted">{label}</dt>
    <dd className="mt-1 min-w-0">
      {badge && value ? <Badge variant={badge}>{value}</Badge>
        : <span className={cn('break-all text-sm text-ui-heading', mono && 'font-mono')}>{value ?? '…'}</span>}
    </dd>
  </div>;
}
