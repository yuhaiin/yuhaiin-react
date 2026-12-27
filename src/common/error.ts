import type { APIError } from '@/api/client';

/** The message of an Error, an APIError or any other thrown value. */
export function errorMessage(error: unknown): string {
    if (error instanceof Error) return error.message;
    if (error && typeof error === 'object' && 'msg' in error && error.msg != null) return String(error.msg);
    return String(error);
}

/** Normalizes a thrown value to an APIError; undefined when there is no error. */
export function errorOf(error: unknown): APIError | undefined {
    if (!error) return undefined;
    if (typeof error === 'object' && 'code' in error && 'msg' in error) return error as APIError;
    return { code: 500, msg: errorMessage(error) };
}

/** The raw response body of an APIError as text. */
export function errorRaw(raw: unknown): string | undefined {
    if (raw === undefined || raw === null) return undefined;
    if (typeof raw === 'string') return raw;
    try {
        return JSON.stringify(raw);
    } catch {
        return String(raw);
    }
}
