import * as dotenv from 'dotenv'
dotenv.config()

import { logger } from './logger'
import { startScheduler } from './scheduler'
import { scrapeFundingRates } from './scrapers/coinglass/funding-rate'
import { scrapeOpenInterest } from './scrapers/coinglass/open-interest'
import { scrapeLongShortRatio } from './scrapers/coinglass/long-short-ratio'
import { scrapeLiquidationHeatmap } from './scrapers/coinglass/liquidation-heatmap'
import { scrapePriceCandles } from './scrapers/binance'
import { scrapeDominance } from './scrapers/coingecko'
import { calculateAllScores } from './signals/score-calculator'

async function runInitialCollection(): Promise<void> {
  logger.info('Running initial data collection...')

  // Run in order to respect Coinglass rate-limit guidance (random delays are inside each scraper)
  await scrapeFundingRates()
  await scrapeOpenInterest()
  await scrapeLongShortRatio()
  await scrapeLiquidationHeatmap()
  await scrapePriceCandles()
  await scrapeDominance()
  await calculateAllScores()

  logger.info('Initial data collection complete')
}

async function main(): Promise<void> {
  logger.info('Crypto Signal Scraper starting...')

  const skipInitial = process.argv.includes('--no-initial')

  if (!skipInitial) {
    await runInitialCollection()
  }

  startScheduler()
  logger.info('Scraper is running. Press Ctrl+C to stop.')
}

main().catch((err) => {
  logger.error('Fatal error in main', err)
  process.exit(1)
})
