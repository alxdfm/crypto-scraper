export interface FundingRate {
  symbol: string
  exchange: string
  rate: number
  timestamp: Date
}

export interface OpenInterest {
  symbol: string
  oi_usd: number
  timestamp: Date
}

export interface LongShortRatio {
  symbol: string
  long_pct: number
  short_pct: number
  timestamp: Date
}

export interface LiquidationCluster {
  symbol: string
  price_level: number
  side: 'above' | 'below'
  strength: 'low' | 'medium' | 'high'
  timestamp: Date
}

export interface PriceCandle {
  symbol: string
  open: number
  high: number
  low: number
  close: number
  volume: number
  date: Date
}

export interface Dominance {
  btc_dominance: number
  eth_dominance: number
  timestamp: Date
}

export interface Signal {
  symbol: string
  score: number
  signal: 'BUY' | 'SELL' | 'NEUTRAL'
  votes: {
    funding: number
    oi_vs_price: number
    long_short: number
    liquidation: number
    dominance: number
  }
  calculated_at: Date
}
