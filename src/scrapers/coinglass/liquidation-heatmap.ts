import { supabase } from '../../db/supabase'
import { logger } from '../../logger'
import { SYMBOLS } from '../../config'
import type { LiquidationCluster } from '../../types'
import { withPage, randomDelay } from './browser'

const BASE_URL = process.env.COINGLASS_BASE_URL ?? 'https://www.coinglass.com'

interface RawCluster {
  price_level: number
  side: 'above' | 'below'
  strength: 'low' | 'medium' | 'high'
}

async function extractClusters(url: string, symbol: string): Promise<RawCluster[]> {
  return withPage(url, async (page) => {
    // Wait for the heatmap canvas or any chart element to render
    await page.waitForSelector('canvas, [class*="heatmap"], [class*="chart"]', {
      timeout: 25_000,
    })

    // Give the chart time to fully render after initial load
    await page.waitForTimeout(3_000)

    return page.evaluate((sym: string) => {
      const clusters: {
        price_level: number
        side: 'above' | 'below'
        strength: 'low' | 'medium' | 'high'
      }[] = []

      // Try to find price level labels rendered in the DOM alongside the heatmap.
      // Coinglass renders axis labels as plain DOM elements next to the canvas.
      const priceLabels = document.querySelectorAll(
        '[class*="price"], [class*="label"], [class*="axis"] span, [class*="tick"]',
      )

      // Attempt to find the current price shown on the page
      const currentPriceEl = document.querySelector(
        '[class*="current-price"], [class*="currentPrice"], [class*="lastPrice"]',
      )
      const currentPriceText = currentPriceEl?.textContent?.replace(/[,$]/g, '') ?? ''
      const currentPrice = parseFloat(currentPriceText)

      if (isNaN(currentPrice) || priceLabels.length === 0) {
        console.warn(`[${sym}] heatmap: could not determine current price or labels`)
        return clusters
      }

      priceLabels.forEach((el) => {
        const raw = el.textContent?.replace(/[,$\s]/g, '') ?? ''
        const level = parseFloat(raw)
        if (isNaN(level) || level <= 0) return

        // Determine side relative to current price
        const side: 'above' | 'below' = level > currentPrice ? 'above' : 'below'

        // Coinglass uses background-color intensity to show cluster strength.
        // We approximate: elements with inline opacity or color-stop indicate strength.
        const style = (el as HTMLElement).style
        const opacity = parseFloat(style.opacity ?? '1')
        let strength: 'low' | 'medium' | 'high' = 'low'
        if (opacity >= 0.7) strength = 'high'
        else if (opacity >= 0.4) strength = 'medium'

        clusters.push({ price_level: level, side, strength })
      })

      return clusters
    }, symbol)
  })
}

export async function scrapeLiquidationHeatmap(): Promise<void> {
  logger.info('Scraping liquidation heatmap')

  try {
    await randomDelay()

    const allRecords: LiquidationCluster[] = []

    for (const symbol of SYMBOLS) {
      const url = `${BASE_URL}/liquidation-heatmap?symbol=${symbol}`
      const raw = await extractClusters(url, symbol)

      if (raw.length === 0) {
        logger.warn(`No liquidation cluster data for ${symbol} — heatmap selectors may need adjustment`)
        continue
      }

      raw.forEach((cluster) => {
        allRecords.push({ symbol, ...cluster, timestamp: new Date() })
      })

      await randomDelay()
    }

    if (allRecords.length === 0) return

    const { error } = await supabase.from('liquidation_clusters').insert(
      allRecords.map((r) => ({
        symbol: r.symbol,
        price_level: r.price_level,
        side: r.side,
        strength: r.strength,
        timestamp: r.timestamp.toISOString(),
      })),
    )

    if (error) throw error

    logger.info(`Inserted ${allRecords.length} liquidation cluster records`)
  } catch (err) {
    logger.error('scrapeLiquidationHeatmap failed', err)
  }
}
