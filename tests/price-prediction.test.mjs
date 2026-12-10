import assert from 'node:assert/strict'
import test from 'node:test'
import { readPricePrediction } from '../src/api/pricePrediction.js'

const estimate = {
  predicted_price: 15000, currency: 'JPY', label: '表示価格の予測',
  predicted_price_usd: 100, usd_jpy_rate: 150, rate_as_of: '2026-12-09',
  training_rows: 5000, estimation_basis: 'overseas_used_listing_fx', input_support: 'recognized_terms',
}

test('accepts a dated USD conversion above the former demo price ceiling', () => {
  assert.deepEqual(readPricePrediction(estimate), estimate)
  assert.equal(readPricePrediction({ ...estimate, input_support: 'limited' }).input_support, 'limited')
})

test('rejects missing or inconsistent exchange metadata', () => {
  for (const change of [{ usd_jpy_rate: 0 }, { usd_jpy_rate: NaN }, { predicted_price_usd: -1 },
    { rate_as_of: '' }, { training_rows: 0 }, { estimation_basis: 'unknown' },
    { input_support: 'unknown' }, { predicted_price: 3000 }]) {
    assert.throws(() => readPricePrediction({ ...estimate, ...change }))
  }
})

test('supports the earlier response during a frontend-first rollout', () => {
  const earlier = { predicted_price: 2800, currency: 'JPY', label: '表示価格の予測', calibration_seed_count: 10 }
  assert.deepEqual(readPricePrediction(earlier), earlier)
  assert.throws(() => readPricePrediction({ ...earlier, calibration_seed_count: 0 }))
})
