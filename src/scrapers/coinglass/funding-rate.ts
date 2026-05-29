import { supabase } from '../../db/supabase'
import { logger } from '../../logger'
import { SYMBOLS, COINGLASS_EXCHANGES } from '../../config'
import type { FundingRate } from '../../types'
import { withPage, randomDelay } from './browser'

const BASE_URL = process.env.COINGLASS_BASE_URL ?? 'https://www.coinglass.com'

interface RawFundingRow {
  symbol: string
  exchange: string
  rate: string
}

async function extractFundingRates(url: string): Promise<RawFundingRow[]> {
  return withPage(url, async (page) => {
    await page.waitForSelector('table', { timeout: 20_000 })

    return page.evaluate((exchanges: string[]) => {
      const results: { symbol: string; exchange: string; rate: string }[] = []

      const tables = document.querySelectorAll('table')
      const table = tables[0]
      if (!table) return results

      const headers = Array.from(table.querySelectorAll('thead th')).map((th) =>
        th.textContent?.trim() ?? '',
      )

      const rows = table.querySelectorAll('tbody tr')
      rows.forEach((row) => {
        const cells = Array.from(row.querySelectorAll('td'))
        if (cells.length === 0) return

        const symbolCell = cells[0]?.textContent?.trim() ?? ''
        const symbol = symbolCell.replace(/USDT|PERP|USD/g, '').toUpperCase()

        headers.forEach((header, colIdx) => {
          const matchedExchange = exchanges.find(
            (ex) => header.toLowerCase() === ex.toLowerCase(),
          )
          if (!matchedExchange) return

          const rateText = cells[colIdx]?.textContent?.trim() ?? ''
          if (rateText) {
            results.push({ symbol, exchange: matchedExchange, rate: rateText })
          }
        })
      })

      return results
    }, COINGLASS_EXCHANGES as unknown as string[])
  })
}

function parseRate(raw: string): number {
  return parseFloat(raw.replace('%', '').trim()) / 100
}

export async function scrapeFundingRates(): Promise<void> {
  const url = `${BASE_URL}/funding`
  logger.info('Scraping funding rates', { url })

  try {
    await randomDelay()
    const rawRows = await extractFundingRates(url)

    const targetSymbols = new Set<string>(SYMBOLS)
    const records: FundingRate[] = rawRows
      .filter((r) => targetSymbols.has(r.symbol))
      .map((r) => ({
        symbol: r.symbol,
        exchange: r.exchange,
        rate: parseRate(r.rate),
        timestamp: new Date(),
      }))

    if (records.length === 0) {
      logger.warn('No funding rate records extracted — selectors may need updating')
      return
    }

    const { error } = await supabase.from('funding_rates').insert(
      records.map((r) => ({
        symbol: r.symbol,
        exchange: r.exchange,
        rate: r.rate,
        timestamp: r.timestamp.toISOString(),
      })),
    )

    if (error) throw error

    logger.info(`Inserted ${records.length} funding rate records`)
  } catch (err) {
    logger.error('scrapeFundingRates failed', err)
  }
}
