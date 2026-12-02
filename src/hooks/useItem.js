import { getItem } from '../api/items.js'
import { useRecord } from './useRecord.js'

export function useItem(itemId) {
  const { value, ...state } = useRecord(itemId, getItem)
  return { ...state, item: value }
}
