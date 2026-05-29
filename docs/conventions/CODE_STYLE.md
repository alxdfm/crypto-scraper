# Convenções de Código

## Princípios gerais

1. **Explícito > implícito** — nomes longos e claros valem mais que abreviações
2. **Funções pequenas** — máximo 40 linhas por função; se maior, extraia helpers privados
3. **Um nível de abstração por função** — não misture lógica de negócio com I/O
4. **Erro explícito** — nunca silenciar erros; sempre logar via `logger` ou propagar
5. **Sem estado global** — state deve ser local ou passado explicitamente

## Nomenclatura

```
variáveis:      camelCase         → fundingRate, oiUsd
constantes:     SCREAMING_SNAKE   → DAYS_BACK, BASE_URL
funções:        camelCase + verbo → scrapeFundingRates(), calculateScore()
interfaces:     PascalCase        → FundingRate, LiquidationCluster
arquivos:       kebab-case        → funding-rate.ts, score-calculator.ts
pastas:         kebab-case        → src/scrapers/coinglass/
```

## Padrões específicos da stack

### Scrapers Playwright
```typescript
// Sempre usar withPage() — nunca instanciar browser/context diretamente
const result = await withPage(url, async (page) => {
  await page.waitForSelector('table', { timeout: 20_000 })
  return page.evaluate(() => { ... })
})

// Sempre adicionar randomDelay() antes de navegar para o Coinglass
await randomDelay()
const raw = await extractFundingRates(url)
```

### Tratamento de erros em scrapers
```typescript
// Cada função pública de scraper tem try/catch no nível mais alto
// e nunca propaga exceção para o scheduler
export async function scrapeFundingRates(): Promise<void> {
  try {
    // ...
  } catch (err) {
    logger.error('scrapeFundingRates failed', err)
  }
}
```

### Imports
```
Ordem: externos → internos → tipos
import cron from 'node-cron'
import { supabase } from '../db/supabase'
import type { FundingRate } from '../types'
```

### Error handling em queries Supabase

```typescript
// Sempre desestruture { data, error } e trate ambos
const { data, error } = await supabase.from('table').select('field').eq('symbol', symbol)

if (error) {
  logger.error('Query failed', { code: error.code, message: error.message })
  return 0  // ou null, conforme o contexto
}
if (!data || data.length === 0) return 0
```

---

## Proibido neste projeto

- Não usar `console.log` — usar `logger.info / .warn / .error`
- Não usar `any` — usar `unknown` com narrowing
- Não usar timeouts fixos no Playwright — usar `waitForSelector`
- Não usar `axios` — usar `fetch` nativo
