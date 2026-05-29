# Sessão mais recente

**Data:** 2026-05-28

## O que foi feito

Implementação inicial completa do projeto `crypto-scraper` a partir da spec `crypto-scraper-spec.md`.

Arquivos criados:
- Toda a estrutura `src/` com scrapers, DB, signals e scheduler
- Schema SQL em `src/db/schema.sql`
- Documentação em `docs/`

## Estado atual

Projeto implementado. Aguardando:
1. `npm install` para instalar dependências
2. `npx playwright install chromium` para instalar o browser
3. Preencher `.env` com `SUPABASE_URL` e `SUPABASE_SERVICE_KEY`
4. Rodar `src/db/schema.sql` no Supabase SQL editor
5. `npm run dev` para testar a coleta inicial

## Checklist pré-produção

- [ ] Testar scrapers Coinglass contra site real (verificar seletores com `headless: false`)
- [ ] `liquidation-heatmap.ts` é o mais frágil — heatmap visual, seletores provavelmente precisam ajuste
- [ ] Confirmar upsert de `price_candles` sem conflitos de chave
- [ ] Validar score calculator com dados reais (pelo menos 7 dias no banco)
- [ ] Configurar PM2 e `pm2 startup` em produção

## Pontos de atenção

- Os seletores DOM dos scrapers Coinglass são best-effort e podem precisar de ajuste após inspeção real das páginas
- O scraper de OI navega por símbolo (2 páginas); delay entre elas implementado via `randomDelay()`
- Scrapers nunca propagam exceção para o scheduler — falhas ficam no log, não derrubam o processo
