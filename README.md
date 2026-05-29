# Crypto Long-Term Signal Scraper

Sistema de webscraping local que coleta indicadores de mercado cripto e calcula um **score de compra/venda de longo prazo** para BTC e ETH.

---

## Como funciona

1. Scrapers coletam dados periodicamente de três fontes:
   - **Coinglass** (Playwright) — funding rate, open interest, long/short ratio, liquidation heatmap
   - **Binance REST API** — candles de preço diários
   - **CoinGecko REST API** — dominância de mercado
2. Todos os dados são persistidos no **Supabase (PostgreSQL)**
3. A cada hora o **score calculator** lê os dados, calcula 5 votos e gera um sinal (`BUY` / `SELL` / `NEUTRAL`) por símbolo

### Score

Cada indicador emite um voto: `+1` (bullish), `0` (neutro), `-1` (bearish).

| Voto | Indicador | Lógica |
|------|-----------|--------|
| 1 | Funding Rate cumulativo 7d | `< -0.05%` → +1 · `> +0.05%` → -1 |
| 2 | OI vs Preço (14d) | OI↑ + Preço↑ → +1 · OI↑ + Preço↓ → -1 |
| 3 | Long/Short Ratio médio 7d | `< 40%` long → +1 · `> 65%` long → -1 |
| 4 | Cluster de liquidação próximo | Cluster forte abaixo → +1 · acima → -1 |
| 5 | Dominância BTC 7d (só altcoins) | `< 45%` e caindo → +1 · `> 55%` e subindo → -1 |

```
score >= +3  → BUY
score <= -3  → SELL
-2 a +2      → NEUTRAL
```

---

## Stack

| Camada | Tecnologia |
|--------|-----------|
| Runtime | Node.js 20 + TypeScript 5 |
| Scraping dinâmico | Playwright (Chromium headless) |
| Agendamento | node-cron |
| Banco de dados | Supabase (PostgreSQL) |
| Dados de preço | Binance REST API (pública) |
| Dados de dominância | CoinGecko REST API (pública) |
| Process manager | PM2 (recomendado para produção) |

---

## Pré-requisitos

- Node.js 20+
- Conta no [Supabase](https://supabase.com) (plano gratuito é suficiente)

---

## Instalação

```bash
# 1. Instalar dependências
npm install

# 2. Instalar o browser Chromium do Playwright
npx playwright install chromium

# 3. Configurar variáveis de ambiente
cp .env.example .env
# Editar .env e preencher SUPABASE_URL e SUPABASE_SERVICE_KEY

# 4. Criar as tabelas no Supabase
# Abrir o SQL Editor em app.supabase.com → seu projeto → SQL Editor
# Colar e executar o conteúdo de src/db/schema.sql
```

---

## Uso

```bash
# Desenvolvimento — coleta imediata + inicia o scheduler
npm run dev

# Desenvolvimento — só inicia o scheduler (sem coleta imediata)
npm run dev -- --no-initial

# Build para produção
npm run build
node dist/index.js
```

### Com PM2 (recomendado para rodar em background no PC)

```bash
npm install -g pm2
npm run build
pm2 start dist/index.js --name crypto-scraper
pm2 save
pm2 startup   # configura reinício automático com o sistema
```

---

## Variáveis de ambiente

| Variável | Descrição |
|----------|-----------|
| `SUPABASE_URL` | URL do seu projeto Supabase |
| `SUPABASE_SERVICE_KEY` | Chave service role do Supabase |
| `BINANCE_BASE_URL` | Base URL da Binance API (padrão: `https://api.binance.com`) |
| `COINGECKO_BASE_URL` | Base URL da CoinGecko API (padrão: `https://api.coingecko.com/api/v3`) |
| `COINGLASS_BASE_URL` | Base URL do Coinglass (padrão: `https://www.coinglass.com`) |

---

## Agendamento dos jobs

| Job | Cron | Frequência |
|-----|------|-----------|
| Funding Rate | `0 * * * *` | A cada hora |
| Open Interest | `0 * * * *` | A cada hora |
| Long/Short Ratio | `0 * * * *` | A cada hora |
| Liquidation Heatmap | `0 */4 * * *` | A cada 4 horas |
| Price Candles (Binance) | `5 0 * * *` | Diário 00:05 UTC |
| Dominância (CoinGecko) | `0 */4 * * *` | A cada 4 horas |
| Score Calculator | `15 * * * *` | 15min após cada coleta horária |

---

## Estrutura do projeto

```
src/
├── index.ts                          # Entrypoint
├── scheduler.ts                      # Jobs node-cron
├── config.ts                         # Símbolos e constantes globais
├── types.ts                          # Interfaces TypeScript
├── logger.ts                         # Logger com timestamp
├── db/
│   ├── supabase.ts                   # Cliente Supabase (singleton)
│   └── schema.sql                    # DDL das tabelas (rodar no Supabase)
├── scrapers/
│   ├── coinglass/
│   │   ├── browser.ts                # Playwright compartilhado
│   │   ├── funding-rate.ts           # Scraper /funding
│   │   ├── open-interest.ts          # Scraper /open-interest-chart
│   │   ├── long-short-ratio.ts       # Scraper /long-short-ratio
│   │   └── liquidation-heatmap.ts    # Scraper /liquidation-heatmap
│   ├── binance.ts                    # Candles BTCUSDT / ETHUSDT
│   └── coingecko.ts                  # Dominância BTC e ETH
└── signals/
    └── score-calculator.ts           # Lógica dos votos e score final
```

---

## Adicionando novos símbolos

Editar `src/config.ts`:

```typescript
export const SYMBOLS = ['BTC', 'ETH', 'SOL'] as const   // adicionar aqui

export const BINANCE_SYMBOLS: Record<Symbol, string> = {
  BTC: 'BTCUSDT',
  ETH: 'ETHUSDT',
  SOL: 'SOLUSDT',  // adicionar aqui
}
```

---

## Debugando scrapers do Coinglass

Se um scraper retornar dados vazios:

1. Desabilite o modo headless em `src/scrapers/coinglass/browser.ts`:
   ```typescript
   headless: false  // linha: await chromium.launch({ headless: false })
   ```
2. Rode `npm run dev -- --no-initial` — o browser vai abrir visivelmente
3. Inspecione os elementos com DevTools e atualize os seletores no arquivo do scraper
4. Restaure `headless: true` após confirmar

---

## Observações sobre os scrapers do Coinglass

- O Coinglass renderiza com JavaScript, por isso é necessário o Playwright
- Um delay aleatório de 2–5s é aplicado entre navegações para evitar bloqueio
- A frequência máxima de coleta é 1x/hora, conforme recomendado
- Os seletores DOM são best-effort e podem precisar de ajuste se o Coinglass mudar o layout. O scraper mais frágil é o `liquidation-heatmap.ts` (heatmap visual). Para depurar, altere `headless: true` para `false` em `src/scrapers/coinglass/browser.ts`
