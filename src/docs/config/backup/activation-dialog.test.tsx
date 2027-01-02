import { act } from 'react';
import { createRoot } from 'react-dom/client';
import { afterEach, expect, it, vi } from 'vitest';
import { activateRecoveryImport } from '@/api/backup-import';
import type { RecoveryImport } from '@/api/backup-import';
import { GlobalToastContext } from '@/ui/toast';
import { RecoveryActivationDialog } from './activation-dialog';

vi.mock('react-i18next', () => ({ useTranslation: () => ({ t: (key: string) => key }) }));
vi.mock('@/api/backup-import', () => ({ activateRecoveryImport: vi.fn() }));
const roots: ReturnType<typeof createRoot>[] = [];
const admitted = vi.fn(), close = vi.fn(), info = vi.fn();
afterEach(() => { act(() => roots.forEach(root => root.unmount())); roots.length = 0; document.body.innerHTML = ''; vi.clearAllMocks(); });
const point = (mode = 'original'): RecoveryImport => ({ id: 'import', previewId: 'preview-revision', createdAt: '', expiresAt: '', state: 'previewed', size: 1, sha256: '', preview: {
    mode, targetInstanceId: 'target-instance', instanceId: 'restored-instance', warnings: [], files: [],
    runtime: { managementAuth: true, managementTLS: 'files', workingDirectory: '/private/restore', listenAddress: '127.0.0.1:50051' },
    manifest: { id: 'backup', instanceId: 'source-instance', format: '', version: 2, createdAt: '', consistency: '', includesHistory: false,
        build: { version: 'same', commit: 'fixture', platform: 'linux', architecture: 'amd64', goVersion: '1.27' }, files: [] },
} });
async function mount(mode = 'original') {
    const host = document.createElement('div'); document.body.appendChild(host);
    const root = createRoot(host); roots.push(root);
    await act(async () => root.render(<GlobalToastContext.Provider value={{ Info: info, Error: vi.fn() }}><RecoveryActivationDialog item={point(mode)} onClose={close} onAdmitted={admitted} /></GlobalToastContext.Provider>));
    return document.querySelector('[role=dialog]')!;
}
function confirmButton(dialog: Element) { return [...dialog.querySelectorAll('button')].find(button => button.textContent === 'recoveryActivation.activate')!; }

it.each(['original', 'clone'])('states every consequence and submits the reviewed preview after one confirmation (%s)', async mode => {
    const dialog = await mount(mode);
    expect(dialog.querySelector('input, [role=switch]')).toBeNull();
    for (const key of ['maintenance', 'startup', 'replacement']) expect(dialog.textContent).toContain(`recoveryActivation.${key}`);
    for (const key of ['sourceStopped', 'revival']) expect(dialog.textContent!.includes(`recoveryActivation.${key}`)).toBe(mode === 'original');
    expect(dialog.textContent!.includes('recoveryActivation.enrollment')).toBe(mode === 'clone');
    expect(activateRecoveryImport).not.toHaveBeenCalled();
    vi.mocked(activateRecoveryImport).mockResolvedValue({ ...point(mode), state: 'activating' });
    await act(async () => confirmButton(dialog).click());
    expect(activateRecoveryImport).toHaveBeenCalledExactlyOnceWith(point(mode));
    expect(admitted).toHaveBeenCalledWith(false);
});

it('observes an uncertain disconnect once without automatically replaying a destructive request', async () => {
    const dialog = await mount();
    vi.mocked(activateRecoveryImport).mockRejectedValue({ code: 0, msg: 'unreachable' });
    await act(async () => confirmButton(dialog).click());
    expect(activateRecoveryImport).toHaveBeenCalledOnce();
    expect(admitted).toHaveBeenCalledWith(true);
    expect(info).toHaveBeenCalledWith('recoveryActivation.uncertain');
});

it('keeps explicit server rejection visible without inventing an accepted operation', async () => {
    const dialog = await mount();
    vi.mocked(activateRecoveryImport).mockRejectedValue({ code: 400, msg: 'Preview expired' });
    await act(async () => confirmButton(dialog).click());
    expect(dialog.querySelector('[role=alert]')?.textContent).toBe('Preview expired');
    expect(admitted).not.toHaveBeenCalled(); expect(close).not.toHaveBeenCalled();
});

it('keeps a durable admission with uncertain helper launch visible as pending', async () => {
    const dialog = await mount();
    vi.mocked(activateRecoveryImport).mockResolvedValue({ ...point(), state: 'activating', errorCode: 'launch_uncertain' });
    await act(async () => confirmButton(dialog).click());
    expect(admitted).toHaveBeenCalledWith(true);
    expect(info).toHaveBeenCalledWith('recoveryActivation.uncertain');
    expect(activateRecoveryImport).toHaveBeenCalledOnce();
});
