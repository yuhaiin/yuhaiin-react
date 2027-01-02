import { act } from 'react';
import { createRoot } from 'react-dom/client';
import { afterEach, expect, it, vi } from 'vitest';
import type { RecoveryBackup, RecoveryBackupStatus, RecoveryPolicy } from '@/api/backup';
import { createRecoveryBackup, deleteRecoveryBackup, retrieveRecoveryBackup } from '@/api/backup';
import { defaultRecoveryPolicy, RecoveryBackupPanel } from './recovery-panel';

const mocked = vi.hoisted(() => ({ status: { supported: true, items: [] } as RecoveryBackupStatus, mutate: vi.fn(async () => undefined) }));
vi.mock('react-i18next', () => ({ useTranslation: () => ({ t: (key: string, options?: { defaultValue?: string }) => key.includes('private-') ? options?.defaultValue ?? key : key }) }));
vi.mock('swr', () => ({ default: () => ({ data: mocked.status, error: undefined, mutate: mocked.mutate }) }));
vi.mock('@/api/backup', () => ({ createRecoveryBackup: vi.fn(), deleteRecoveryBackup: vi.fn(), getRecoveryBackups: vi.fn(), retryRecoveryBackup: vi.fn(), verifyRecoveryBackup: vi.fn(), retrieveRecoveryBackup: vi.fn() }));
const roots: ReturnType<typeof createRoot>[] = [];
afterEach(() => {
    act(() => roots.forEach(root => root.unmount()));
    roots.length = 0;
    document.body.innerHTML = '';
    mocked.status = { supported: true, items: [] };
    vi.clearAllMocks();
});

async function mount(dirty = false, change = vi.fn(), policy: RecoveryPolicy | undefined = { ...defaultRecoveryPolicy, recipient: 'age1-fixture', allowMaintenance: true }) {
    const host = document.createElement('div'); document.body.appendChild(host);
    const root = createRoot(host); roots.push(root);
    await act(async () => root.render(<RecoveryBackupPanel policy={policy}
        onChange={change} dirty={dirty} saving={false} onSave={vi.fn()} />));
    return host;
}
const find = (host: ParentNode, key: string) => [...host.querySelectorAll('button')].find(button => button.textContent?.includes(key))!;
const point = (state: string): RecoveryBackup => ({ id: 'point', target: 'local', state, createdAt: '2026-10-26T10:00:00Z', size: 1024, includesHistory: false });

it('requires saved settings before accepting a disruptive snapshot', async () => {
    const host = await mount(true);
    expect(find(host, 'recoveryBackup.create').disabled).toBe(true);
    expect(createRecoveryBackup).not.toHaveBeenCalled();
});

it('requires maintenance confirmation before calling the backend', async () => {
    const item = point('queued');
    vi.mocked(createRecoveryBackup).mockResolvedValue(item);
    const host = await mount();
    await act(async () => find(host, 'recoveryBackup.create').click());
    expect(createRecoveryBackup).not.toHaveBeenCalled();
    const dialog = document.querySelector('[role=dialog]')!;
    expect(dialog.textContent).toContain('recoveryBackup.maintenanceWarning');
    await act(async () => find(dialog, 'action.ok').click());
    expect(createRecoveryBackup).toHaveBeenCalledTimes(1);
    expect(mocked.mutate).toHaveBeenCalled();
});

it('asks again before deleting a recorded recovery point', async () => {
    mocked.status.items = [point('local_ready')];
    const host = await mount();
    const button = host.querySelector<HTMLButtonElement>('[aria-label="recoveryBackup.delete"]')!;
    await act(async () => button.click());
    expect(deleteRecoveryBackup).not.toHaveBeenCalled();
    await act(async () => find(document.querySelector('[role=dialog]')!, 'action.ok').click());
    expect(deleteRecoveryBackup).toHaveBeenCalledWith('point');
});

it('does not expose deletion while an upload is active', async () => {
    mocked.status.items = [{ ...point('uploading'), target: 's3' }];
    const host = await mount();
    expect(host.querySelector('[aria-label="recoveryBackup.delete"]')).toBeNull();
    expect(host.textContent).toContain('recoveryBackup.waiting');
});


it('requires confirmation before retrieving an S3 copy and refreshes actual history', async () => {
    const item = { ...point('verified'), target: 's3', localState: 'missing' };
    mocked.status.items = [item];
    vi.mocked(retrieveRecoveryBackup).mockResolvedValue({ ...item, retrieval: 'verified', localState: 'present' });
    const host = await mount();
    expect(host.querySelector('[aria-label="recoveryBackup.download"]')).toBeNull();
    expect(find(host, 'recoveryBackup.verify')).toBeUndefined();
    await act(async () => find(host, 'recoveryBackup.retrieve').click());
    expect(retrieveRecoveryBackup).not.toHaveBeenCalled();
    expect(document.querySelector('[role=dialog]')?.textContent).toContain('recoveryBackup.retrieveWarning');
    await act(async () => find(document.querySelector('[role=dialog]')!, 'action.ok').click());
    expect(retrieveRecoveryBackup).toHaveBeenCalledWith('point', expect.any(AbortSignal));
    expect(mocked.mutate).toHaveBeenCalled();
    expect(host.textContent).not.toContain('recoveryBackup.archiveCheck.passed');
});

