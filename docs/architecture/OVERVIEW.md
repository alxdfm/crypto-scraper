# Overview do Sistema

## O que este sistema faz

Sistema de webscraping local que coleta indicadores de mercado cripto (funding rate, open interest, long/short ratio, liquidation clusters, dominância) e os combina num **score de -5 a +5** que emite sinais de compra/venda de longo prazo para BTC e ETH.

---

## Fluxo principal

```
[node-cron trigger]
       │
       ▼
[Scrapers] ──── Playwright ────► Coinglass (funding, OI, L/S, heatmap)
       │  └──── fetch ──────────► Binance API (candles diários)
       │  └──── fetch ──────────► CoinGecko API (dominância)
       │
       ▼
[Supabase PostgreSQL]
  funding_rates / open_interest / long_short_ratio /
  liquidation_clusters / price_candles / dominance
       │
       ▼
[Score Calculator] ── lê DB ──► calcula 5 votos ──► score final
       │
       ▼
[signals table]
  BUY / SELL / NEUTRAL  (score >= +3 / <= -3 / entre -2 e +2)
```

---

## Módulos principais

| Módulo                              | Responsabilidade                                      | Localização                          |
|-------------------------------------|-------------------------------------------------------|--------------------------------------|
| Coinglass scrapers                  | Coleta dados via Playwright (JS rendering)            | `src/scrapers/coinglass/`            |
| Binance scraper                     | Candles diários via REST                              | `src/scrapers/binance.ts`            |
| CoinGecko scraper                   | Dominância de mercado via REST                        | `src/scrapers/coingecko.ts`          |
| Score Calculator                    | Calcula 5 votos e persiste o signal                   | `src/signals/score-calculator.ts`    |
| Scheduler                           | Orquestra os jobs com node-cron                       | `src/scheduler.ts`                   |

---

## Integrações externas

| Serviço     | Tipo              | Para que serve                            |
|-------------|-------------------|-------------------------------------------|
| Coinglass   | Playwright scrape | Funding rate, OI, L/S ratio, liquidações  |
| Binance     | API REST pública  | Candles de preço diários                  |
| CoinGecko   | API REST pública  | Dominância BTC e ETH                      |
| Supabase    | SDK + PostgreSQL  | Persistência de todos os dados e signals  |
