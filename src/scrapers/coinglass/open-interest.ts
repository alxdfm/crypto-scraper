import { supabase } from '../../db/supabase'
import { logger } from '../../logger'
import { SYMBOLS } from '../../config'
import type { OpenInterest } from '../../types'
import { withPage, randomDelay } from './browser'

const BASE_URL = process.env.COINGLASS_BASE_URL ?? 'https://www.coinglass.com'

interface RawOI {
  symbol: string
  oi_usd: number
}

async function extractOpenInterest(url: string): Promise<RawOI[]> {
  return withPage(url, async (page) => {
    // Wait for a selector that signals the data has loaded
    await page.waitForSelector('[class*="chart"], [class*="table"], h2, h3', {
      timeout: 20_000,
    })

    return page.evaluate(() => {
      const results: { symbol: string; oi_usd: number }[] = []

      // Coinglass OI page typically shows a summary header with total OI
      // e.g. "BTC Total Open Interest: $XX.XXB"
      const textNodes = document.querySelectorAll('h1, h2, h3, [class*="title"], [class*="value"]')

      textNodes.forEach((el) => {
        const text = el.textContent ?? ''

        for (const sym of ['BTC', 'ETH']) {
          if (!text.toUpperCase().includes(sym)) continue

          // Match patterns like "$12.5B", "12,500,000,000", "12.5B USD"
          const match = text.match(/\$?([\d,]+\.?\d*)\s*([BMK])?/i)
          if (!match) continue

          let value = parseFloat(match[1].replace(/,/g, ''))
          const unit = (match[2] ?? '').toUpperCase()
          if (unit === 'B') value *= 1_000_000_000
          else if (unit === 'M') value *= 1_000_000
          else if (unit === 'K') value *= 1_000

          if (value > 0) results.push({ symbol: sym, oi_usd: value })
        }
      })

      return results
    })
  })
}

export async function scrapeOpenInterest(): Promise<void> {
  logger.info('Scraping open interest')

  try {
    await randomDelay()

    const allRecords: OpenInterest[] = []

    for (const symbol of SYMBOLS) {
      const url = `${BASE_URL}/open-interest-chart?symbol=${symbol}`
      const raw = await extractOpenInterest(url)

      const match = raw.find((r) => r.symbol === symbol)
      if (!match) {
        logger.warn(`No OI data found for ${symbol}`)
        continue
      }

      allRecords.push({ symbol, oi_usd: match.oi_usd, timestamp: new Date() })
    }

    if (allRecords.length === 0) {
      logger.warn('No open interest records extracted — selectors may need updating')
      return
    }

    const { error } = await supabase.from('open_interest').insert(
      allRecords.map((r) => ({
        symbol: r.symbol,
        oi_usd: r.oi_usd,
        timestamp: r.timestamp.toISOString(),
      })),
    )

    if (error) throw error

    logger.info(`Inserted ${allRecords.length} open interest records`)
  } catch (err) {
    logger.error('scrapeOpenInterest failed', err)
  }
}
