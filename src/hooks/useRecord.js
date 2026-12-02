import { useEffect, useState } from 'react'

/** 単一レコードの取得。識別子・再試行が変わったら古い応答を破棄する。
 * loadRecord はモジュール定義の関数を渡し、レンダーごとに作り直さない。
 */
export function useRecord(id, loadRecord) {
  const [attempt, setAttempt] = useState(0)
  const [result, setResult] = useState({ id: null, attempt: -1, value: null, error: '', notFound: false })
  const loading = result.id !== id || result.attempt !== attempt

  useEffect(() => {
    const controller = new AbortController()
    loadRecord(id, controller.signal).then(value => {
      if (!controller.signal.aborted) setResult({ id, attempt, value, error: '', notFound: false })
    }).catch(error => {
      if (!controller.signal.aborted) setResult({ id, attempt, value: null, error: error.message, notFound: error.status === 404 })
    })
    return () => controller.abort()
  }, [id, loadRecord, attempt])

  return {
    value: loading ? null : result.value,
    loading,
    error: loading ? '' : result.error,
    notFound: !loading && result.notFound,
    retry: () => setAttempt(value => value + 1),
  }
}
