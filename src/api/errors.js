/** サーバー本文を表示せず、既知のエラーだけを画面向けに変換する。 */
export const SESSION_EXPIRED_MESSAGE = 'ログインの有効期限が切れました。もう一度ログインしてください。'
export const AUTH_CONFIGURATION_MESSAGE = '認証サービスに接続できません。公開設定の確認が必要です。'

export class ApiError extends Error {
  constructor(status, message, issues = []) {
    super(message)
    this.name = 'ApiError'
    this.status = status
    this.issues = issues
  }
}

/** 通信と認証状態を変更せず、安全なメッセージ・入力エラー・既知コードを返す。 */
export async function readApiError(response, path, method = 'GET') {
  const authPath = /^\/auth\/(register|login|me)$/.test(path)
  if (/^\/auth\/google(?:\/(?:config|challenge))?$/.test(path)) {
    let code
    if (response.status === 409) {
      try {
        const data = await response.json()
        if (['google_link_required', 'google_identity_conflict'].includes(data?.detail?.code)) code = data.detail.code
      } catch { /* Googleのトークンやサーバー本文を画面へ渡さない。 */ }
    }
    const message = code === 'google_link_required' ? '登録済みアカウントのパスワードを確認して、Googleアカウントを連携してください。'
      : code === 'google_identity_conflict' ? 'このアカウントには別のGoogleアカウントが連携されています。通常のログインをお試しください。'
      : response.status === 401 ? 'Googleログインを確認できませんでした。パスワードを確認するか、Googleアカウントを選び直してください。'
      : response.status === 403 ? 'このURLではGoogleログインを利用できません。公開設定の確認が必要です。'
      : 'Googleログインを利用できません。時間をおいて再試行するか、メールアドレスでログインしてください。'
    const failure = new ApiError(response.status, message)
    if (code) failure.code = code
    return failure
  }

  if (response.status === 409 && (/^\/items\/relisting-draft\/[1-9]\d*$/.test(path) || path === '/items/description-draft')) {
    const failure = new ApiError(409, 'この道具は再出品済みです。購入履歴から再出品した商品を確認してください。')
    failure.code = 'purchase_already_relisted'
    return failure
  }
  if (/^\/items\/relisting-draft\/[1-9]\d*$/.test(path)) {
    const message = response.status === 401 ? SESSION_EXPIRED_MESSAGE
      : response.status === 404 ? '再出品できる購入記録が見つかりません。'
      : '再出品の準備ができませんでした。もう一度お試しください。'
    return new ApiError(response.status, message)
  }
  if (path === '/items/description-draft') {
    const message = response.status === 401 ? SESSION_EXPIRED_MESSAGE
      : response.status === 413 ? '写真は5MB以下のファイルを選んでください。'
      : [415, 422].includes(response.status) ? '写真・商品名・カテゴリを確認してください。'
      : '下書きを生成できませんでした。手入力して出品できます。'
    return new ApiError(response.status, message)
  }
  if (path.startsWith('/admin/')) {
    const message = response.status === 401 ? SESSION_EXPIRED_MESSAGE
      : response.status === 403 ? '管理者権限が必要です。ページを再読み込みしてください。'
      : '管理者向けの確認ができませんでした。時間をおいてお試しください。'
    return new ApiError(response.status, message)
  }
  if (path.startsWith('/likes')) {
    const message = response.status === 401 ? SESSION_EXPIRED_MESSAGE
      : response.status === 404 ? '商品が見つかりません。いいね情報を再取得してください。'
      : response.status === 422 ? 'いいねする商品を確認してください。'
      : method === 'GET' ? 'いいね情報を取得できませんでした。時間をおいてお試しください。'
      : 'いいねの結果を確認できませんでした。いいね情報を再取得してください。'
    return new ApiError(response.status, message)
  }
  if (path === '/users/me/hobbies') {
    const message = response.status === 401 ? SESSION_EXPIRED_MESSAGE
      : response.status === 422 ? '登録する趣味の選択肢を確認してください。再読み込みして選び直せます。'
      : method === 'GET' ? '登録した趣味を取得できませんでした。時間をおいて再試行してください。'
      : '趣味の保存結果を確認できませんでした。再試行するか、再読み込みして確認してください。'
    return new ApiError(response.status, message)
  }
  if (path.startsWith('/recommendations')) {
    return new ApiError(response.status, response.status === 401
      ? SESSION_EXPIRED_MESSAGE
      : '趣味の提案を取得できませんでした。時間をおいてお試しください。')
  }
  if (path.startsWith('/ml/')) {
    const message = response.status === 401 ? SESSION_EXPIRED_MESSAGE
      : response.status === 422 ? '商品名・カテゴリ・状態を確認してください。'
      : '予測価格を取得できませんでした。価格を入力して出品できます。'
    return new ApiError(response.status, message)
  }
  if (path.startsWith('/purchases')) {
    if (response.status === 409) {
      try {
        const data = await response.json()
        if (data?.detail?.code === 'item_unavailable') {
          return new ApiError(409, 'この商品は出品が取り消されたため購入できません。')
        }
      } catch { /* 既知コード以外の本文は表示しない。 */ }
    }
    const message = response.status === 401 ? SESSION_EXPIRED_MESSAGE
      : response.status === 403 ? '自分が出品した商品は購入できません。'
      : response.status === 409 ? 'この商品は売却済みです。購入履歴も確認してください。'
      : response.status === 404 ? (method === 'GET' ? '購入記録が見つかりません。' : '商品が見つかりません。')
      : response.status === 422 ? '購入する商品を確認してください。'
      : method === 'GET' ? '購入記録を取得できませんでした。時間をおいて、もう一度お試しください。'
      : '購入結果を確認できませんでした。購入履歴を確認してください。'
    return new ApiError(response.status, message)
  }
  if (/^\/items\/[1-9]\d*\/cancel$/.test(path)) {
    const message = response.status === 401 ? SESSION_EXPIRED_MESSAGE
      : response.status === 403 ? '出品を取り消せるのは出品者本人だけです。'
      : response.status === 404 ? '商品が見つかりません。'
      : response.status === 409 ? 'この商品は売却済みのため取り消せません。商品を再確認してください。'
      : '取り消し結果を確認できませんでした。商品を再確認してください。'
    return new ApiError(response.status, message)
  }
  if (path.startsWith('/items/mine')) {
    return new ApiError(response.status, response.status === 401 ? SESSION_EXPIRED_MESSAGE
      : '自分の出品を取得できませんでした。もう一度お試しください。')
  }
  if (path.startsWith('/items')) {
    if (method === 'GET') {
      const message = response.status === 404 ? '商品が見つかりません。'
        : response.status === 405 ? '商品データに接続できません。APIの公開設定を確認してください。'
        : '商品を取得できませんでした。時間をおいて、もう一度お試しください。'
      return new ApiError(response.status, message)
    }
    let issues = []
    let code = ''
    if ([404, 409].includes(response.status)) {
      try {
        const data = await response.json()
        if (['purchase_not_found', 'purchase_already_relisted'].includes(data?.detail?.code)) code = data.detail.code
      } catch { /* 再出品の拒否以外の本文は表示しない。 */ }
    }
    if (response.status === 422) {
      try {
        const data = await response.json()
        const allowed = ['title', 'description', 'category', 'category_id', 'tags', 'target_level', 'condition', 'price', 'image']
        issues = Array.isArray(data.detail) ? data.detail.flatMap((entry) => {
          const field = Array.isArray(entry.loc) ? entry.loc.find(part => allowed.includes(part)) : undefined
          return allowed.includes(field) && typeof entry.type === 'string' ? [{ field, type: entry.type }] : []
        }) : []
      } catch { /* 検証形式以外の本文は表示しない。 */ }
    }
    const message = code === 'purchase_already_relisted' ? 'この購入した道具はすでに再出品しています。同じ購入から再出品できるのは1回だけです。'
      : code === 'purchase_not_found' ? '再出品できる購入記録が見つかりません。購入履歴を確認してください。'
      : response.status === 401 ? SESSION_EXPIRED_MESSAGE
      : response.status === 413 ? '画像は5MB以下のファイルを選んでください。'
      : response.status === 415 ? 'JPEG・PNG・WebP形式の画像を選んでください。'
      : response.status === 422 ? '入力内容を確認してください。'
      : response.status === 503 ? '画像の保存先に接続できませんでした。時間をおいて、もう一度お試しください。'
      : [404, 405].includes(response.status) ? '出品サービスに接続できません。APIの公開設定を確認してください。'
      : 'サーバーで出品を完了できませんでした。時間をおいて、もう一度お試しください。'
    const failure = new ApiError(response.status, message, issues)
    if (code) failure.code = code
    return failure
  }
  const message = authPath && [404, 405].includes(response.status) ? AUTH_CONFIGURATION_MESSAGE
    : response.status === 401 ? 'メールアドレスまたはパスワードが正しくありません。'
    : response.status === 409 ? 'このメールアドレスは登録済みです。ログインしてください。'
    : response.status === 422 ? '入力内容を確認してください。'
    : '処理を完了できませんでした。時間をおいて、もう一度お試しください。'
  // サーバー本文や入力パスワードをエラー表示・ログへ流さない。
  return new ApiError(response.status, message)
}
