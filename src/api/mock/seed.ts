import type { Category, MovementType, ProductInput, StockMovement, Supplier, User } from '../types'

export interface Database {
  categories: Category[]
  suppliers: Supplier[]
  users: User[]
  products: (ProductInput & { id: number })[]
  movements: StockMovement[]
  nextId: number
  sessionUserId: number | null
}

const OPERATOR_ID = 2

// product id, type, quantity, days ago, note
const history: [number, MovementType, number, number, string][] = [
  [1, 'IN', 60, 14, 'Opening stock'],
  [2, 'IN', 40, 14, 'Opening stock'],
  [3, 'IN', 25, 14, 'Opening stock'],
  [4, 'IN', 120, 13, 'Opening stock'],
  [5, 'IN', 30, 13, 'Opening stock'],
  [6, 'IN', 200, 13, 'Opening stock'],
  [7, 'IN', 12, 12, 'Opening stock'],
  [1, 'OUT', 18, 11, 'Order 1041'],
  [4, 'OUT', 45, 10, 'Order 1042'],
  [2, 'OUT', 22, 9, 'Order 1045'],
  [6, 'OUT', 60, 8, 'Packing bench'],
  [3, 'OUT', 9, 7, 'Order 1050'],
  [7, 'OUT', 12, 6, 'Clearing discontinued line'],
  [2, 'OUT', 12, 5, 'Order 1053'],
  [5, 'OUT', 8, 4, 'Order 1055'],
  [4, 'OUT', 30, 3, 'Order 1058'],
  [1, 'IN', 24, 2, 'Delivery from Ferragens Aurora'],
  [3, 'OUT', 6, 2, 'Order 1061'],
  [6, 'OUT', 35, 1, 'Packing bench'],
  [5, 'OUT', 14, 0, 'Order 1064'],
]

export function createSeed(): Database {
  const now = Date.now()
  return {
    categories: [
      { id: 1, name: 'Hand tools', description: 'Hammers, screwdrivers, wrenches' },
      { id: 2, name: 'Fasteners', description: 'Screws, bolts and anchors' },
      { id: 3, name: 'Safety', description: 'Protective equipment' },
      { id: 4, name: 'Packaging', description: 'Boxes, tape and wrap' },
    ],
    suppliers: [
      { id: 1, name: 'Ferragens Aurora', cnpj: '12345678000195', phone: '(11) 4002-1000', email: 'vendas@aurora.example' },
      { id: 2, name: 'Protege EPI', cnpj: '98765432000198', phone: '(21) 3003-2000', email: 'contato@protege.example' },
      { id: 3, name: 'Embala Sul', cnpj: '45678912000155', phone: '(51) 3004-3000', email: 'pedidos@embala.example' },
    ],
    users: [
      { id: 1, name: 'Ana Admin', email: 'ana@stock.example', role: 'ADMIN' },
      { id: OPERATOR_ID, name: 'Otto Operator', email: 'otto@stock.example', role: 'OPERATOR' },
    ],
    products: [
      { id: 1, code: 'HT-001', name: 'Claw hammer 27 mm', price: 48.9, minimumStock: 20, active: true, categoryId: 1, supplierId: 1 },
      { id: 2, code: 'HT-002', name: 'Screwdriver set, 6 pieces', price: 72.5, minimumStock: 15, active: true, categoryId: 1, supplierId: 1 },
      { id: 3, code: 'HT-003', name: 'Adjustable wrench 10"', price: 64, minimumStock: 10, active: true, categoryId: 1, supplierId: 1 },
      { id: 4, code: 'FS-001', name: 'Wall anchor 8 mm, box of 100', price: 19.9, minimumStock: 30, active: true, categoryId: 2, supplierId: 1 },
      { id: 5, code: 'SF-001', name: 'Safety goggles', price: 23.4, minimumStock: 12, active: true, categoryId: 3, supplierId: 2 },
      { id: 6, code: 'PK-001', name: 'Packing tape 48 mm', price: 7.8, minimumStock: 50, active: true, categoryId: 4, supplierId: 3 },
      { id: 7, code: 'SF-002', name: 'Dust mask, old model', price: 3.2, minimumStock: 0, active: false, categoryId: 3, supplierId: 2 },
      { id: 8, code: 'PK-002', name: 'Cardboard box 40 × 30 cm', price: 4.6, minimumStock: 40, active: true, categoryId: 4, supplierId: 3 },
    ],
    movements: history.map(([productId, type, quantity, daysAgo, note], index) => ({
      id: index + 1,
      productId,
      userId: OPERATOR_ID,
      type,
      quantity,
      occurredAt: new Date(now - daysAgo * 86_400_000 - (history.length - index) * 60_000).toISOString(),
      note,
      reversalOfId: null,
    })),
    nextId: 100,
    sessionUserId: null,
  }
}
