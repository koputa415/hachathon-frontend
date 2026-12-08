import { ApiError, apiRequest, apiUrl } from './client.js'
import { imageUrl } from '../utils/imageUrl.js'
import { authenticatedRequest } from './session.js'

const fieldMessages = {
  title: '商品名は空白以外の1〜100文字で入力してください。',
  description: '説明は空白以外の1〜2000文字で入力してください。',
  category: '趣味クラスタ一覧から選んでください。',
  category_id: '選択した趣味クラスタのカテゴリを選んでください。',
  tags: 'タグは10個まで、1つ30文字以内で入力してください。',
  target_level: '対象レベルを選択肢から選んでください。',
  condition: '商品の状態を選んでください。',
  price: '価格は1〜999999999円の整数で入力してください。',
  image: '画像を読み取れませんでした。壊れていないJPEG・PNG・WebP画像を選んでください。',
}

export async function createItem(fields, image, signal) {
  const body = new FormData()
  body.set('item', JSON.stringify(fields))
  body.set('image', image)
  try {
    const item = await authenticatedRequest('/items/with-image', { method: 'POST', body, signal })
    if (!item || !Number.isSafeInteger(item.id) || item.id <= 0 || item.title !== fields.title) {
      throw new ApiError(0, '出品結果を確認できませんでした。重ねて送信する前に保存状況を確認してください。')
    }
    if (item.image_path !== `/items/${item.id}/image`) {
      throw new ApiError(0, '出品画像の応答を確認できませんでした。保存状況を確認してください。')
    }
    return { ...item, imageUrl: imageUrl(item.image_path, import.meta.env.VITE_ITEM_IMAGE_BASE_URL, apiUrl(item.image_path)) }
  } catch (error) {
    if (error.issues?.length) {
      error.fieldErrors = Object.fromEntries(error.issues.map(({ field }) => [field, fieldMessages[field]]))
    }
    throw error
  }
}


export function readItem(item) {
  if (!item || !Number.isSafeInteger(item.id) || item.id <= 0
    || typeof item.title !== 'string' || typeof item.description !== 'string'
    || typeof item.category !== 'string' || typeof item.condition !== 'string'
    || (item.category_id != null && (!Number.isSafeInteger(item.category_id) || item.category_id <= 0))
    || (item.tags != null && (!Array.isArray(item.tags) || item.tags.some(tag => typeof tag !== 'string')))
    || (item.target_level != null && typeof item.target_level !== 'string')
    || !Number.isSafeInteger(item.seller_id) || item.seller_id <= 0
    || !['available', 'sold', 'cancelled'].includes(item.status)
    || !Number.isSafeInteger(item.price) || item.price < 1
    || (item.image_path !== null && item.image_path !== `/items/${item.id}/image`)) {
    throw new ApiError(0, '商品データを確認できませんでした。もう一度お試しください。')
  }
  return { ...item, category_id: item.category_id ?? null, tags: item.tags ?? [], target_level: item.target_level ?? null, imageUrl: item.image_path ? imageUrl(item.image_path, import.meta.env.VITE_ITEM_IMAGE_BASE_URL, apiUrl(item.image_path)) : null }
}

// 売却済み・取消済みは一覧に出さない。バックエンドに状態フィルタが無い間の暫定として、
// 取得したページから売却済みを除く。全件が売却済みでカーソルが残る場合は、
// 上限（MAX_SKIP_PAGES）まで次ページを続けて取得し、一覧が空に見えないようにする。
const MAX_SKIP_PAGES = 5

async function fetchItemsPage(cursor, signal, filters) {
  const query = new URLSearchParams({ limit: '24' })
  if (cursor !== null) query.set('before_id', String(cursor))
  if (filters.q) query.set('q', filters.q)
  if (filters.category) query.set('category', filters.category)
  if (filters.category_id) query.set('category_id', String(filters.category_id))
  if (filters.target_level) query.set('target_level', filters.target_level)
  const page = await apiRequest(`/items?${query}`, { signal })
  if (!page || !Array.isArray(page.items)
    || (page.next_cursor !== null && (!Number.isSafeInteger(page.next_cursor) || page.next_cursor <= 0))) {
    throw new ApiError(0, '商品一覧を確認できませんでした。もう一度お試しください。')
  }
  return { items: page.items.map(readItem), nextCursor: page.next_cursor }
}

export async function listItems(cursor, signal, filters = {}) {
  let page = await fetchItemsPage(cursor, signal, filters)
  let items = page.items.filter((item) => item.status === 'available')
  for (let skipped = 0; items.length === 0 && page.nextCursor !== null && skipped < MAX_SKIP_PAGES; skipped += 1) {
    page = await fetchItemsPage(page.nextCursor, signal, filters)
    items = page.items.filter((item) => item.status === 'available')
  }
  return { items, nextCursor: page.nextCursor }
}

export async function getItem(id, signal) {
  return readItem(await apiRequest(`/items/${encodeURIComponent(id)}`, { signal }))
}


export async function cancelItem(id, signal) {
  try {
    const item = readItem(await authenticatedRequest(`/items/${encodeURIComponent(id)}/cancel`, { method: 'POST', signal }))
    if (item.id !== Number(id) || item.status !== 'cancelled') throw new ApiError(0, 'Invalid cancellation response')
    return item
  } catch (error) {
    if (error.name !== 'AbortError' && (!error.status || error.status >= 500)) {
      throw new ApiError(error.status || 0, '取り消し結果を確認できませんでした。商品を再確認してください。')
    }
    throw error
  }
}

export async function listMyItems(cursor, signal) {
  const query = new URLSearchParams({ limit: '24' })
  if (cursor !== null) query.set('before_id', String(cursor))
  const page = await authenticatedRequest(`/items/mine?${query}`, { signal })
  if (!page || !Array.isArray(page.items)
    || (page.next_cursor !== null && (!Number.isSafeInteger(page.next_cursor) || page.next_cursor <= 0))) {
    throw new ApiError(0, '自分の出品を確認できませんでした。もう一度お試しください。')
  }
  return { items: page.items.map(readItem), nextCursor: page.next_cursor }
}
