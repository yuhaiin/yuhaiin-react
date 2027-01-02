/** Parses a wire or form value; anything that is not a finite number becomes 0. */
export function numberValue(value: unknown): number {
    if (typeof value !== 'number' && typeof value !== 'string') return 0;
    const parsed = Number(value);
    return Number.isFinite(parsed) ? parsed : 0;
}
