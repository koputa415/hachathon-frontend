import assert from 'node:assert/strict'
import test from 'node:test'
import { ApiError, AUTH_CONFIGURATION_MESSAGE, SESSION_EXPIRED_MESSAGE, readApiError } from '../src/api/errors.js'

function response(status, body = { detail: 'private-server-text' }) {
  return new Response(JSON.stringify(body), { status, headers: { 'Content-Type': 'application/json' } })
}

test('wrong login credentials and an expired protected session have different guidance', async () => {
  const credentials = await readApiError(response(401), '/auth/login', 'POST')
  assert.ok(credentials instanceof ApiError)
  assert.equal(credentials.name, 'ApiError')
  assert.equal(credentials.status, 401)
  assert.equal(credentials.message, 'メールアドレスまたはパスワードが正しくありません。')
  for (const path of ['/purchases', '/likes/1', '/admin/access', '/ml/price', '/recommendations', '/items/with-image', '/items/description-draft', '/items/relisting-draft/1']) {
    const error = await readApiError(response(401), path, 'POST')
    assert.equal(error.message, SESSION_EXPIRED_MESSAGE, path)
  }
})

test('missing deployed auth routes describe a connection configuration problem', async () => {
  for (const path of ['/auth/login', '/auth/register', '/auth/me']) {
    for (const status of [404, 405]) {
      const error = await readApiError(response(status), path)
      assert.equal(error.message, AUTH_CONFIGURATION_MESSAGE)
      assert.equal(error.status, status)
    }
  }
})

test('registration, purchase, and relisting conflicts keep their distinct meanings', async () => {
  const registration = await readApiError(response(409), '/auth/register', 'POST')
  assert.match(registration.message, /登録済み/)
  const purchase = await readApiError(response(409), '/purchases', 'POST')
  assert.match(purchase.message, /売却済み/)
  assert.equal(purchase.code, undefined)
  for (const path of ['/items/relisting-draft/1', '/items/description-draft']) {
    const draft = await readApiError(response(409), path, 'POST')
    assert.equal(draft.code, 'purchase_already_relisted')
    assert.match(draft.message, /再出品済み/)
  }
  const listing = await readApiError(response(409, { detail: { code: 'purchase_already_relisted', message: 'private-server-text' } }), '/items/with-image', 'POST')
  assert.equal(listing.code, 'purchase_already_relisted')
  assert.match(listing.message, /1回だけ/)
})

test('only known relisting codes are exposed and unknown server details stay private', async () => {
  const known = await readApiError(response(404, { detail: { code: 'purchase_not_found', message: 'private-server-text' } }), '/items', 'POST')
  assert.equal(known.code, 'purchase_not_found')
  assert.match(known.message, /購入記録/)
  const unknown = await readApiError(response(409, { detail: { code: 'internal-database-code', message: 'private-server-text' } }), '/items/with-image', 'POST')
  assert.equal(unknown.code, undefined)
  assert.doesNotMatch(unknown.message, /private-server-text|internal-database-code/)
  assert.deepEqual(unknown.issues, [])
})

test('validation keeps field identifiers and safe types, excluding raw values and internal fields', async () => {
  const error = await readApiError(response(422, { detail: [
    { loc: ['body', 'item', 'title'], type: 'string_too_long', msg: 'private-server-text', input: 'private-input' },
    { loc: ['body', 'image'], type: 'image_invalid', ctx: { debug: 'private-input' } },
    { loc: ['body', 'password'], type: 'private-input' },
    { loc: ['body', 'seller_id'], type: 'int_type' },
    { loc: ['body', 'category'], type: 123 },
  ] }), '/items/with-image', 'POST')
  assert.deepEqual(error.issues, [{ field: 'title', type: 'string_too_long' }, { field: 'image', type: 'image_invalid' }])
  assert.doesNotMatch(JSON.stringify(error), /private-server-text|private-input|password|seller_id/)
  assert.equal(error.message, '入力内容を確認してください。')
})

test('invalid error bodies still produce a safe recoverable failure', async () => {
  for (const status of [404, 409, 422]) {
    for (const body of ['<html>private-server-text</html>', '{invalid', 'null', '{}']) {
      const error = await readApiError(new Response(body, { status }), '/items/with-image', 'POST')
      assert.ok(error instanceof ApiError)
      assert.equal(error.status, status)
      assert.deepEqual(error.issues, [])
      assert.doesNotMatch(error.message, /private-server-text/)
    }
  }
})

test('read failures and mutation failures retain their operation-specific guidance', async () => {
  const absent = await readApiError(response(404), '/purchases/42', 'GET')
  assert.equal(absent.message, '購入記録が見つかりません。')
  const missingItem = await readApiError(response(404), '/purchases', 'POST')
  assert.equal(missingItem.message, '商品が見つかりません。')
  for (const [path, method, hint] of [
    ['/items/42', 'GET', /商品を取得/],
    ['/purchases', 'GET', /購入記録を取得/],
    ['/purchases', 'POST', /購入結果/],
    ['/likes', 'GET', /いいね情報を取得/],
    ['/likes/1', 'POST', /いいねの結果/],
    ['/items/description-draft', 'POST', /手入力/],
    ['/items/with-image', 'POST', /画像の保存先/],
  ]) {
    const error = await readApiError(response(503), path, method)
    assert.match(error.message, hint)
    assert.doesNotMatch(error.message, /private-server-text/)
  }
})


test('listing cancellation failures stay distinct and never reveal server details', async () => {
  const forbidden = await readApiError(response(403), '/items/12/cancel', 'POST')
  assert.match(forbidden.message, /出品者本人/)
  const sold = await readApiError(response(409), '/items/12/cancel', 'POST')
  assert.match(sold.message, /売却済み/)
  const unknown = await readApiError(response(503, { detail: 'private SQL password' }), '/items/12/cancel', 'POST')
  assert.match(unknown.message, /取り消し結果を確認できません/)
  assert.ok(!unknown.message.includes('private'))
  const cancelled = await readApiError(response(409, { detail: { code: 'item_unavailable' } }), '/purchases', 'POST')
  assert.match(cancelled.message, /出品が取り消された/)
  assert.equal((await readApiError(response(401), '/items/mine?limit=24')).message, SESSION_EXPIRED_MESSAGE)
})


test('Google linking codes are distinct and upstream credentials remain private', async () => {
  const link = await readApiError(response(409, { detail: { code: 'google_link_required', credential: 'private-token' } }), '/auth/google', 'POST')
  assert.equal(link.code, 'google_link_required')
  assert.match(link.message, /パスワード/)
  const conflict = await readApiError(response(409, { detail: { code: 'google_identity_conflict' } }), '/auth/google', 'POST')
  assert.equal(conflict.code, 'google_identity_conflict')
  for (const status of [401, 403, 409, 422, 503]) {
    const error = await readApiError(response(status, { detail: { code: 'private-code', credential: 'private-token' } }), '/auth/google', 'POST')
    assert.doesNotMatch(JSON.stringify(error), /private/)
    assert.notEqual(error.message, SESSION_EXPIRED_MESSAGE)
  }
})


test('hobby preference errors protect sessions and never echo server details', async () => {
  for (const method of ['GET', 'PUT']) {
    const expired = await readApiError(response(401), '/users/me/hobbies', method)
    assert.equal(expired.message, SESSION_EXPIRED_MESSAGE)
    for (const status of [422, 503]) {
      const failure = await readApiError(response(status, { detail: 'private-user-data' }), '/users/me/hobbies', method)
      assert.doesNotMatch(failure.message, /private-user-data/)
      assert.match(failure.message, /趣味/)
    }
  }
})
