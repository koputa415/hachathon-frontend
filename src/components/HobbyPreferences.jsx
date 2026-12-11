import { useEffect, useRef, useState } from 'react'
import { Button } from './Button.jsx'
import { getUserHobbies, saveUserHobbies } from '../api/userHobbies.js'
import './HobbyPreferences.css'

export function HobbyPreferences({ catalog }) {
  const [attempt, setAttempt] = useState(0)
  const [state, setState] = useState({ attempt: -1, selected: [], saved: [], loadError: '', saveError: '', notice: '' })
  const [saving, setSaving] = useState(false)
  const pending = useRef(false)
  const saveRequest = useRef(null)
  const active = useRef(false)
  const loading = state.attempt !== attempt
  const options = catalog.clusters.filter(cluster => cluster.recommendation_enabled)
  const busy = loading || catalog.loading || saving
  const dirty = state.selected.length !== state.saved.length || state.selected.some(id => !state.saved.includes(id))

  useEffect(() => {
    active.current = true
    const controller = new AbortController()
    getUserHobbies(controller.signal).then(hobbies => {
      if (!controller.signal.aborted) {
        const ids = hobbies.map(hobby => hobby.id)
        setState({ attempt, selected: ids, saved: ids, loadError: '', saveError: '', notice: '' })
      }
    }).catch(error => {
      if (!controller.signal.aborted) setState(previous => ({ ...previous, attempt, loadError: error.message }))
    })
    return () => { active.current = false; controller.abort(); saveRequest.current?.abort() }
  }, [attempt])

  async function submit(event) {
    event.preventDefault()
    if (pending.current || busy || state.loadError || catalog.error || !dirty) return
    pending.current = true
    setSaving(true)
    setState(previous => ({ ...previous, saveError: '', notice: '' }))
    const controller = new AbortController()
    saveRequest.current = controller
    try {
      const ids = state.selected.filter(id => options.some(option => option.id === id))
      const hobbies = await saveUserHobbies(ids, controller.signal)
      if (controller.signal.aborted || !active.current) return
      const saved = hobbies.map(hobby => hobby.id)
      setState(previous => ({ ...previous, selected: saved, saved,
        notice: saved.length ? '趣味を保存しました。ホームで新しい趣味の提案を確認できます。' : '登録した趣味を解除しました。購入・出品の履歴がある場合は、その内容から提案します。' }))
    } catch (error) {
      if (!controller.signal.aborted && active.current) setState(previous => ({ ...previous, saveError: error.message }))
    } finally {
      pending.current = false
      if (active.current) setSaving(false)
    }
  }

  return <section className="hobby-preferences page-panel page-stack" aria-labelledby="hobby-preferences-title">
    <h2 id="hobby-preferences-title">好きな趣味を登録する</h2>
    <p className="page-muted">いま好きな趣味を選んでください（複数選択可）。購入・出品をする前から、近い新しい趣味を提案します。</p>
    {busy && <p role="status">{saving ? '趣味を保存しています…' : '趣味を読み込んでいます…'}</p>}
    {!loading && (state.loadError || catalog.error) && <div className="page-error page-stack" role="alert">
      <p>{state.loadError || catalog.error}</p>
      <Button variant="secondary" onClick={() => { if (state.loadError) setAttempt(value => value + 1); if (catalog.error) catalog.retry() }}>趣味を再取得</Button>
    </div>}
    <form className="page-stack" onSubmit={submit} aria-busy={busy}>
      <fieldset className="hobby-preferences__fields" disabled={busy || Boolean(state.loadError || catalog.error)}>
        <legend>好きな趣味</legend>
        <div className="hobby-preferences__choices">
          {options.map(option => <label className="hobby-preferences__choice" key={option.id}>
            <input type="checkbox" name="hobbies" value={option.id} checked={state.selected.includes(option.id)} onChange={event => {
              const checked = event.target.checked
              setState(previous => ({ ...previous, selected: checked ? [...previous.selected, option.id] : previous.selected.filter(id => id !== option.id), notice: '', saveError: '' }))
            }} />
            <span>{option.name}</span>
          </label>)}
        </div>
      </fieldset>
      {!busy && !state.loadError && !catalog.error && options.length === 0 && <p>現在登録できる趣味がありません。</p>}
      <div className="page-actions">
        <Button type="submit" disabled={busy || Boolean(state.loadError || catalog.error) || !dirty}>趣味を保存</Button>
        <a className="page-link" href="#/">趣味の提案を見る</a>
      </div>
      {!loading && !state.loadError && state.saved.length === 0 && !state.notice && <p className="page-muted">趣味はまだ登録されていません。</p>}
      {state.saveError && <p className="page-error" role="alert">{state.saveError}</p>}
      {state.notice && <p role="status">{state.notice}</p>}
    </form>
  </section>
}
