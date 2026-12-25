import { expect, it } from 'vitest';
import { flattenWorkspace, groupWorkspace, newAction, newGateway, newInterception, newUpstream } from './gateway';

it('retains the imported Gateway safety guard through the workspace editor', () => {
  const gateway = { ...newGateway(), id: 'g', enabled: false, rejectWhenDisabled: true };
  const workspace = groupWorkspace({ revision: 1, gateways: [gateway], rules: [], upstreams: [], interceptions: [], filterLists: [] });
  expect(workspace.gateways[0].rejectWhenDisabled).toBe(true);
  expect(flattenWorkspace(workspace).gateways[0]).toMatchObject({ id: 'g', enabled: false, rejectWhenDisabled: true });
});

it('keeps the post-quantum modes through the workspace editor', () => {
  const gateway = { ...newGateway(), id: 'g', tlsMode: 'termination', pqMode: 'require', default: { ...newAction('reverse_proxy'), upstream: 'u' } };
  const flat = flattenWorkspace(groupWorkspace({
    revision: 1, gateways: [gateway], rules: [], filterLists: [],
    upstreams: [{ ...newUpstream(), id: 'u', pqMode: 'require' }],
    interceptions: [{ ...newInterception('g', 'https_mitm'), pqMode: 'require' }],
  }));
  expect([flat.gateways[0], flat.upstreams[0], flat.interceptions[0]].map((item) => item.pqMode)).toEqual(['require', 'require', 'require']);
});
