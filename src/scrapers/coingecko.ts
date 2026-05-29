import { supabase } from '../db/supabase'
import { logger } from '../logger'
import type { Dominance } from '../types'

const BASE_URL = process.env.COINGECKO_BASE_URL ?? 'https://api.coingecko.com/api/v3'

interface CoinGeckoGlobalResponse {
  data: {
    market_cap_percentage: {
      btc: number
      eth: number
      [key: string]: number
    }
  }
}

async function fetchGlobalData(): Promise<Dominance> {
  const res = await fetch(`${BASE_URL}/global`)
  if (!res.ok) throw new Error(`CoinGecko API error: ${res.status} ${res.statusText}`)

  const json = (await res.json()) as CoinGeckoGlobalResponse
  const pct = json.data.market_cap_percentage

  return {
    btc_dominance: pct.btc,
    eth_dominance: pct.eth,
    timestamp: new Date(),
  }
}

export async function scrapeDominance(): Promise<void> {
  logger.info('Fetching dominance from CoinGecko')

  try {
    const dominance = await fetchGlobalData()

    const { error } = await supabase.from('dominance').insert({
      btc_dominance: dominance.btc_dominance,
      eth_dominance: dominance.eth_dominance,
      timestamp: dominance.timestamp.toISOString(),
    })

    if (error) throw error

    logger.info('Inserted dominance record', {
      btc: dominance.btc_dominance.toFixed(2),
      eth: dominance.eth_dominance.toFixed(2),
    })
  } catch (err) {
    logger.error('scrapeDominance failed', err)
  }
}
