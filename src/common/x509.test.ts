import { webcrypto } from 'node:crypto';
import { afterEach, expect, it, vi } from 'vitest';
import { certificateFingerprint, parsePEMCertificates } from './x509';
import { ecdsa, ed25519, mldsa44, rsa } from './x509.fixtures';

afterEach(() => vi.unstubAllGlobals());

it.each([
    ['ECDSA P-256', ecdsa, 'F6:65:7E:E1:3B:49:FD:E2:A9:D8:CB:C2:67:A4:97:47', 'ED:BC:40:AD:15:57:A2:0F:CD:86:97:26:AB:38:2C:C0:A8:C9:2E:21:BE:2B:FD:12:5B:39:10:53:C8:FD:17:FC'],
    ['RSA 2048', rsa, '11:B6:F1:85:33:18:0E:C1:62:33:70:D7:38:16:81:C4', '77:B3:73:90:96:F9:B6:04:60:44:87:99:92:AF:B0:62:B3:DD:C0:3B:4C:BB:EF:9C:84:91:CA:F6:D7:03:96:EB'],
    ['Ed25519', ed25519, '13:84:2C:F7:04:08:99:90:F6:8D:3D:DC:99:6E:A9:92', '02:F2:F2:78:09:F0:F5:FE:7E:5C:60:D2:6E:C3:56:50:9F:B0:46:10:B5:AE:E0:65:29:E4:AD:E5:88:5E:91:A9'],
    ['ML-DSA-44', mldsa44, '91:3D:8D:A0:4F:C1:A5:40:89:E5:66:D1:72:BD:ED:50', 'BC:5B:B4:B6:7D:5D:A5:74:E3:90:8B:E9:44:32:F8:D6:06:EE:DC:86:55:C4:3E:E1:F6:CE:CC:9F:2E:1F:5E:91'],
])('reads an %s certificate as OpenSSL does', async (keyAlgorithm, pem, serial, fingerprint) => {
    vi.stubGlobal('crypto', webcrypto);
    const [{ info, der }] = parsePEMCertificates(pem);
    expect(info).toEqual({
        subject: 'O=Yuhaiin, CN=Yuhaiin Local CA', issuer: 'O=Yuhaiin, CN=Yuhaiin Local CA', name: 'Yuhaiin Local CA',
        keyAlgorithm, serial, notBefore: new Date('2027-01-02T06:37:44Z'), notAfter: new Date('2037-01-02T06:38:44Z'),
    });
    expect(await certificateFingerprint(der)).toBe(fingerprint);
});

it('finds every certificate of a bundle and keeps unreadable ones', () => {
    const broken = '-----BEGIN CERTIFICATE-----\nMIIB\n-----END CERTIFICATE-----';
    const text = `# first\r\n${ecdsa.replace(/\n/g, '\r\n')}${broken}\n${rsa}`;
    const found = parsePEMCertificates(text);
    expect(found.map(({ info }) => info?.keyAlgorithm)).toEqual(['ECDSA P-256', undefined, 'RSA 2048']);
    expect(text.slice(found[1].start, found[1].end)).toBe(broken);
    expect(parsePEMCertificates('not a certificate')).toEqual([]);
});

it('offers no fingerprint without WebCrypto', async () => {
    vi.stubGlobal('crypto', {});
    expect(await certificateFingerprint(new Uint8Array(1))).toBeUndefined();
});
