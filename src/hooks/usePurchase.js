import { getPurchase } from '../api/purchases.js'
import { useRecord } from './useRecord.js'

export function usePurchase(purchaseId) {
  const { value, ...state } = useRecord(purchaseId, getPurchase)
  return { ...state, purchase: value }
}
