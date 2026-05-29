# CLAUDE.md — Project Intelligence

> Este arquivo é o ponto de entrada para toda sessão de trabalho.
> Leia-o completamente antes de qualquer ação.

---

## Protocolo de início de sessão

**Ao abrir qualquer sessão neste projeto, faça SEMPRE em ordem:**

1. Leia este CLAUDE.md completo
2. Leia `docs/architecture/STACK.md` para entender a stack atual
3. Leia `docs/conventions/UBIQUITOUS_LANGUAGE.md` para a linguagem do domínio
4. Leia `docs/sessions/latest.md` se existir
5. Confirme: "Contexto carregado. Stack: Node.js/TypeScript + Playwright + Supabase. Domínio: Crypto Signal Scraper. Pronto."

**Nunca assuma contexto que não foi lido. Nunca invente nomes de variáveis, funções ou módulos sem consultar a linguagem ubíqua.**

---

## Sobre este projeto

```
Nome:        crypto-scraper
Domínio:     Coleta de indicadores cripto para geração de sinal de compra/venda de longo prazo
Status:      active
Iniciado em: 2026-05-28
```

---

## Regras de trabalho

### Arquivos e módulos
- Nenhum arquivo deve ultrapassar **400 linhas**. Se ultrapassar, proponha divisão.
- Um arquivo = uma responsabilidade. Sem misturar domínios.
- Nomes de arquivos sempre em `kebab-case`. Nomes de classes em `PascalCase`.

### Antes de criar qualquer código
1. Confirme que entende o requisito
2. Verifique se já existe algo parecido no codebase (`rg "termo-chave"`)
3. Verifique a linguagem ubíqua em `docs/conventions/UBIQUITOUS_LANGUAGE.md`
4. Proponha a abordagem **antes** de implementar se for algo novo

### Scrapers Coinglass (CRÍTICO)
- Os seletores DOM podem mudar com deploy do Coinglass. Se um scraper retornar vazio, inspecione a página com `--no-headless` ou DevTools.
- Nunca aumentar frequência de coleta acima do definido na spec para evitar bloqueio de IP.
- O arquivo `src/scrapers/coinglass/browser.ts` gerencia o browser Playwright compartilhado — sempre usar `withPage()`.

### Decisões técnicas
- Toda decisão não-trivial deve ser registrada em `docs/decisions/`
- Use o template: `docs/decisions/_TEMPLATE.md`
- Uma decisão por arquivo, nomeada `YYYY-MM-DD_titulo.md`

---

## Mapa do projeto

```
src/
  index.ts                         ← entrypoint; coleta inicial + scheduler
  scheduler.ts                     ← todos os cron jobs (node-cron)
  config.ts                        ← SYMBOLS, EXCHANGES e outras constantes globais
  types.ts                         ← interfaces TypeScript de todas as entidades
  logger.ts                        ← wrapper de log com timestamp
  scrapers/
    coinglass/
      browser.ts                   ← instância Playwright compartilhada
      funding-rate.ts              ← /funding
      open-interest.ts             ← /open-interest-chart
      long-short-ratio.ts          ← /long-short-ratio
      liquidation-heatmap.ts       ← /liquidation-heatmap
    binance.ts                     ← klines diários BTCUSDT/ETHUSDT
    coingecko.ts                   ← dominância BTC e ETH
  db/
    supabase.ts                    ← cliente Supabase (singleton)
    schema.sql                     ← DDL de todas as tabelas (rodar no Supabase SQL editor)
  signals/
    score-calculator.ts            ← lógica dos 5 votos e score final

docs/
  architecture/STACK.md
  architecture/OVERVIEW.md
  conventions/CODE_STYLE.md
  conventions/UBIQUITOUS_LANGUAGE.md
  decisions/
  sessions/latest.md
```

---

## Guardrails — nunca faça isso

- **Nunca** crie arquivos fora da estrutura acima sem propor e receber confirmação
- **Nunca** use sinônimos para termos do domínio — consulte sempre `UBIQUITOUS_LANGUAGE.md`
- **Nunca** instale dependência nova sem registrar o motivo em `docs/decisions/`
- **Nunca** rode comandos destrutivos (`drop`, `delete`, `rm -rf`) sem confirmação explícita
- **Nunca** suba credenciais (`.env`) para o git
