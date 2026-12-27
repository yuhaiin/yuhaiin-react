import { expect, it } from 'vitest';
import { errorMessage, errorOf } from './error';
import { numberValue } from './number';

it('reads the message of every kind of thrown value', () => {
    expect(errorMessage(new Error('boom'))).toBe('boom');
    expect(errorMessage({ code: 404, msg: 'missing' })).toBe('missing');
    expect(errorMessage('text')).toBe('text');
});

it('keeps an APIError as it is and wraps anything else', () => {
    const error = { code: 404, msg: 'missing', raw: { a: 1 } };
    expect(errorOf(error)).toBe(error);
    expect(errorOf(new Error('boom'))).toEqual({ code: 500, msg: 'boom' });
    expect(errorOf(undefined)).toBeUndefined();
});

it('turns anything that is not a finite number into 0', () => {
    expect(['12', 3, '', 'x', undefined, null, true, Infinity].map(numberValue)).toEqual([12, 3, 0, 0, 0, 0, 0, 0]);
});
