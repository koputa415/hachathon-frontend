import { apiRequest } from './client.js'

export async function getGoogleConfig(signal) {
  const config = await apiRequest('/auth/google/config', { signal })
  if (config?.enabled !== true) return null
  if (typeof config.client_id !== 'string' || !/^[A-Za-z0-9][A-Za-z0-9._-]{0,220}\.apps\.googleusercontent\.com$/.test(config.client_id)
    || !Array.isArray(config.allowed_origins) || !config.allowed_origins.includes(window.location.origin)) return null
  return config
}

export async function getGoogleChallenge(signal) {
  const challenge = await apiRequest('/auth/google/challenge', { method: 'POST', body: {}, signal })
  if (!/^[A-Za-z0-9_-]{43}$/.test(challenge?.nonce) || challenge.expires_in !== 300) throw new Error('Googleログインの準備を確認できませんでした。')
  return challenge
}
