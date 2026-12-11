import { ApiError } from './errors.js'
import { authenticatedRequest } from './session.js'

function readSelection(value) {
  if (!Array.isArray(value?.hobbies) || value.hobbies.length > 20
    || value.hobbies.some(hobby => !hobby || !Number.isSafeInteger(hobby.id) || hobby.id <= 0
      || typeof hobby.name !== 'string' || !hobby.name.trim() || hobby.recommendation_enabled !== true)
    || new Set(value.hobbies.map(hobby => hobby.id)).size !== value.hobbies.length) {
    throw new ApiError(0, '登録した趣味の応答を確認できませんでした。再読み込みして確認してください。')
  }
  return value.hobbies
}

export async function getUserHobbies(signal) {
  return readSelection(await authenticatedRequest('/users/me/hobbies', { signal }))
}

export async function saveUserHobbies(clusterIds, signal) {
  return readSelection(await authenticatedRequest('/users/me/hobbies', { method: 'PUT', body: { cluster_ids: clusterIds }, signal }))
}
