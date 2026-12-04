const assert = require('node:assert/strict')

async function itemFields(request, base, fields) {
  if (fields.category_id !== undefined || !fields.category) return fields
  const response = await request.get(`${base}/api/hobby-categories?cluster=${encodeURIComponent(fields.category)}`)
  assert.equal(response.status(), 200)
  const rows = await response.json()
  assert.ok(rows.length, `No fixed category for ${fields.category}`)
  return { ...fields, category_id: rows[0].id }
}

async function chooseListingCategory(page, cluster) {
  await page.getByLabel('趣味クラスタ', { exact: true }).selectOption(cluster)
  const select = page.getByLabel('カテゴリ', { exact: true })
  const first = select.locator('option:not([disabled])').first()
  await first.waitFor({ state: 'attached' })
  await select.selectOption(await first.getAttribute('value'))
}

module.exports = { itemFields, chooseListingCategory }
