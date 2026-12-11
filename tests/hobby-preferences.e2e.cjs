const assert = require('node:assert/strict')
const fs = require('node:fs/promises')
const path = require('node:path')
const { randomBytes } = require('node:crypto')
const { chromium } = require('playwright')
const { itemFields } = require('./itemFixtures.cjs')
const base = process.env.HOBBY_E2E_BASE_URL || 'http://localhost:5182'
if (!['localhost', '127.0.0.1'].includes(new URL(base).hostname) || process.env.HOBBY_E2E_ALLOW_WRITES !== '1') {
  throw new Error('Use a local API backed by a disposable DB and HOBBY_E2E_ALLOW_WRITES=1')
}
const output = process.env.HOBBY_E2E_OUTPUT_DIR || path.resolve('test-results/hobbies')

async function run() {
  await fs.mkdir(output, { recursive: true })
  const browser = await chromium.launch({ headless: true })
  const context = await browser.newContext({ viewport: { width: 1280, height: 1000 } })
  const page = await context.newPage()
  page.setDefaultTimeout(12000)
  const suffix = randomBytes(6).toString('hex'), password = randomBytes(24).toString('base64url')
  const errors = [], checks = []
  page.on('pageerror', error => errors.push(error.message))
  const preferences = page.getByRole('region', { name: '好きな趣味を登録する', exact: true })
  const discovery = page.locator('.discovery-feature')
  async function user(name) {
    const email = `${name}-${suffix}@example.com`
    const response = await context.request.post(`${base}/api/auth/register`, { data: { email, display_name: name, password } })
    assert.equal(response.status(), 201)
    return { ...await response.json(), email }
  }
  async function login(who) {
    await page.goto(`${base}/#/login`)
    await page.getByLabel('メールアドレス', { exact: true }).fill(who.email)
    await page.getByLabel('パスワード', { exact: true }).fill(password)
    await page.getByRole('button', { name: 'ログインして続ける', exact: true }).click()
    await page.getByText(`${who.user.display_name}さん`, { exact: true }).waitFor()
  }
  const auth = who => ({ Authorization: `Bearer ${who.access_token}` })
  async function item(who, category) {
    const response = await context.request.post(`${base}/api/items`, { headers: auth(who), data: await itemFields(context.request, base, {
      title: `${category}の趣味登録テスト-${suffix}`, description: 'ローカルDBだけに作成する検証用商品です。', category,
      condition: '目立った傷や汚れなし', price: 2500,
    }) })
    assert.equal(response.status(), 201)
    return response.json()
  }
  async function save() {
    await preferences.getByRole('button', { name: '趣味を保存', exact: true }).click()
    await preferences.getByRole('status').filter({ hasText: /趣味を保存しました|趣味を解除しました/ }).waitFor()
  }
  async function openPreferences() { await page.goto(`${base}/#/mypage`); await preferences.getByRole('checkbox', { name: '楽器', exact: true }).waitFor(); await preferences.getByRole('checkbox', { name: '楽器', exact: true }).isEnabled() }
  try {
    const first = await user('hobby-first'), second = await user('hobby-second'), seller = await user('hobby-seller')
    const sports = await item(seller, 'スポーツ')
    const craft = await item(seller, 'クラフト')
    await login(first)
    await discovery.getByText('登録した趣味・購入・出品した趣味がまだありません。', { exact: false }).waitFor()
    await discovery.getByRole('link', { name: '趣味を登録・変更する', exact: true }).click()
    await preferences.getByRole('checkbox', { name: 'アウトドア', exact: true }).waitFor()
    assert.equal(await preferences.getByRole('checkbox').count(), 4)
    assert.equal(await preferences.getByRole('checkbox', { name: 'カメラ', exact: true }).count(), 0)
    assert.equal(await preferences.getByRole('checkbox', { name: 'その他', exact: true }).count(), 0)
    assert.equal(await preferences.getByRole('button', { name: '趣味を保存', exact: true }).isEnabled(), false)
    await preferences.getByRole('checkbox', { name: 'アウトドア', exact: true }).check()
    await preferences.getByRole('checkbox', { name: '楽器', exact: true }).check()
    await page.route('**/api/users/me/hobbies', route => route.request().method() === 'PUT'
      ? route.fulfill({ status: 503, contentType: 'application/json', body: '{"detail":"private-database-error"}' }) : route.continue())
    await preferences.getByRole('button', { name: '趣味を保存', exact: true }).click()
    await preferences.getByRole('alert').filter({ hasText: '趣味の保存結果を確認できませんでした' }).waitFor()
    assert.equal(await preferences.getByRole('checkbox', { name: 'アウトドア', exact: true }).isEnabled(), true)
    assert.equal(await preferences.getByRole('checkbox', { name: 'アウトドア', exact: true }).isChecked(), true)
    assert.equal((await preferences.innerText()).includes('private-database-error'), false)
    await page.unroute('**/api/users/me/hobbies')
    await save()
    await page.reload()
    await preferences.getByRole('checkbox', { name: 'アウトドア', exact: true }).waitFor()
    await preferences.getByText('いま好きな趣味を選んでください', { exact: false }).waitFor()
    const saved = await context.request.get(`${base}/api/users/me/hobbies`, { headers: auth(first) })
    assert.deepEqual((await saved.json()).hobbies.map(row => row.name), ['楽器', 'アウトドア'])
    checks.push('APIの4趣味から複数選択し、保存失敗でも入力を保持。再試行・再読込で実DBへの保存を確認')
    await preferences.getByRole('link', { name: '趣味の提案を見る', exact: true }).click()
    await discovery.getByRole('heading', { name: 'まだ知らない趣味：スポーツ', exact: true }).waitFor()
    await discovery.getByText('登録した趣味と商品の特徴をもとにした提案です。', { exact: true }).waitFor()
    await discovery.getByRole('button', { name: 'この道具を見てみる', exact: true }).click()
    await page.waitForURL(`${base}/#/items/${sports.id}`)
    await page.getByRole('heading', { name: sports.title, exact: true }).waitFor()
    checks.push('購入・出品なしでも登録趣味から実MLの関連度で提案し、実商品の詳細へ移動')
    await openPreferences()
    await preferences.getByRole('checkbox', { name: 'スポーツ', exact: true }).check()
    await save()
    await preferences.getByRole('link', { name: '趣味の提案を見る', exact: true }).click()
    await discovery.getByRole('heading', { name: 'まだ知らない趣味：クラフト', exact: true }).waitFor()
    await discovery.getByText(craft.title, { exact: true }).waitFor()
    checks.push('趣味の登録を変えるとホームの提案も変わり、登録済みの趣味を提案先から除外')
    await openPreferences()
    await preferences.getByRole('checkbox', { name: 'クラフト', exact: true }).check()
    await save()
    await page.goto(`${base}/#/`)
    await discovery.getByText('今は新しく提案できる道具がありません。', { exact: false }).waitFor()
    await openPreferences()
    for (const name of ['楽器', 'アウトドア', 'スポーツ', 'クラフト']) await preferences.getByRole('checkbox', { name, exact: true }).uncheck()
    await save()
    await page.goto(`${base}/#/`)
    await discovery.getByText('登録した趣味・購入・出品した趣味がまだありません。', { exact: false }).waitFor()
    await item(first, 'アウトドア')
    await page.reload()
    await discovery.getByText('購入・出品した趣味と商品の特徴をもとにした提案です。', { exact: true }).waitFor()
    checks.push('全趣味選択・全解除を保存でき、解除後も実際の出品履歴に基づく既存提案を維持')
    await openPreferences()
    await preferences.getByRole('checkbox', { name: 'クラフト', exact: true }).check()
    await save()
    await page.setViewportSize({ width: 375, height: 812 })
    assert.equal(await page.evaluate(() => document.documentElement.scrollWidth > innerWidth), false)
    await page.screenshot({ path: path.join(output, 'hobby-registration-mobile.png'), fullPage: true })
    await page.setViewportSize({ width: 1280, height: 1000 })
    await page.screenshot({ path: path.join(output, 'hobby-registration-desktop.png'), fullPage: true })
    await page.getByRole('button', { name: 'ログアウト', exact: true }).click()
    await login(second)
    await page.route('**/api/users/me/hobbies', route => route.fulfill({ status: 503, contentType: 'application/json', body: '{}' }))
    await openPreferences()
    await preferences.getByRole('alert').filter({ hasText: '登録した趣味を取得できませんでした' }).waitFor()
    assert.equal(await preferences.getByRole('checkbox', { name: 'クラフト', exact: true }).isEnabled(), false)
    await page.unroute('**/api/users/me/hobbies')
    await preferences.getByRole('button', { name: '趣味を再取得', exact: true }).click()
    await preferences.getByText('趣味はまだ登録されていません。', { exact: true }).waitFor()
    assert.equal((await (await context.request.get(`${base}/api/users/me/hobbies`, { headers: auth(second) })).json()).hobbies.length, 0)
    assert.deepEqual((await (await context.request.get(`${base}/api/users/me/hobbies`, { headers: auth(first) })).json()).hobbies.map(row => row.name), ['クラフト'])
    checks.push('375pxと1280pxの画面を確認。読込失敗から復帰し、別アカウントへの登録趣味の漏洩なし')
    assert.deepEqual(errors, [])
    const result = { passed: checks.length, checks, backend: 'real local API, PostgreSQL and ML relation artifacts', browser_errors: errors }
    await fs.writeFile(path.join(output, 'verification.json'), JSON.stringify(result, null, 2))
    console.log(JSON.stringify(result, null, 2))
  } catch (error) {
    await page.screenshot({ path: path.join(output, 'failure.png'), fullPage: true }).catch(() => {})
    throw error
  } finally { await browser.close() }
}
run().catch(error => { console.error(error); process.exitCode = 1 })
