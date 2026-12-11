const assert = require('node:assert/strict')
const fs = require('node:fs/promises')
const { sign, randomBytes } = require('node:crypto')
const { chromium } = require('playwright')
const base = process.env.GOOGLE_E2E_BASE_URL || 'http://localhost:5182'
if (!['localhost', '127.0.0.1'].includes(new URL(base).hostname) || process.env.GOOGLE_E2E_ALLOW_WRITES !== '1'
  || !process.env.GOOGLE_E2E_PRIVATE_KEY) throw new Error('Use an isolated local API, explicit write permission, and a test-only RSA private key')

async function run() {
  const privateKey = await fs.readFile(process.env.GOOGLE_E2E_PRIVATE_KEY)
  const browser = await chromium.launch({ headless: true })
  const context = await browser.newContext({ viewport: { width: 375, height: 812 } })
  const page = await context.newPage()
  const suffix = randomBytes(6).toString('hex')
  let email = `google-${suffix}@example.com`
  let sub = `google-${suffix}`
  let badSignature = false
  const errors = []
  page.on('pageerror', error => errors.push(error.message))
  await page.exposeFunction('__testGoogleToken', nonce => {
    const now = Math.floor(Date.now() / 1000)
    const encode = value => Buffer.from(JSON.stringify(value)).toString('base64url')
    const body = `${encode({ alg: 'RS256', kid: 'local-test' })}.${encode({ sub, email, email_verified: true,
      name: 'Google確認ユーザー', iss: 'https://accounts.google.com', aud: '123456-test.apps.googleusercontent.com', iat: now, exp: now + 300, nonce })}`
    const signature = badSignature ? Buffer.alloc(256) : sign('RSA-SHA256', Buffer.from(body), privateKey)
    return `${body}.${signature.toString('base64url')}`
  })
  await page.route('https://accounts.google.com/gsi/client', route => route.fulfill({ contentType: 'text/javascript', body: `
    let options;
    window.google = { accounts: { id: {
      initialize(value) { options = value }, cancel() {},
      renderButton(container) {
        const button = document.createElement('button'); button.textContent = 'Googleで続ける';
        button.onclick = async () => options.callback({ credential: await window.__testGoogleToken(options.nonce) });
        container.append(button);
      }
    } } };
  ` }))
  const button = () => page.getByRole('button', { name: 'Googleで続ける', exact: true })
  const accountId = () => page.evaluate(async () => {
    const session = JSON.parse(sessionStorage.getItem('hackathon.auth.session'))
    return (await (await fetch('/api/auth/me', { headers: { Authorization: `Bearer ${session.token}` } })).json()).id
  })
  async function signOut() { await page.getByRole('button', { name: 'ログアウト', exact: true }).click(); await page.goto(`${base}/#/login`) }
  try {
    await page.goto(`${base}/#/login`)
    await button().waitFor()
    assert.match(await page.title(), /趣味さがし/)
    assert.equal(await page.evaluate(() => document.documentElement.scrollWidth > innerWidth), false)
    await page.screenshot({ path: 'test-results/google-login-mobile.png', fullPage: true })
    badSignature = true
    await button().click()
    await page.getByRole('alert').filter({ hasText: 'Googleログインを確認できませんでした' }).waitFor()
    assert.equal(await page.evaluate(() => sessionStorage.getItem('hackathon.auth.session')), null)
    badSignature = false
    await page.getByRole('button', { name: 'Googleアカウントを選び直す' }).click()
    await button().click()
    await page.getByText('Google確認ユーザーさん', { exact: true }).waitFor()
    const firstId = await accountId()
    await page.reload()
    await page.getByText('Google確認ユーザーさん', { exact: true }).waitFor()
    assert.equal(await accountId(), firstId)
    assert.equal(await page.evaluate(() => {
      const value = JSON.parse(sessionStorage.getItem('hackathon.auth.session'))
      return Object.keys(value).sort().join(',') === 'expiresAt,token' && localStorage.length === 0
    }), true)
    await signOut()
    await button().click()
    await page.getByText('Google確認ユーザーさん', { exact: true }).waitFor()
    assert.equal(await accountId(), firstId)
    await signOut()
    email = `existing-${suffix}@example.com`; sub = `link-${suffix}`
    const password = randomBytes(24).toString('base64url')
    const registration = await context.request.post(`${base}/api/auth/register`, { data: { email, display_name: '引き継ぐ表示名', password } })
    assert.equal(registration.status(), 201)
    const existingId = (await registration.json()).user.id
    await button().click()
    await page.getByLabel('登録済みアカウントのパスワード', { exact: true }).fill('wrong-password')
    await page.getByRole('button', { name: '確認してGoogleアカウントを連携' }).click()
    await page.getByRole('alert').filter({ hasText: 'Googleログインを確認できませんでした' }).waitFor()
    assert.equal(await page.getByLabel('登録済みアカウントのパスワード', { exact: true }).inputValue(), '')
    await page.getByLabel('登録済みアカウントのパスワード', { exact: true }).fill(password)
    await page.getByRole('button', { name: '確認してGoogleアカウントを連携' }).click()
    await page.getByText('引き継ぐ表示名さん', { exact: true }).waitFor()
    assert.equal(await accountId(), existingId)
    await signOut()
    await button().click()
    await page.getByText('引き継ぐ表示名さん', { exact: true }).waitFor()
    assert.equal(await accountId(), existingId)
    assert.deepEqual(errors, [])
    console.log('Google auth E2E passed: forged signature, new registration, JWT restore, returning login, password linking, stable identity, mobile layout, private storage')
  } finally { await browser.close() }
}
run().catch(error => { console.error(error); process.exitCode = 1 })
