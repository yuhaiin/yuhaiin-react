import { bytesToBase64 } from './base64';

export type CertificateInfo = {
    subject: string;
    issuer: string;
    /** The subject's common name, or the whole subject without one. */
    name: string;
    keyAlgorithm: string;
    notBefore: Date;
    notAfter: Date;
    /** Hexadecimal, without leading zero bytes. */
    serial: string;
};

/** One CERTIFICATE block of a PEM text. `info` is missing when the block cannot be read. */
export type PEMCertificate = { start: number; end: number; pem: string; der: Uint8Array<ArrayBuffer>; info?: CertificateInfo };

const certificateBlock = /-----BEGIN CERTIFICATE-----([\s\S]*?)-----END CERTIFICATE-----/g;

export function parsePEMCertificates(text: string): PEMCertificate[] {
    return [...text.matchAll(certificateBlock)].map((match) => {
        const block = { start: match.index, end: match.index + match[0].length, pem: match[0], der: new Uint8Array(0) };
        try {
            const der = Uint8Array.from(atob(match[1].replace(/\s/g, '')), char => char.charCodeAt(0));
            return { ...block, der, info: parseCertificate(der) };
        } catch {
            return block;
        }
    });
}

/** SHA-256 of the certificate; undefined where the browser offers no WebCrypto (plain HTTP). */
export async function certificateFingerprint(der: Uint8Array<ArrayBuffer>): Promise<string | undefined> {
    if (!globalThis.crypto?.subtle) return undefined;
    return hex(new Uint8Array(await crypto.subtle.digest('SHA-256', der)));
}

export const textToBase64 = (text: string) => bytesToBase64(new TextEncoder().encode(text));

const hex = (bytes: Uint8Array) => Array.from(bytes, byte => byte.toString(16).padStart(2, '0')).join(':').toUpperCase();

type DER = { tag: number; value: Uint8Array };

function readDER(data: Uint8Array): DER[] {
    const items: DER[] = [];
    for (let offset = 0; offset < data.length;) {
        const tag = data[offset];
        let length = data[offset + 1];
        offset += 2;
        if (length & 0x80) {
            const count = length & 0x7f;
            if (count === 0 || count > 4) throw new Error('unsupported DER length');
            length = 0;
            for (let i = 0; i < count; i += 1) length = length * 256 + data[offset + i];
            offset += count;
        }
        // Also false for NaN, which a truncated header produces.
        if (!(offset + length <= data.length)) throw new Error('truncated DER');
        items.push({ tag, value: data.subarray(offset, offset + length) });
        offset += length;
    }
    return items;
}

function readOID(data: Uint8Array): string {
    const arcs: number[] = [];
    let arc = 0;
    for (const byte of data) {
        arc = arc * 128 + (byte & 0x7f);
        if (byte & 0x80) continue;
        if (arcs.length === 0) {
            const root = Math.min(Math.floor(arc / 40), 2);
            arcs.push(root, arc - root * 40);
        } else {
            arcs.push(arc);
        }
        arc = 0;
    }
    return arcs.join('.');
}

const attributeNames: Record<string, string> = {
    '2.5.4.3': 'CN', '2.5.4.6': 'C', '2.5.4.7': 'L', '2.5.4.8': 'ST', '2.5.4.10': 'O', '2.5.4.11': 'OU',
    '1.2.840.113549.1.9.1': 'emailAddress',
};

function readText({ tag, value }: DER): string {
    return new TextDecoder(tag === 0x1e ? 'utf-16be' : tag === 0x14 ? 'latin1' : 'utf-8').decode(value);
}

function readName(data: Uint8Array): { text: string; commonName?: string } {
    const attributes = readDER(data).flatMap(set => readDER(set.value)).map((attribute) => {
        const [type, value] = readDER(attribute.value);
        const oid = readOID(type.value);
        return { name: attributeNames[oid] ?? oid, value: readText(value) };
    });
    return {
        text: attributes.map(({ name, value }) => `${name}=${value}`).join(', '),
        commonName: attributes.find(({ name }) => name === 'CN')?.value,
    };
}

function readTime({ tag, value }: DER): Date {
    let text = new TextDecoder().decode(value);
    // UTCTime has a two-digit year, from 1950 to 2049.
    if (tag === 0x17) text = (Number(text.slice(0, 2)) < 50 ? '20' : '19') + text;
    const date = new Date(text.replace(/^(\d{4})(\d\d)(\d\d)(\d\d)(\d\d)(\d\d)Z$/, '$1-$2-$3T$4:$5:$6Z'));
    if (Number.isNaN(date.getTime())) throw new Error('invalid certificate time');
    return date;
}

const keyAlgorithms: Record<string, string> = {
    '1.3.101.112': 'Ed25519',
    '2.16.840.1.101.3.4.3.17': 'ML-DSA-44',
    '2.16.840.1.101.3.4.3.18': 'ML-DSA-65',
    '2.16.840.1.101.3.4.3.19': 'ML-DSA-87',
};
const curves: Record<string, string> = { '1.2.840.10045.3.1.7': 'P-256', '1.3.132.0.34': 'P-384', '1.3.132.0.35': 'P-521' };

function readKeyAlgorithm(data: Uint8Array): string {
    const [algorithm, key] = readDER(data);
    const [type, parameters] = readDER(algorithm.value);
    const oid = readOID(type.value);
    if (oid === '1.2.840.10045.2.1') {
        const curve = parameters?.tag === 0x06 ? readOID(parameters.value) : '';
        return curve ? `ECDSA ${curves[curve] ?? curve}` : 'ECDSA';
    }
    if (oid === '1.2.840.113549.1.1.1') {
        // The bit string starts with its count of unused bits.
        const [modulus] = readDER(readDER(key.value.subarray(1))[0].value);
        const digits = modulus.value[0] === 0 ? modulus.value.subarray(1) : modulus.value;
        return `RSA ${digits.length * 8 - Math.clz32(digits[0]) + 24}`;
    }
    return keyAlgorithms[oid] ?? oid;
}

function parseCertificate(der: Uint8Array): CertificateInfo {
    const fields = readDER(readDER(readDER(der)[0].value)[0].value);
    // The explicit version is absent from version 1 certificates.
    if (fields[0].tag === 0xa0) fields.shift();
    const [serial, , issuer, validity, subject, key] = fields;
    const [notBefore, notAfter] = readDER(validity.value);
    const name = readName(subject.value);
    const digits = serial.value;
    return {
        subject: name.text,
        issuer: readName(issuer.value).text,
        name: name.commonName || name.text,
        keyAlgorithm: readKeyAlgorithm(key.value),
        notBefore: readTime(notBefore),
        notAfter: readTime(notAfter),
        serial: hex(digits.length > 1 && digits[0] === 0 ? digits.subarray(1) : digits),
    };
}
