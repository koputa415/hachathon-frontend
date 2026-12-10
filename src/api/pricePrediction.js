import { ApiError } from './errors.js'

export function readPricePrediction(result) {
  const fail = () => { throw new ApiError(0, '予測価格の応答を確認できませんでした。') }
  if (!result || !Number.isSafeInteger(result.predicted_price) || result.predicted_price < 1
    || result.currency !== 'JPY' || result.label !== '表示価格の予測') fail()
  if (result.estimation_basis === 'overseas_used_listing_fx') {
    if (!Number.isFinite(result.predicted_price_usd) || result.predicted_price_usd < 0
      || !Number.isFinite(result.usd_jpy_rate) || result.usd_jpy_rate <= 0
      || typeof result.rate_as_of !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(result.rate_as_of)
      || !Number.isSafeInteger(result.training_rows) || result.training_rows < 1
      || !['recognized_terms', 'limited'].includes(result.input_support)) fail()
    const converted = Math.max(1, Math.round(result.predicted_price_usd * result.usd_jpy_rate / 10) * 10)
    if (Math.abs(converted - result.predicted_price) > 10) fail()
  } else if (result.estimation_basis !== undefined
    || !Number.isSafeInteger(result.calibration_seed_count) || result.calibration_seed_count < 2) fail()
  // Accept the earlier contract while the frontend and backend are deployed in sequence.
  return result
}
