import { supabase } from '../db/supabase'
import { logger } from '../logger'
import { SYMBOLS, BINANCE_SYMBOLS } from '../config'
import type { PriceCandle } from '../types'

const BASE_URL = process.env.BINANCE_BASE_URL ?? 'https://api.binance.com'
const DAYS_BACK = 30

// Binance kline array indices
const K_OPEN_TIME = 0
const K_OPEN = 1
const K_HIGH = 2
const K_LOW = 3
const K_CLOSE = 4
const K_VOLUME = 5

async function fetchCandles(binanceSymbol: string): Promise<PriceCandle[]> {
  const url = new URL(`${BASE_URL}/api/v3/klines`)
  url.searchParams.set('symbol', binanceSymbol)
  url.searchParams.set('interval', '1d')
  url.searchParams.set('limit', String(DAYS_BACK))

  const res = await fetch(url.toString())
  if (!res.ok) throw new Error(`Binance API error: ${res.status} ${res.statusText}`)

  const raw = (await res.json()) as unknown[][]

  return raw.map((k) => ({
    symbol: binanceSymbol.replace('USDT', ''),
    open: parseFloat(k[K_OPEN] as string),
    high: parseFloat(k[K_HIGH] as string),
    low: parseFloat(k[K_LOW] as string),
    close: parseFloat(k[K_CLOSE] as string),
    volume: parseFloat(k[K_VOLUME] as string),
    date: new Date(k[K_OPEN_TIME] as number),
  }))
}

export async function scrapePriceCandles(): Promise<void> {
  logger.info('Fetching price candles from Binance')

  try {
    for (const symbol of SYMBOLS) {
      const binanceSymbol = BINANCE_SYMBOLS[symbol]
      const candles = await fetchCandles(binanceSymbol)

      const { error } = await supabase
        .from('price_candles')
        .upsert(
          candles.map((c) => ({
            symbol: c.symbol,
            open: c.open,
            high: c.high,
            low: c.low,
            close: c.close,
            volume: c.volume,
            date: c.date.toISOString().split('T')[0],
          })),
          { onConflict: 'symbol,date' },
        )

      if (error) throw error

      logger.info(`Upserted ${candles.length} candles for ${symbol}`)
    }
  } catch (err) {
    logger.error('scrapePriceCandles failed', err)
  }
}
