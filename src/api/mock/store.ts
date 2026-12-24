import { createSeed, type Database } from './seed'

const KEY = 'stock-client:v1'
const TABLES = ['categories', 'suppliers', 'users', 'products', 'movements'] as const

export type StorageLike = Pick<Storage, 'getItem' | 'setItem'>

export function createStore(storage: StorageLike) {
  function write(db: Database): void {
    storage.setItem(KEY, JSON.stringify(db))
  }

  function reset(): Database {
    const db = createSeed()
    write(db)
    return db
  }

  /** Always a fresh copy, so callers can change it freely before `write`. */
  function read(): Database {
    try {
      const db = JSON.parse(storage.getItem(KEY) ?? 'null')
      if (db && typeof db.nextId === 'number' && TABLES.every((t) => Array.isArray(db[t]))) return db
    } catch {
      // Unreadable data: start again from the demo data.
    }
    return reset()
  }

  return { read, write, reset }
}
