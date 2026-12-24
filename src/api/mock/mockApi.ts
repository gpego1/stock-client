import { assertCanMove, currentStock } from '../stock'
import {
  ApiError,
  type Api,
  type CategoryInput,
  type Product,
  type ProductInput,
  type Role,
  type StockMovement,
  type SupplierInput,
  type User,
  type UserInput,
} from '../types'
import type { Database } from './seed'
import { createStore, type StorageLike } from './store'

const digits = (text: string) => text.replace(/\D/g, '')
const same = (a: string, b: string) => a.trim().toLowerCase() === b.trim().toLowerCase()

function required(value: string, label: string): string {
  const text = value.trim()
  if (!text) throw new ApiError(400, `${label} is required.`)
  return text
}

function validEmail(value: string): string {
  const email = value.trim()
  if (!/^\S+@\S+\.\S+$/.test(email)) throw new ApiError(400, 'Enter a valid email address.')
  return email
}

function find<T extends { id: number }>(rows: T[], id: number, label: string): T {
  const row = rows.find((r) => r.id === id)
  if (!row) throw new ApiError(404, `${label} not found.`)
  return row
}

function conflictIf(condition: boolean, message: string): void {
  if (condition) throw new ApiError(409, message)
}

function toProduct(db: Database, row: Database['products'][number]): Product {
  return {
    ...row,
    currentStock: currentStock(db.movements, row.id),
    hasMovements: db.movements.some((m) => m.productId === row.id),
  }
}

function checkCategory(input: CategoryInput): CategoryInput {
  return {
    name: required(input.name, 'Name'),
    description: required(input.description, 'Description'),
  }
}

function checkSupplier(db: Database, input: SupplierInput, id?: number): SupplierInput {
  const supplier = {
    name: required(input.name, 'Name'),
    cnpj: digits(input.cnpj),
    phone: required(input.phone, 'Phone'),
    email: validEmail(input.email),
  }
  if (supplier.cnpj.length !== 14) throw new ApiError(400, 'CNPJ must have 14 digits.')
  const others = db.suppliers.filter((s) => s.id !== id)
  conflictIf(others.some((s) => digits(s.cnpj) === supplier.cnpj), 'Another supplier already has this CNPJ.')
  conflictIf(others.some((s) => same(s.email, supplier.email)), 'Another supplier already has this email.')
  return supplier
}

function checkProduct(db: Database, input: ProductInput, id?: number): ProductInput {
  const code = required(input.code, 'Code')
  const name = required(input.name, 'Name')
  if (!Number.isFinite(input.price) || input.price < 0) {
    throw new ApiError(400, 'Price must be zero or more.')
  }
  if (!Number.isInteger(input.minimumStock) || input.minimumStock < 0) {
    throw new ApiError(400, 'Minimum stock must be a whole number, zero or more.')
  }
  find(db.categories, input.categoryId, 'Category')
  find(db.suppliers, input.supplierId, 'Supplier')
  conflictIf(
    db.products.some((p) => p.id !== id && same(p.code, code)),
    `Another product already uses the code ${code}.`,
  )
  return {
    code,
    name,
    price: Math.round(input.price * 100) / 100,
    minimumStock: input.minimumStock,
    active: input.active,
    categoryId: input.categoryId,
    supplierId: input.supplierId,
  }
}

/** The password is checked, then dropped: the mock never stores it. */
function checkUser(db: Database, input: UserInput, id?: number): Omit<User, 'id'> {
  const name = required(input.name, 'Name')
  const email = validEmail(input.email)
  const keepsPassword = id !== undefined && input.password === ''
  if (!keepsPassword && input.password.length < 6) {
    throw new ApiError(400, 'Password must be at least 6 characters long.')
  }
  conflictIf(
    db.users.some((u) => u.id !== id && same(u.email, email)),
    'Another user already has this email.',
  )
  return { name, email, role: input.role }
}

