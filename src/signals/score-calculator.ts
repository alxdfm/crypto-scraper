import { supabase } from '../db/supabase'
import { logger } from '../logger'
import { SYMBOLS } from '../config'
import type { Signal } from '../types'

function daysAgo(n: number): string {
  return new Date(Date.now() - n * 24 * 60 * 60 * 1_000).toISOString()
}

function hoursAgo(n: number): string {
  return new Date(Date.now() - n * 60 * 60 * 1_000).toISOString()
}

// Voto 1: Funding Rate Cumulativo 7d
// < -0.05% acumulado → +1 (mercado excessivamente short)
// > +0.05% acumulado → -1 (mercado excessivamente long)
async function voteFunding(symbol: string): Promise<number> {
  const { data, error } = await supabase
    .from('funding_rates')
    .select('rate')
    .eq('symbol', symbol)
    .gte('timestamp', daysAgo(7))

  if (error || !data || data.length === 0) return 0

  const cumulative = data.reduce((sum, row) => sum + (row.rate as number), 0)

  if (cumulative < -0.0005) return 1
  if (cumulative > 0.0005) return -1
  return 0
}

async function fetchOiChange(symbol: string, since: string): Promise<boolean | null> {
  const [{ data: old }, { data: latest }] = await Promise.all([
    supabase.from('open_interest').select('oi_usd').eq('symbol', symbol).gte('timestamp', since).order('timestamp', { ascending: true }).limit(1),
    supabase.from('open_interest').select('oi_usd').eq('symbol', symbol).order('timestamp', { ascending: false }).limit(1),
  ])
  if (!old?.[0] || !latest?.[0]) return null
  return (latest[0].oi_usd as number) > (old[0].oi_usd as number)
}

async function fetchPriceChange(symbol: string, since: string): Promise<boolean | null> {
  const sinceDate = since.split('T')[0]
  const [{ data: old }, { data: latest }] = await Promise.all([
    supabase.from('price_candles').select('close').eq('symbol', symbol).gte('date', sinceDate).order('date', { ascending: true }).limit(1),
    supabase.from('price_candles').select('close').eq('symbol', symbol).order('date', { ascending: false }).limit(1),
  ])
  if (!old?.[0] || !latest?.[0]) return null
  return (latest[0].close as number) > (old[0].close as number)
}

// Voto 2: OI vs Preço (tendência 14d)
// OI↑ + Preço↑ → +1 | OI↑ + Preço↓ → -1 | outros → 0
async function voteOiVsPrice(symbol: string): Promise<number> {
  const since = daysAgo(14)
  const [oiUp, priceUp] = await Promise.all([fetchOiChange(symbol, since), fetchPriceChange(symbol, since)])

  if (oiUp === null || priceUp === null) return 0
  if (oiUp && priceUp) return 1
  if (oiUp && !priceUp) return -1
  return 0
}

// Voto 3: Long/Short Ratio Extremo (média 7d de long_pct)
// < 0.40 → +1 | > 0.65 → -1 | outros → 0
async function voteLongShort(symbol: string): Promise<number> {
  const { data, error } = await supabase
    .from('long_short_ratio')
    .select('long_pct')
    .eq('symbol', symbol)
    .gte('timestamp', daysAgo(7))

  if (error || !data || data.length === 0) return 0

  const avg = data.reduce((sum, row) => sum + (row.long_pct as number), 0) / data.length

  if (avg < 0.4) return 1
  if (avg > 0.65) return -1
  return 0
}

// Voto 4: Clusters de Liquidação (preço atual dentro de 3% de cluster forte)
// Cluster forte abaixo → +1 | acima → -1 | outros → 0
async function voteLiquidation(symbol: string): Promise<number> {
  const [{ data: priceData }, { data: clusters }] = await Promise.all([
    supabase
      .from('price_candles')
      .select('close')
      .eq('symbol', symbol)
      .order('date', { ascending: false })
      .limit(1),
    supabase
      .from('liquidation_clusters')
      .select('price_level, side, strength')
      .eq('symbol', symbol)
      .eq('strength', 'high')
      .gte('timestamp', hoursAgo(4)),
  ])

  if (!priceData?.[0] || !clusters || clusters.length === 0) return 0

  const currentPrice = priceData[0].close as number
  const threshold = currentPrice * 0.03

  for (const cluster of clusters) {
    const distance = Math.abs((cluster.price_level as number) - currentPrice)
    if (distance <= threshold) {
      if (cluster.side === 'below') return 1
      if (cluster.side === 'above') return -1
    }
  }

  return 0
}

// Voto 5: Dominância BTC (neutro para BTC, ativo para altcoins)
// < 45% e caindo → +1 | > 55% e subindo → -1 | outros → 0
async function voteDominance(symbol: string): Promise<number> {
  if (symbol === 'BTC') return 0

  const { data, error } = await supabase
    .from('dominance')
    .select('btc_dominance, timestamp')
    .gte('timestamp', daysAgo(7))
    .order('timestamp', { ascending: true })

  if (error || !data || data.length < 2) return 0

  const avg = data.reduce((sum, row) => sum + (row.btc_dominance as number), 0) / data.length
  const trend = (data[data.length - 1].btc_dominance as number) - (data[0].btc_dominance as number)

  if (avg < 45 && trend < 0) return 1
  if (avg > 55 && trend > 0) return -1
  return 0
}

export async function calculateScore(symbol: string): Promise<Signal | null> {
  logger.info(`Calculating score for ${symbol}`)

  try {
    const [funding, oi_vs_price, long_short, liquidation, dominance] = await Promise.all([
      voteFunding(symbol).catch(() => 0),
      voteOiVsPrice(symbol).catch(() => 0),
      voteLongShort(symbol).catch(() => 0),
      voteLiquidation(symbol).catch(() => 0),
      voteDominance(symbol).catch(() => 0),
    ])

    const score = funding + oi_vs_price + long_short + liquidation + dominance

    const signal: 'BUY' | 'SELL' | 'NEUTRAL' =
      score >= 3 ? 'BUY' : score <= -3 ? 'SELL' : 'NEUTRAL'

    const record: Signal = {
      symbol,
      score,
      signal,
      votes: { funding, oi_vs_price, long_short, liquidation, dominance },
      calculated_at: new Date(),
    }

    const { error } = await supabase.from('signals').insert({
      symbol: record.symbol,
      score: record.score,
      signal: record.signal,
      vote_funding: record.votes.funding,
      vote_oi_vs_price: record.votes.oi_vs_price,
      vote_long_short: record.votes.long_short,
      vote_liquidation: record.votes.liquidation,
      vote_dominance: record.votes.dominance,
      calculated_at: record.calculated_at.toISOString(),
    })

    if (error) throw error

    logger.info(`Signal for ${symbol}: ${signal} (score=${score})`, record.votes)
    return record
  } catch (err) {
    logger.error(`calculateScore failed for ${symbol}`, err)
    return null
  }
}

export async function calculateAllScores(): Promise<void> {
  for (const symbol of SYMBOLS) {
    await calculateScore(symbol)
  }
}
