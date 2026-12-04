import { ApiError, apiRequest } from './client.js'

export async function getHobbyCategories(signal) {
  const rows = await apiRequest('/hobby-categories?include_other=true', { signal })
  if (!Array.isArray(rows) || rows.length === 0 || rows.some(row => !row
    || !Number.isSafeInteger(row.id) || row.id <= 0 || !Number.isSafeInteger(row.cluster_id) || row.cluster_id <= 0
    || typeof row.name !== 'string' || !row.name.trim() || row.name.length > 40
    || typeof row.cluster_name !== 'string' || !row.cluster_name.trim() || row.cluster_name.length > 20)
    || new Set(rows.map(row => row.id)).size !== rows.length) {
    throw new ApiError(0, 'カテゴリの応答を確認できませんでした。もう一度お試しください。')
  }
  return rows
}

export async function getItemOptions(signal) {
  const value = await apiRequest('/items/options', { signal })
  if (!value || !Array.isArray(value.target_levels) || value.target_levels.length === 0
    || value.target_levels.some(level => typeof level !== 'string' || !level.trim() || level.length > 20)
    || new Set(value.target_levels).size !== value.target_levels.length
    || !Number.isSafeInteger(value.tag_max_count) || value.tag_max_count < 1 || value.tag_max_count > 100
    || !Number.isSafeInteger(value.tag_max_length) || value.tag_max_length < 1 || value.tag_max_length > 100) {
    throw new ApiError(0, '入力の選択肢を確認できませんでした。もう一度お試しください。')
  }
  return { targetLevels: value.target_levels, tagMaxCount: value.tag_max_count, tagMaxLength: value.tag_max_length }
}
