import cron from 'node-cron'
import { logger } from './logger'
import { scrapeFundingRates } from './scrapers/coinglass/funding-rate'
import { scrapeOpenInterest } from './scrapers/coinglass/open-interest'
import { scrapeLongShortRatio } from './scrapers/coinglass/long-short-ratio'
import { scrapeLiquidationHeatmap } from './scrapers/coinglass/liquidation-heatmap'
import { scrapePriceCandles } from './scrapers/binance'
import { scrapeDominance } from './scrapers/coingecko'
import { calculateAllScores } from './signals/score-calculator'

function safe(name: string, fn: () => Promise<void>): () => void {
  return () => {
    fn().catch((err) => logger.error(`Job "${name}" threw unexpectedly`, err))
  }
}

export function startScheduler(): void {
  // Funding rate, OI e L/S ratio — a cada hora
  cron.schedule('0 * * * *', safe('funding-rate', scrapeFundingRates))
  cron.schedule('0 * * * *', safe('open-interest', scrapeOpenInterest))
  cron.schedule('0 * * * *', safe('long-short-ratio', scrapeLongShortRatio))

  // Liquidation heatmap e dominância — a cada 4 horas
  cron.schedule('0 */4 * * *', safe('liquidation-heatmap', scrapeLiquidationHeatmap))
  cron.schedule('0 */4 * * *', safe('dominance', scrapeDominance))

  // Price candles Binance — diário 00:05 UTC
  cron.schedule('5 0 * * *', safe('price-candles', scrapePriceCandles))

  // Score calculator — 15min após cada coleta horária
  cron.schedule('15 * * * *', safe('score-calculator', calculateAllScores))

  logger.info('Scheduler started — 7 jobs registered')
}
