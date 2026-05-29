# Linguagem Ubíqua — Glossário do Domínio

> Source of truth para todos os nomes usados no projeto.

---

## Entidades principais

**FundingRate** — Taxa de financiamento cobrada/paga entre posições long e short num contrato perpétuo. Expressa como decimal (ex: 0.0001 = 0.01%).
[Nunca use: funding fee, taxa de remuneração]

**OpenInterest** — Valor total em USD de contratos perpétuos abertos no mercado. Abreviado como OI.
[Nunca use: open positions, posições abertas]

**LongShortRatio** — Proporção de contas com posições long (`long_pct`) vs short (`short_pct`). Valores entre 0 e 1.
[Nunca use: bull/bear ratio, sentiment ratio]

**LiquidationCluster** — Agrupamento de ordens de liquidação concentradas em um nível de preço. Tem `side` (acima ou abaixo do preço atual) e `strength` (low/medium/high).
[Nunca use: liquidation wall, cluster de stop loss]

**PriceCandle** — Candle OHLCV diário de um símbolo. `date` é sempre DATE (sem hora).
[Nunca use: kline, candlestick, bar]

**Dominance** — Percentual de dominância de mercado. `btc_dominance` e `eth_dominance` expressos como número absoluto (ex: 52.3 = 52.3%).
[Nunca use: market share, participação]

**Signal** — Resultado do cálculo de score para um símbolo num dado momento. Valores possíveis: `BUY`, `SELL`, `NEUTRAL`.
[Nunca use: recommendation, sinal de trading, ordem]

---

## Ações / Verbos

**scrape** — Coletar dados de uma fonte externa (Coinglass via Playwright ou API REST) e persistir no banco.
[Nunca use: fetch (reservado para HTTP puro), crawl]

**calculateScore** — Executar o cálculo dos 5 votos e persistir o Signal resultante.
[Nunca use: compute signal, evaluate]

**vote** — Valor inteiro (-1, 0, +1) emitido por um indicador dentro do calculateScore.
[Nunca use: weight, indicator value]

---

## Estados / Status

**BUY** — Score >= +3. Sinal de compra de longo prazo.
**SELL** — Score <= -3. Sinal de venda de longo prazo.
**NEUTRAL** — Score entre -2 e +2. Sem sinal direcional claro.

**strength** — Intensidade de um LiquidationCluster: `low` | `medium` | `high`.
**side** — Posição de um LiquidationCluster em relação ao preço atual: `above` | `below`.

---

## Símbolos alvo (v1)

`BTC` e `ETH` — usados como símbolo base (sem USDT) em todo o sistema.
No Binance, o símbolo de trading é `BTCUSDT` / `ETHUSDT` (mapeado em `config.ts`).
