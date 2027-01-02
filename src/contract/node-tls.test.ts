import { expect, it } from 'vitest';
import { base64ToBytes } from '@/common/base64';
import { textToBase64 } from '@/common/x509';
import { ecdsa, rsa } from '@/common/x509.fixtures';
import { createDefaultProtocol, nodeRequest, normalizeNode, type Node } from './node';

const load = (chain: unknown[]) => normalizeNode({ id: 'n', chain } as unknown as Partial<Node>);
const saved = (node: Node) => (nodeRequest(node) as { chain: unknown[] }).chain;

it('joins the CA list of an older Core into one bundle, nested steps included', () => {
    const tls = { enable: true, ca_cert: [textToBase64(ecdsa.trimEnd()), textToBase64(rsa)] };
    const { chain } = load([{ type: 'tls', tls }, { type: 'network_split', network_split: { tcp: { type: 'quic', quic: { host: 'h', tls } } } }]);
    const bundle = textToBase64(ecdsa + rsa);
    expect(new TextDecoder().decode(base64ToBytes(bundle))).toBe(ecdsa + rsa);
    expect(chain[0]).toEqual({ type: 'tls', tls: { enable: true, ca_cert: bundle } });
    expect(chain[1]).toMatchObject({ network_split: { tcp: { quic: { host: 'h', tls: { ca_cert: bundle } } } } });
});

it('saves TLS in the form every Core reads', () => {
    const ca_cert = textToBase64(ecdsa);
    const expected = { enable: true, ca_cert: [ca_cert] };
    expect(saved(load([
        createDefaultProtocol('tls'),
        { type: 'tls', tls: { ca_cert, servernames: ['a'] } },
        { type: 'hysteria2', hysteria2: { host: 'h', tls: { ca_cert } } },
        { type: 'network_split', network_split: { tcp: { type: 'quic', quic: { tls: { ca_cert } } } } },
    ]))).toMatchObject([
        { tls: { enable: true, ca_cert: [] } },
        { tls: { ...expected, servernames: ['a'] } },
        { hysteria2: { host: 'h', tls: expected } },
        { network_split: { tcp: { quic: { tls: expected } } } },
    ]);
});

it('keeps a TLS step that an older Core has switched off', () => {
    expect(saved(load([{ type: 'tls', tls: { enable: false } }]))).toMatchObject([{ tls: { enable: false } }]);
});