it('cancels an active retrieval and leaves its real result to the backend', async () => {
    mocked.status.items = [{ ...point('verified'), target: 's3', localState: 'missing' }];
    let signal: AbortSignal | undefined;
    vi.mocked(retrieveRecoveryBackup).mockImplementation((_id, abort) => {
        signal = abort;
        return new Promise((_resolve, reject) => abort?.addEventListener('abort', () => reject(new DOMException('Aborted', 'AbortError')), { once: true }));
    });
    const host = await mount();
    await act(async () => find(host, 'recoveryBackup.retrieve').click());
    await act(async () => find(document.querySelector('[role=dialog]')!, 'action.ok').click());
    expect(find(host, 'recoveryBackup.retrieve').disabled).toBe(true);
    expect(signal?.aborted).toBe(false);
    await act(async () => find(host, 'recoveryBackup.cancelRetrieval').click());
    expect(signal?.aborted).toBe(true);
    expect(mocked.mutate).toHaveBeenCalled();
    expect(host.querySelector('[aria-label="recoveryBackup.download"]')).toBeNull();
});

it('does not expose S3 retrieval for a local or unverified point', async () => {
    mocked.status.items = [point('local_ready'), { ...point('failed'), id: 'remote', target: 's3' }];
    const host = await mount();
    expect(find(host, 'recoveryBackup.retrieve')).toBeUndefined();
});

it('keeps local plaintext-copy deletion opt-in and separate from encrypted archive retention', async () => {
 const change = vi.fn(); const host = await mount(false, change);
 const toggle = [...host.querySelectorAll<HTMLElement>('[role="switch"]')].find(element => element.textContent?.includes('recoveryBackup.localPointsConsent'))!;
 expect(toggle.getAttribute('aria-checked')).toBe('false');
 await act(async () => toggle.click());
 expect(change).toHaveBeenCalledWith(expect.objectContaining({ keepCount: 10, keepDays: 30, recipient: 'age1-fixture', localPoints: { enabled: true, keepCount: 3, keepDays: 30 } }));
 expect(deleteRecoveryBackup).not.toHaveBeenCalled();
 expect(host.textContent).toContain('recoveryBackup.localPointsWarning');
});


it('separates ciphertext verification, recovery requirements and structured capture failures', async () => {
    mocked.status.items = [
        { ...point('local_ready'), id: 'with-requirements', requirementCount: 2, warnings: ['missing_dependency', 'external_runtime'] },
        { ...point('failed'), id: 'failed-point', errorCode: 'capture_failed', failureStage: 'dependency_inventory', failureCode: 'permission_denied' },
        { ...point('failed'), id: 'unknown-point', errorCode: 'capture_failed', failureStage: 'private-log-marker', failureCode: 'password=private-marker' },
    ];
    const host = await mount();
    expect(host.textContent).toContain('recoveryBackup.withRequirements');
    expect(host.textContent).toContain('recoveryBackup.requirements.missing_dependency');
    expect(host.textContent).toContain('recoveryBackup.requirements.external_runtime');
    expect(host.textContent).toContain('recoveryBackup.inspectRequirements');
    expect(host.textContent).toContain('recoveryBackup.failureCodes.permission_denied');
    expect(host.textContent).toContain('recoveryBackup.failureCodes.unknown');
    expect(host.textContent).not.toContain('private-marker');
    expect(host.textContent).not.toContain('private-log-marker');
    expect(host.textContent).not.toContain('recoveryBackup.archiveCheck.passed');
});

it('points out classical recipients', async () => {
    const host = await mount(false);
    expect(host.textContent).toContain('recoveryBackup.classicalRecipient');
});

it('leaves the draft alone on an unsupported host until protection is turned off', async () => {
    mocked.status = { supported: false, items: [] };
    const change = vi.fn();
    const host = await mount(false, change, { ...defaultRecoveryPolicy });
    expect(change).not.toHaveBeenCalled();
    expect(host.textContent).toContain('protectedUpdate.unsupportedPlatformHint');
    // The backend treats an unset policy as protected, so the switch is on.
    const protection = [...host.querySelectorAll<HTMLElement>('[role=switch]')].find(item => document.getElementById(item.getAttribute('aria-labelledby') ?? '')?.textContent === 'protectedUpdate.protection')!;
    expect(protection.getAttribute('aria-checked')).toBe('true');
    await act(async () => protection.click());
    expect(change).toHaveBeenCalledExactlyOnceWith({ ...defaultRecoveryPolicy, protectUpdates: false });
});
