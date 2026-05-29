export const SYMBOLS = ['BTC', 'ETH'] as const
export type Symbol = (typeof SYMBOLS)[number]

export const COINGLASS_EXCHANGES = ['Binance', 'Bybit', 'OKX'] as const
export type CoinglassExchange = (typeof COINGLASS_EXCHANGES)[number]

export const BINANCE_SYMBOLS: Record<Symbol, string> = {
  BTC: 'BTCUSDT',
  ETH: 'ETHUSDT',
}
