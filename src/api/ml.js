import { authenticatedRequest } from './session.js'
import { readPricePrediction } from './pricePrediction.js'

export async function predictPrice(fields, signal) {
  const result = await authenticatedRequest('/ml/price-prediction', { method: 'POST', body: fields, signal })
  return readPricePrediction(result)
}
