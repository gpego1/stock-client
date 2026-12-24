import { ApiError, type MovementInput, type Product, type StockMovement } from './types'

/** Rule 2: current stock is the sum of IN movements minus the sum of OUT movements. */
export function currentStock(movements: StockMovement[], productId: number): number {
  return movements
    .filter((m) => m.productId === productId)
    .reduce((total, m) => total + (m.type === 'IN' ? m.quantity : -m.quantity), 0)
}

/** Rule 4: low when the stock is equal to or below the minimum. */
export function isLowStock(product: Pick<Product, 'currentStock' | 'minimumStock'>): boolean {
  return product.currentStock <= product.minimumStock
}

/** Rules 1 and 3: whole quantities above zero, and never a negative stock. */
export function assertCanMove(
  movements: StockMovement[],
  input: Pick<MovementInput, 'productId' | 'type' | 'quantity'>,
): void {
  if (!Number.isInteger(input.quantity) || input.quantity <= 0) {
    throw new ApiError(400, 'Quantity must be a whole number greater than zero.')
  }
  const available = currentStock(movements, input.productId)
  if (input.type === 'OUT' && input.quantity > available) {
    throw new ApiError(400, `Only ${available} in stock, so ${input.quantity} can't go out.`)
  }
}
