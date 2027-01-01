import { useSyncExternalStore } from 'react';

const KEY = 'dwello.saved';
const listeners = new Set<() => void>();
let saved = read();

function read(): number[] {
  try {
    const value: unknown = JSON.parse(localStorage.getItem(KEY) ?? '[]');
    return Array.isArray(value) ? value.filter((id) => typeof id === 'number') : [];
  } catch {
    return [];
  }
}

function toggle(id: number) {
  saved = saved.includes(id) ? saved.filter((item) => item !== id) : [...saved, id];
  try {
    localStorage.setItem(KEY, JSON.stringify(saved));
  } catch {
    // Storage can be blocked; the choice then lasts until the page is closed.
  }
  listeners.forEach((listener) => listener());
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

/** Saved homes, kept on this device and shared by every card and page. */
export function useSaved(id: number) {
  const list = useSyncExternalStore(subscribe, () => saved);
  return [list.includes(id), () => toggle(id)] as const;
}
