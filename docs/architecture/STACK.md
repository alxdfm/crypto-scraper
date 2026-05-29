# Stack & Arquitetura

## Runtime & Linguagem

```
Linguagem principal:  TypeScript 5.3
Runtime:              Node.js 20 LTS
Package manager:      npm
```

## Backend

```
Framework:      nenhum (script standalone)
ORM / DB:       @supabase/supabase-js + PostgreSQL (Supabase cloud)
Auth:           SUPABASE_SERVICE_KEY (service role, sem auth de usuário)
```

## Infra & Deploy

```
Hosting:        PC local gerenciado via PM2
CI/CD:          nenhum por ora
Monitoramento:  logs no stdout capturados pelo PM2
```

## Versões fixadas (crítico)

| Pacote                  | Versão  | Motivo de fixar                                     |
|-------------------------|---------|-----------------------------------------------------|
| playwright              | ^1.41.2 | Seletores DOM dependem da versão do Chromium bundled |
| @supabase/supabase-js   | ^2.39.0 | Breaking changes frequentes em minor versions       |

## Padrões de arquitetura

```
Padrão geral:     modular por responsabilidade (scraper / db / signals)
Separação:        cada scraper é autossuficiente (coleta + insere no DB)
Testes:           nenhum por ora
```

## O que NÃO usar neste projeto

- Não usar `axios` — usar `fetch` nativo (Node 18+)
- Não usar `moment.js` — usar `Date` nativo ou `toISOString()`
- Não usar `console.log` diretamente — usar o `logger` de `src/logger.ts`
- Não usar timeouts fixos no Playwright — sempre usar `waitForSelector`
