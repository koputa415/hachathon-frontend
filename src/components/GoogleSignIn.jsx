import { useEffect, useRef, useState } from 'react'
import { getGoogleChallenge, getGoogleConfig } from '../api/google.js'
import { loadGoogleIdentity } from '../api/google-sdk.js'
import './GoogleSignIn.css'

export default function GoogleSignIn({ signIn, disabled, onBusyChange }) {
  const button = useRef(null)
  const attempt = useRef(null)
  const active = useRef(false)
  const busy = useRef(false)
  const disabledRef = useRef(disabled)
  const signInRef = useRef(signIn)
  const busyChangeRef = useRef(onBusyChange)
  const [reload, setReload] = useState(0)
  const [state, setState] = useState('hidden')
  const [error, setError] = useState('')
  useEffect(() => { disabledRef.current = disabled; signInRef.current = signIn; busyChangeRef.current = onBusyChange }, [disabled, signIn, onBusyChange])

  async function complete(password) {
    if (busy.current || disabledRef.current || !attempt.current) return
    busy.current = true
    busyChangeRef.current(true)
    setError('')
    setState('pending')
    try {
      const payload = { ...attempt.current, ...(password ? { existing_password: password } : {}) }
      await signInRef.current(payload)
      if (active.current) { attempt.current = null; setState('expired') }
    } catch (failure) {
      if (!active.current) return
      setError(failure.message)
      if (failure.code === 'google_link_required' || (password && failure.status === 401)) setState('link')
      else { attempt.current = null; setState('expired') }
    } finally {
      busy.current = false
      busyChangeRef.current(false)
    }
  }
  const completeRef = useRef(complete)
  useEffect(() => { completeRef.current = complete })

  useEffect(() => {
    active.current = true
    let cancelled = false
    let timer
    let identity
    const controller = new AbortController()
    attempt.current = null
    async function prepare() {
      try {
        const config = await getGoogleConfig(controller.signal)
        if (cancelled || !config) return
        setState('loading')
        identity = await loadGoogleIdentity()
        if (cancelled) return
        const challenge = await getGoogleChallenge(controller.signal)
        if (cancelled) return
        identity.initialize({
          client_id: config.client_id, nonce: challenge.nonce, auto_select: false, ux_mode: 'popup',
          callback: ({ credential }) => {
            if (cancelled || busy.current || disabledRef.current || typeof credential !== 'string' || !credential) return
            attempt.current = { credential, nonce: challenge.nonce }
            void completeRef.current()
          },
        })
        button.current.replaceChildren()
        identity.renderButton(button.current, { type: 'standard', theme: 'outline', size: 'large', text: 'continue_with', shape: 'rectangular', locale: 'ja', width: Math.min(320, button.current.clientWidth || 280) })
        setState('ready')
        timer = window.setTimeout(() => {
          if (cancelled || busy.current) return
          attempt.current = null
          setState('expired')
        }, (challenge.expires_in - 10) * 1000)
      } catch (failure) {
        if (cancelled || failure.name === 'AbortError') return
        // 古いAPIでGoogle認証がない間は従来のフォームだけを表示する。
        if ([404, 405].includes(failure.status)) return
        setError('Googleログインを準備できませんでした。メールアドレスでもログインできます。')
        setState('expired')
      }
    }
    void prepare()
    return () => {
      cancelled = true
      active.current = false
      attempt.current = null
      controller.abort()
      clearTimeout(timer)
      identity?.cancel()
    }
  }, [reload])

  function retry() { attempt.current = null; setError(''); setState('loading'); setReload(value => value + 1) }
  async function link(event) {
    event.preventDefault()
    const input = event.currentTarget.elements.namedItem('google-password')
    const password = input.value
    input.value = ''
    await complete(password)
  }

  return <section className="google-sign-in page-panel page-stack" aria-label="Googleアカウントでログイン" hidden={state === 'hidden'} aria-busy={state === 'pending'}>
    <p className="page-muted">またはGoogleアカウントで続ける</p>
    {state === 'loading' && <p role="status">Googleログインを準備中…</p>}
    <div ref={button} className="google-sign-in-button" hidden={state !== 'ready' || disabled} />
    {state === 'pending' && <p role="status">Googleアカウントを確認中…</p>}
    {state === 'link' && <form className="page-stack" onSubmit={link}>
      <p>登録済みアカウントと連携すると、出品・購入履歴を引き継いでGoogleでログインできます。</p>
      <div className="form-field">
        <label htmlFor="google-password">登録済みアカウントのパスワード</label>
        <input id="google-password" name="google-password" type="password" autoComplete="current-password" required maxLength={128} disabled={disabled} />
      </div>
      <button className="google-link-submit" type="submit" disabled={disabled}>確認してGoogleアカウントを連携</button>
    </form>}
    {error && <p className="login-error" role="alert">{error}</p>}
    {(state === 'expired' || state === 'link') && <button type="button" className="login-text-button" disabled={disabled} onClick={retry}>Googleアカウントを選び直す</button>}
  </section>
}
