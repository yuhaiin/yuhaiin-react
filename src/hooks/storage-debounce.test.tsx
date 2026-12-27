import { act } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { useDebouncedValue } from './use-debounced-value';
import { useLocalStorage } from './use-local-storage';

let root: Root;
let host: HTMLDivElement;
beforeEach(() => { localStorage.clear(); host = document.createElement('div'); root = createRoot(host); });
afterEach(() => { act(() => root.unmount()); vi.useRealTimers(); });

it('shares a stored value between components and follows writes made elsewhere', () => {
    let save!: (next: string[] | ((previous: string[]) => string[])) => void;
    function Writer() { const [value, set] = useLocalStorage<string[]>('hosts', []); save = set; return <i>{value.join()}</i>; }
    function Reader() { return <b>{useLocalStorage<string[]>('hosts', [])[0].join()}</b>; }
    act(() => root.render(<><Writer /><Reader /></>));
    act(() => { save(['a']); save(previous => [...previous, 'b']); });
    expect(localStorage.getItem('hosts')).toBe('["a","b"]');
    expect(host.innerHTML).toBe('<i>a,b</i><b>a,b</b>');
    localStorage.setItem('hosts', '["c"]');
    act(() => { window.dispatchEvent(new Event('local-storage')); });
    expect(host.innerHTML).toBe('<i>c</i><b>c</b>');
    localStorage.setItem('hosts', 'not json');
    act(() => { window.dispatchEvent(new Event('storage')); });
    expect(host.textContent).toBe('');
});

it('waits until the value stops changing', () => {
    vi.useFakeTimers();
    function Probe({ value }: { value: string }) { return <>{useDebouncedValue(value, 250)}</>; }
    act(() => root.render(<Probe value="a" />));
    act(() => root.render(<Probe value="ab" />));
    act(() => { vi.advanceTimersByTime(200); });
    act(() => root.render(<Probe value="abc" />));
    act(() => { vi.advanceTimersByTime(200); });
    expect(host.textContent).toBe('a');
    act(() => { vi.advanceTimersByTime(50); });
    expect(host.textContent).toBe('abc');
});
