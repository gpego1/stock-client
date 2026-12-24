import { createMockApi } from './mock/mockApi'
import type { Api } from './types'

/**
 * The only place that knows the data is mocked. To use the real backend, write an
 * `Api` that calls these routes and export it here instead:
 *   /products  /category  /supplier  /users  /stock-movements
 */
export const api: Api = createMockApi(localStorage, 200)

export * from './types'
export { isLowStock } from './stock'
