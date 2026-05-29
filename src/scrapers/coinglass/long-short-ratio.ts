import { supabase } from '../../db/supabase'
import { logger } from '../../logger'
import { SYMBOLS } from '../../config'
import type { LongShortRatio } from '../../types'
import { withPage, randomDelay } from './browser'

const BASE_URL = process.env.COINGLASS_BASE_URL ?? 'https://www.coinglass.com'

interface RawRatio {
  symbol: string
  long_pct: number
  short_pct: number
}

async function extractRatio(url: string, symbol: string): Promise<RawRatio | null> {
  return withPage(url, async (page) => {
    await page.waitForSelector('table, [class*="ratio"], [class*="long"], [class*="short"]', {
      timeout: 20_000,
    })

    return page.evaluate((sym: string) => {
      // Coinglass L/S page shows a progress bar or table with long% and short%
      // The values are usually in elements like: "Long 52%" / "Short 48%"
      const allText = document.body.innerText

      // Match "Long XX.XX%" pattern
      const longMatch = allText.match(/[Ll]ong[^%\d]*?([\d.]+)\s*%/)
      const shortMatch = allText.match(/[Ss]hort[^%\d]*?([\d.]+)\s*%/)

      if (!longMatch || !shortMatch) return null

      const long_pct = parseFloat(longMatch[1]) / 100
      const short_pct = parseFloat(shortMatch[1]) / 100

      if (isNaN(long_pct) || isNaN(short_pct)) return null

      return { symbol: sym, long_pct, short_pct }
    }, symbol)
  })
}

export async function scrapeLongShortRatio(): Promise<void> {
  logger.info('Scraping long/short ratio')

  try {
    await randomDelay()

    const records: LongShortRatio[] = []

    for (const symbol of SYMBOLS) {
      const url = `${BASE_URL}/long-short-ratio?symbol=${symbol}`
      const raw = await extractRatio(url, symbol)

      if (!raw) {
        logger.warn(`No long/short ratio data for ${symbol}`)
        continue
      }

      records.push({ ...raw, timestamp: new Date() })
      await randomDelay()
    }

    if (records.length === 0) {
      logger.warn('No long/short ratio records extracted — selectors may need updating')
      return
    }

    const { error } = await supabase.from('long_short_ratio').insert(
      records.map((r) => ({
        symbol: r.symbol,
        long_pct: r.long_pct,
        short_pct: r.short_pct,
        timestamp: r.timestamp.toISOString(),
      })),
    )

    if (error) throw error

    logger.info(`Inserted ${records.length} long/short ratio records`)
  } catch (err) {
    logger.error('scrapeLongShortRatio failed', err)
  }
}
