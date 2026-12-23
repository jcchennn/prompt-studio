import { useCallback, useEffect, useState } from 'react'
import type { Lost } from './core/persisted'

const PREFIX = 'prompt-studio:'

/** Reads what storage holds into a value: null when it cannot (the stored text is then kept as a backup). */
export type Reader<T> = (data: unknown, lost: Lost) => T | null

interface Options<T> {
  /**
   * Follow other tabs (default): the value changes when another tab writes it, and an update computed from the
   * previous value starts from what storage holds now, so one tab never writes over another's change.
   * The open recipe is each tab's own and does not follow.
   */
  sync?: boolean
  /** Checks and repairs what storage holds. Without one, any JSON is taken as it is. */
  read?: Reader<T>
}

/** The text last read or written for each key, with its value, so a read parses only what changed. */
const cache = new Map<string, { raw: string | null; value: unknown }>()

function stored(key: string): string | null {
  try {
    return localStorage.getItem(PREFIX + key)
  } catch {
    return cache.get(key)?.raw ?? null
  }
}

function hash(s: string): string {
  let h = 2166136261
  for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 16777619)
  return (h >>> 0).toString(36)
}

/** Keeps text the app could not read whole, beside it, so nothing the user made is lost to a bad write or a newer version. */
function keepCopy(key: string, raw: string) {
  try {
    localStorage.setItem(`${PREFIX}${key}:backup-${hash(raw)}`, raw)
  } catch {
    /* no room: the original stays until the next write */
  }
}

function decode<T>(key: string, raw: string | null, fallback: () => T, read?: Reader<T>): T {
  const hit = cache.get(key)
  if (hit && hit.raw === raw) return hit.value as T
  let value: T | null = null
  if (raw !== null) {
    let partial = false
    try {
      const data: unknown = JSON.parse(raw)
      value = read ? read(data, () => (partial = true)) : (data as T)
    } catch {
      value = null
    }
    if (value === null || partial) keepCopy(key, raw)
  }
  const result = value ?? fallback()
  cache.set(key, { raw, value: result })
  return result
}

/** Keys whose last write failed (private mode, full storage): their latest value lives only in memory. */
const unwritten = new Set<string>()

function write(key: string, value: unknown) {
  const raw = JSON.stringify(value)
  cache.set(key, { raw, value })
  try {
    localStorage.setItem(PREFIX + key, raw)
    unwritten.delete(key)
  } catch {
    unwritten.add(key)
  }
}

interface How<T> {
  fallback: () => T
  read?: Reader<T>
}

/** What a key holds now, read through its reader. */
export const readStored = <T>(key: string, how: How<T>): T => decode(key, stored(key), how.fallback, how.read)

/**
 * Applies an update and writes it. With `sync`, an update computed from the previous value starts from what
 * storage holds now (another tab may have written since), so one tab never writes over another's recipes.
 */
export function updateStored<T>(key: string, next: T | ((prev: T) => T), sync: boolean, how: How<T>): T {
  const own = cache.get(key)
  const prev = (sync && !unwritten.has(key)) || !own ? readStored(key, how) : (own.value as T)
  const value = typeof next === 'function' ? (next as (prev: T) => T)(prev) : next
  write(key, value)
  return value
}

/** useState that survives reloads, kept in step across tabs. Storage failures (private mode, quota) degrade to memory-only. */
export function useStored<T>(key: string, fallback: T | (() => T), { sync = true, read }: Options<T> = {}) {
  // The fallback and the reader belong to the key: they are fixed from the first render.
  const [how] = useState<How<T>>(() => ({ fallback: () => (typeof fallback === 'function' ? (fallback as () => T)() : fallback), read }))
  const [value, setValue] = useState<T>(() => readStored(key, how))

  const set = useCallback((next: T | ((prev: T) => T)) => setValue(updateStored(key, next, sync, how)), [key, sync, how])

  useEffect(() => {
    if (!sync) return
    const onStorage = (e: StorageEvent) => {
      if (e.storageArea === localStorage && e.key === PREFIX + key) setValue(decode(key, e.newValue, how.fallback, how.read))
    }
    window.addEventListener('storage', onStorage)
    return () => window.removeEventListener('storage', onStorage)
  }, [key, sync, how])

  return [value, set] as const
}

/** Puts a stored value aside (a copy is kept), so the next load starts from the default: the error page's way out. */
export function forget(key: string) {
  const raw = stored(key)
  if (raw !== null) keepCopy(key, raw)
  cache.delete(key)
  try {
    localStorage.removeItem(PREFIX + key)
  } catch {
    /* nothing stored */
  }
}

export async function copyText(text: string): Promise<boolean> {
  try {
    await navigator.clipboard.writeText(text)
    return true
  } catch {
    const ta = document.createElement('textarea')
    ta.value = text
    ta.style.position = 'fixed'
    ta.style.opacity = '0'
    document.body.appendChild(ta)
    ta.select()
    const ok = document.execCommand('copy')
    ta.remove()
    return ok
  }
}