export function createMockApi(storage: StorageLike, delayMs = 0): Api {
  const store = createStore(storage)
  const wait = () => new Promise((resolve) => setTimeout(resolve, delayMs))

  function authorize(db: Database, role?: Role): User {
    const user = db.users.find((u) => u.id === db.sessionUserId)
    if (!user) throw new ApiError(401, 'Sign in to continue.')
    if (role && user.role !== role) {
      const who = role === 'ADMIN' ? 'an admin' : 'an operator'
      throw new ApiError(403, `Only ${who} can do this.`)
    }
    return user
  }

  async function query<T>(run: (db: Database) => T): Promise<T> {
    await wait()
    const db = store.read()
    authorize(db)
    return run(db)
  }

  /** Nothing is saved when `run` throws. */
  async function mutate<T>(role: Role, run: (db: Database, user: User) => T): Promise<T> {
    await wait()
    const db = store.read()
    const result = run(db, authorize(db, role))
    store.write(db)
    return result
  }

  function addMovement(
    db: Database,
    movement: Omit<StockMovement, 'id' | 'occurredAt'>,
  ): StockMovement {
    assertCanMove(db.movements, movement)
    const row = { ...movement, id: db.nextId++, occurredAt: new Date().toISOString() }
    db.movements.push(row)
    return row
  }

  return {
    categories: {
      list: () => query((db) => db.categories),
      create: (input) =>
        mutate('ADMIN', (db) => {
          const row = { id: db.nextId++, ...checkCategory(input) }
          db.categories.push(row)
          return row
        }),
      update: (id, input) =>
        mutate('ADMIN', (db) =>
          Object.assign(find(db.categories, id, 'Category'), checkCategory(input)),
        ),
      remove: (id) =>
        mutate('ADMIN', (db) => {
          conflictIf(
            db.products.some((p) => p.categoryId === id),
            'This category still has products. Move them to another category first.',
          )
          db.categories = db.categories.filter((c) => c.id !== id)
        }),
    },

    suppliers: {
      list: () => query((db) => db.suppliers),
      create: (input) =>
        mutate('ADMIN', (db) => {
          const row = { id: db.nextId++, ...checkSupplier(db, input) }
          db.suppliers.push(row)
          return row
        }),
      update: (id, input) =>
        mutate('ADMIN', (db) => {
          const row = find(db.suppliers, id, 'Supplier')
          if (digits(input.cnpj) !== digits(row.cnpj)) {
            throw new ApiError(400, "A supplier's CNPJ can't be changed.")
          }
          return Object.assign(row, checkSupplier(db, input, id))
        }),
      remove: (id) =>
        mutate('ADMIN', (db) => {
          conflictIf(
            db.products.some((p) => p.supplierId === id),
            'This supplier still has products. Move them to another supplier first.',
          )
          db.suppliers = db.suppliers.filter((s) => s.id !== id)
        }),
    },

    products: {
      list: () => query((db) => db.products.map((p) => toProduct(db, p))),
      create: (input) =>
        mutate('ADMIN', (db) => {
          const row = { id: db.nextId++, ...checkProduct(db, input) }
          db.products.push(row)
          return toProduct(db, row)
        }),
      update: (id, input) =>
        mutate('ADMIN', (db) => {
          const row = find(db.products, id, 'Product')
          return toProduct(db, Object.assign(row, checkProduct(db, input, id)))
        }),
      remove: (id) =>
        mutate('ADMIN', (db) => {
          conflictIf(
            db.movements.some((m) => m.productId === id),
            "This product has stock movements, so it can't be deleted. Deactivate it instead.",
          )
          db.products = db.products.filter((p) => p.id !== id)
        }),
    },

    users: {
      list: () => query((db) => db.users),
      create: (input) =>
        mutate('ADMIN', (db) => {
          const row = { id: db.nextId++, ...checkUser(db, input) }
          db.users.push(row)
          return row
        }),
      update: (id, input) =>
        mutate('ADMIN', (db, me) => {
          const row = find(db.users, id, 'User')
          conflictIf(id === me.id && input.role !== me.role, "You can't change your own role.")
          return Object.assign(row, checkUser(db, input, id))
        }),
      remove: (id) =>
        mutate('ADMIN', (db, me) => {
          conflictIf(id === me.id, "You can't delete yourself.")
          conflictIf(
            db.movements.some((m) => m.userId === id),
            "This user has recorded stock movements, so they can't be deleted.",
          )
          db.users = db.users.filter((u) => u.id !== id)
        }),
    },

    movements: {
      list: () => query((db) => db.movements),
      create: (input) =>
        mutate('OPERATOR', (db, me) => {
          const product = find(db.products, input.productId, 'Product')
          if (!product.active) {
            throw new ApiError(400, 'This product is inactive, so it takes no new movements.')
          }
          return addMovement(db, {
            productId: product.id,
            userId: me.id,
            type: input.type,
            quantity: input.quantity,
            note: input.note.trim(),
            reversalOfId: null,
          })
        }),
      reverse: (id) =>
        mutate('OPERATOR', (db, me) => {
          const original = find(db.movements, id, 'Movement')
          conflictIf(original.reversalOfId !== null, "A reversal can't be reversed.")
          conflictIf(
            db.movements.some((m) => m.reversalOfId === id),
            'This movement was already reversed.',
          )
          return addMovement(db, {
            productId: original.productId,
            userId: me.id,
            type: original.type === 'IN' ? 'OUT' : 'IN',
            quantity: original.quantity,
            note: original.note ? `Reversal: ${original.note}` : 'Reversal',
            reversalOfId: id,
          })
        }),
    },

    session: {
      demoUsers: async () => {
        await wait()
        return store.read().users
      },
      current: async () => {
        await wait()
        const db = store.read()
        return db.users.find((u) => u.id === db.sessionUserId) ?? null
      },
      signIn: async (userId) => {
        await wait()
        const db = store.read()
        const user = find(db.users, userId, 'User')
        db.sessionUserId = userId
        store.write(db)
        return user
      },
      signOut: async () => {
        const db = store.read()
        db.sessionUserId = null
        store.write(db)
      },
    },

    resetDemoData: async () => {
      await wait()
      store.reset()
    },
  }
}
