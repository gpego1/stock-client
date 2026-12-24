export type Role = 'ADMIN' | 'OPERATOR'
export type MovementType = 'IN' | 'OUT'

export interface Category {
  id: number
  name: string
  description: string
}

export interface Supplier {
  id: number
  name: string
  cnpj: string
  phone: string
  email: string
}

export interface User {
  id: number
  name: string
  email: string
  role: Role
}

export interface Product {
  id: number
  code: string
  name: string
  price: number
  minimumStock: number
  active: boolean
  categoryId: number
  supplierId: number
  /** Calculated from the movements, never stored. */
  currentStock: number
  /** A product with movements can only be deactivated, not deleted. */
  hasMovements: boolean
}

export interface StockMovement {
  id: number
  productId: number
  userId: number
  type: MovementType
  quantity: number
  /** ISO date. */
  occurredAt: string
  note: string
  /** The movement this one corrects, if any. */
  reversalOfId: number | null
}

export type CategoryInput = Omit<Category, 'id'>
export type SupplierInput = Omit<Supplier, 'id'>
export type ProductInput = Omit<Product, 'id' | 'currentStock' | 'hasMovements'>
/** On update, a blank password means "keep the current one". */
export type UserInput = Omit<User, 'id'> & { password: string }
export type MovementInput = Pick<StockMovement, 'productId' | 'type' | 'quantity' | 'note'>

/** `status` follows the HTTP codes the real backend would answer with. */
export class ApiError extends Error {
  status: number

  constructor(status: number, message: string) {
    super(message)
    this.name = 'ApiError'
    this.status = status
  }
}

export interface Crud<T, Input> {
  list(): Promise<T[]>
  create(input: Input): Promise<T>
  update(id: number, input: Input): Promise<T>
  remove(id: number): Promise<void>
}

export interface Api {
  categories: Crud<Category, CategoryInput>
  suppliers: Crud<Supplier, SupplierInput>
  products: Crud<Product, ProductInput>
  users: Crud<User, UserInput>
  movements: {
    list(): Promise<StockMovement[]>
    create(input: MovementInput): Promise<StockMovement>
    reverse(id: number): Promise<StockMovement>
  }
  session: {
    demoUsers(): Promise<User[]>
    current(): Promise<User | null>
    signIn(userId: number): Promise<User>
    signOut(): Promise<void>
  }
  resetDemoData(): Promise<void>
}
