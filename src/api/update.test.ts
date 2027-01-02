import { afterEach, expect, it, vi } from 'vitest';
import { authorizedFetch } from '@/auth/transport';
import { applyUpdate, rollbackUpdate } from './update';

vi.mock('@/auth/transport', () => ({ apiURL: (path: string) => path, authorizedFetch: vi.fn(async () => new Response('{}')) }));
vi.mock('@/auth/session', () => ({ getSession: () => undefined, can: () => true, authScope: () => '' }));
afterEach(() => vi.clearAllMocks());

const body = () => JSON.parse(String(vi.mocked(authorizedFetch).mock.lastCall?.[1]?.body));

it('sends the consent which earlier backends require, and claims no missing recovery point', async () => {
    await applyUpdate('stable', 'v2', 'digest', false, 'operation');
    expect(body()).toEqual({ channel: 'stable', targetTag: 'v2', expectedSha256: 'digest', operationId: 'operation', confirmMaintenance: true, confirmManualRecovery: true, confirmNoRecoveryPoint: false });
    await rollbackUpdate('old', true, 'operation');
    expect(body()).toEqual({ id: 'old', operationId: 'operation', confirmMaintenance: true, confirmManualRecovery: true, confirmNoRecoveryPoint: true });
    await applyUpdate('stable', 'v2', undefined, undefined);
    expect(body()).toEqual({ channel: 'stable', targetTag: 'v2' });
});
