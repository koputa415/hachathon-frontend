import { ApiError, AUTH_CONFIGURATION_MESSAGE as configurationMessage, readApiError } from './errors.js'

export { ApiError } from './errors.js'

const apiBase = (import.meta.env.VITE_API_BASE_URL?.trim() || '/api').replace(/\/+$/, '')

export async function apiRequest(path, { method = 'GET', body, token, signal, timeoutMs } = {}) {
  let response
  const multipart = body instanceof FormData
  const timeout = AbortSignal.timeout(timeoutMs ?? (multipart ? 45000 : 15000))
  const requestSignal = signal ? AbortSignal.any([signal, timeout]) : timeout
  try {
    response = await fetch(`${apiBase}${path}`, {
      method, signal: requestSignal, cache: 'no-store', credentials: 'omit',
      headers: {
        Accept: 'application/json',
        ...(body === undefined || multipart ? {} : { 'Content-Type': 'application/json' }),
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
      },
      ...(body === undefined ? {} : { body: multipart ? body : JSON.stringify(body) }),
    })
  } catch (error) {
    if (error.name === 'AbortError') throw error
    throw new ApiError(0, '接続できませんでした。通信環境を確認して、もう一度お試しください。')
  }
  const authPath = /^\/auth\/(register|login|me|google(?:\/(?:config|challenge))?)$/.test(path)
  if (!response.ok) throw await readApiError(response, path, method)
  if (authPath && response.headers.get('content-type')?.includes('text/html')) {
    throw new ApiError(response.status, configurationMessage)
  }
  try {
    return await response.json()
  } catch {
    throw new ApiError(0, '応答を確認できませんでした。もう一度お試しください。')
  }
}


export function apiUrl(path) {
  return `${apiBase}${path}`
}
