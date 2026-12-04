import { useEffect, useState } from 'react'
import { getHobbyClusters } from '../api/hobbyClusters.js'
import { getHobbyCategories, getItemOptions } from '../api/itemCatalog.js'

const empty = { clusters: [], categories: [], targetLevels: [], tagMaxCount: 0, tagMaxLength: 0 }

export function useItemCatalog() {
  const [attempt, setAttempt] = useState(0)
  const [result, setResult] = useState({ attempt: -1, value: empty, error: '' })
  const loading = result.attempt !== attempt
  useEffect(() => {
    const controller = new AbortController()
    Promise.all([getHobbyClusters(controller.signal), getHobbyCategories(controller.signal), getItemOptions(controller.signal)])
      .then(([clusters, categories, options]) => {
        if (categories.some(row => !clusters.some(cluster => cluster.id === row.cluster_id && cluster.name === row.cluster_name))) {
          throw new Error('趣味クラスタとカテゴリの対応を確認できませんでした。もう一度お試しください。')
        }
        if (!controller.signal.aborted) setResult({ attempt, value: {
          clusters: clusters.filter(cluster => categories.some(row => row.cluster_id === cluster.id)), categories, ...options,
        }, error: '' })
      }).catch(error => {
        if (!controller.signal.aborted) setResult({ attempt, value: empty, error: error.message })
      })
    return () => controller.abort()
  }, [attempt])
  return { ...(loading ? empty : result.value), loading, error: loading ? '' : result.error,
    retry: () => setAttempt(value => value + 1) }
}
