import { useCallback, useMemo, useState, useSyncExternalStore } from 'react';

// `storage` reports other tabs only; `local-storage` reports this one, and
// apiurl.tsx, ApiCacheBoundary and the session listen for it too.
function subscribe(update: () => void) {
    window.addEventListener('storage', update);
    window.addEventListener('local-storage', update);
    return () => {
        window.removeEventListener('storage', update);
        window.removeEventListener('local-storage', update);
    };
}

function parse<T>(raw: string | null, fallback: T): T {
    if (!raw) return fallback;
    try {
        return JSON.parse(raw) as T;
    } catch {
        return fallback;
    }
}

/** A JSON value in localStorage, shared by every component and tab that reads the key. */
export function useLocalStorage<T>(key: string, initialValue: T): [T, (next: T | ((previous: T) => T)) => void] {
    const [fallback] = useState(() => initialValue);
    const raw = useSyncExternalStore(subscribe, () => window.localStorage.getItem(key), () => null);
    const value = useMemo(() => parse(raw, fallback), [raw, fallback]);
    const setValue = useCallback((next: T | ((previous: T) => T)) => {
        try {
            const resolved = next instanceof Function ? next(parse(window.localStorage.getItem(key), fallback)) : next;
            window.localStorage.setItem(key, JSON.stringify(resolved));
            window.dispatchEvent(new StorageEvent('local-storage', { key }));
        } catch (error) {
            console.warn(`Could not save ${key}:`, error);
        }
    }, [key, fallback]);
    return [value, setValue];
}
