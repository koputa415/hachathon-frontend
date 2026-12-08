import { useEffect, useState } from 'react'
import { listMyItems } from '../api/items.js'
import { Button } from './Button.jsx'
import { ItemCard } from './ItemCard.jsx'
import { itemCardProps } from '../utils/itemPresentation.js'

export function OwnListings() {
  const [request, setRequest] = useState({ cursor: null })
  const [page, setPage] = useState({ items: [], nextCursor: null, request: null, error: '' })
  const loading = page.request !== request
  useEffect(() => {
    const controller = new AbortController()
    listMyItems(request.cursor, controller.signal).then(value => {
      if (!controller.signal.aborted) setPage(previous => ({
        items: request.cursor === null ? value.items : [...previous.items, ...value.items],
        nextCursor: value.nextCursor, request, error: '',
      }))
    }).catch(error => {
      if (!controller.signal.aborted) setPage(previous => ({ ...previous, request, error: error.message }))
    })
    return () => controller.abort()
  }, [request])
  return <section className="page-stack" aria-labelledby="own-listings-title">
    <h2 id="own-listings-title" className="mypage-card__title">自分の出品</h2>
    <p>商品詳細から販売中の出品を取り消せます。</p>
    {loading && <p role="status">自分の出品を読み込んでいます…</p>}
    {!loading && page.error && <div className="page-error page-stack" role="alert">
      <p>{page.error}</p><Button variant="secondary" onClick={() => setRequest({ ...request })}>再試行</Button>
    </div>}
    {!loading && !page.error && page.items.length === 0 && <p>まだ出品した商品はありません。</p>}
    <div className="item-grid">{page.items.map(item => <ItemCard key={item.id} {...itemCardProps(item)} href={`#/items/${item.id}`} />)}</div>
    {page.nextCursor !== null && !page.error && <div className="page-actions">
      <Button variant="secondary" disabled={loading} onClick={() => setRequest({ cursor: page.nextCursor })}>出品をもっと見る</Button>
    </div>}
  </section>
}
