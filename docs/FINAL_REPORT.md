# Relatório final — LiveSplit (nome de trabalho), sessão 1 — 30/11/2026

**Status: PARTIAL — PROTOTYPE_WITH_LIMITATIONS**
Protótipo funcional e navegável, aprovado em todos os testes automatizados, sem falhas críticas abertas. A meta de
90/100 não foi atingida: a nota ponderada auditada é **≈ 81,5/100**. O Codex ficou bloqueado. Não é um produto
validado comercialmente nem pronto para produção.

## 1. Executive Summary
Construído: ferramenta web que lê o *Seller Weekly Orders Report* (CSV) do Whatnot no navegador e entrega lucro real,
taxas, reembolsos e **extratos para todos os consignadores de uma vez**, com saldo, reembolsos tardios descontados
automaticamente (clawback), rastreio por Order ID e conciliação ao centavo com o próprio arquivo. Inclui landing page
com demo interativa real e formulário de lista de espera (sem cobrança).
Motivo: a pesquisa mostrou que "CSV → lucro" está saturado (whatROI, BreakCount e outros, de US$ 9 a 39). Consignação
é a brecha: o Whatnot não conhece consignadores, e as opções existentes ou são caras/exigem uso ao vivo (Backstage
US$ 34–49) ou tratam um consignador por vez (ferramenta grátis do whatROI).

## 2. Product Brief
- **ICP primário (hipótese):** vendedores americanos de cards/TCG no Whatnot que vendem para 1–10 consignadores.
- **Proposta:** "One Whatnot report in. Every consignor statement out."
- **Diferenciais implementados:**
  - extratos em lote;
  - clawback de reembolso tardio;
  - Order ID em cada linha e regra de divisão impressa;
  - conciliação com `TRANSACTION_AMOUNT`;
  - sem extensão e sem conta para testar.
- **Preço:** US$ 9,99/mês ou US$ 99/ano (hipótese), com teste de US$ 14,99 depois. Mostrado como "Planned price"; não há checkout.
- **Escopo excluído:** contabilidade completa, impostos, integração bancária, movimentação de dinheiro, API/scraping do Whatnot, IA paga.
- Documentos: `docs/product/PRODUCT_BRIEF.md`, `docs/marketing/{ICP,POSITIONING,PRICING,VALIDATION_PLAN}.md`.

## 3. Competitive Analysis
- **Fontes:** `docs/research/` contém matriz de concorrentes, dores, fatos da plataforma, síntese e um registro com 128
  evidências classificadas.
- **Lacunas encontradas:**
  - extratos multi-consignador a partir do CSV, feitos depois da live;
  - clawback de reembolso tardio (nenhum concorrente descreve isso publicamente);
  - conciliação com o relatório do Whatnot.
- **Limitações da pesquisa:**
  - Reddit bloqueado para os agentes;
  - help.whatnot.com respondeu 403 (as taxas vêm de trechos de busca);
  - não houve acesso a CSV real; a lista de colunas vem de um PR público do GitHub (relato de usuário, não especificação oficial);
  - a demanda se apoia sobretudo em material de fornecedores;
  - não houve entrevistas.
- **Contradições entre arquivos** estão registradas em `PROJECT_STATE.md`.
- **Nome:** "LiveSplit" colide com um timer open-source de speedrun muito conhecido (livesplit.org). Recomendação
  preliminar: avaliar "ShowSplit" com advogado. O nome fica numa única constante, `src/lib/brand.ts`.

## 4. Prototype
Para iniciar:
```bash
npm install
```
```bash
npm run dev
```
Endereço: http://localhost:3000. Clique em "Try the live demo", ou em "Open this statement in the demo" para ir direto
ao extrato com clawback.

**Jornada da demo:**
1. Landing.
2. Demo com as semanas 46 e 47.
3. Overview: cascata, conciliação e itens sem custo.
4. Consignors: alterar a % ou a base e ver o recálculo.
5. Extrato do Marcus: −US$ 39,28 de reembolso tardio, saldo US$ 1.209,81.
6. Exportar CSV e PDF.
7. Import: arquivo quebrado com erros por linha antes de confirmar; reimportação com duplicatas ignoradas; planilha com taxas "Estimated".
8. Lista de acesso antecipado.

**Arquivos de exemplo (sintéticos):** `fixtures/` e `/samples/`, gerados por `scripts/make-fixtures.mjs`.

**Screenshots reais:** `docs/audit/screenshots/` traz desktop e mobile de 7 telas, mais as evidências das auditorias (`audit-*`, `reaudit-*`).

## 5. Agent Execution
| Agente / ferramenta | Responsabilidade | Resultado |
|---|---|---|
| Claude (principal) | Product Lead, arquitetura, motor financeiro, contratos, API, correções das auditorias | entregue |
| 3 agentes de pesquisa | plataforma Whatnot, concorrentes, dores e nome | entregue |
| Agente de síntese | market-intelligence e evidence-register | entregue |
| Estratégia de marketing (`marketing:competitive-brief`) | ICP, posicionamento, preço, validação, brief | entregue |
| Conteúdo (`marketing:campaign-plan`, `content-creation`, `brand-review`) | playbook, roteiros, plano de 7 dias, criativos | entregue |
| Diretor de design (`frontend-design`) | direção "Graded", design system, jornada, storyboard | entregue |
| 2 agentes de frontend (substitutos do Codex) | fundação de UI, app, landing, E2E | entregue |
| 3 auditores (ciclo 1) e 2 reauditores (ciclo 2), todos independentes | auditoria financeira, produto/design/marketing e funcional/técnica/segurança | relatórios em `docs/audit/` |
| `find-skills` | instalado de vercel-labs/skills e usado na descoberta | sem instalações extras necessárias |

**Codex — BLOQUEADO.** O `npx @openai/codex` v0.172.0 instala, mas `codex exec` retorna `401 Unauthorized: Missing
bearer`: não há credencial OpenAI neste container. Não pedi chave paga. Não há evidência de participação do Codex. O
frontend foi construído por agentes Claude a partir de `docs/handoffs/CODEX_HANDOFF.md`, que continua executável pelo Codex.

**Outros bloqueios:** limite de uso da API interrompeu um agente uma vez (retomado); conectores pagos (Ahrefs,
Similarweb, Canva) exigem OAuth e não foram usados, por isso não há volumes de busca.

## 6. Technical Validation (executada por mim após o ciclo 2)
- **`npm run verify`:** typecheck, lint, **83 testes unitários** e build passam.
- **Playwright:** **10/10** (desktop 1440×900 e iPhone 13). Cobre jornada completa, exportações, erros, duplicatas, formulário e screenshots.
- **Auditoria financeira:** recálculo independente em Python bate com o motor ao centavo em todos os números. Os 4 Major
  foram corrigidos, cada um com teste de regressão usando a entrada que falhava. Ficam 6 Minor documentados.
- **Integração e segurança:**
  - XSS e injeção de fórmula CSV neutralizados;
  - nenhum nome de comprador armazenado;
  - CSP e headers ativos;
  - API com limite de corpo por streaming, checagem de Origin e honeypot;
  - `npm audit`: 0 vulnerabilidades;
  - varredura de segredos limpa.
- **Notas por ciclo:**

| Dimensão (peso) | Ciclo 1 | Ciclo 2 |
|---|---|---|
| Produto (20%) | 66 | 74 |
| UI/UX (20%) | 74 | 79 |
| Funcionalidade (25%) | 78 | 86 |
| Arquitetura e segurança (20%) | 80 | 87 |
| Marketing (15%) | 72 | 80 |
| **Ponderada** | ≈ 74 | **≈ 81,5** |

- **Corrigido após a nota do ciclo 2, sem reavaliação:**
  - ressalva "Not final" quando a divisão depende de custos ausentes (N1 técnico);
  - mistura de amostra com dados próprios;
  - layout mobile do Import;
  - textos da landing sem respaldo.

## 7. Financial Overview
- **Custos realizados:** R$ 0. Nenhuma compra, API paga, domínio ou hospedagem.
- **Dependências (todas gratuitas e open source):** Next 16, React 19, Zod, PapaParse, pdf-lib, Tailwind 4,
  Archivo (OFL), Vitest, Playwright e ESLint.
- **Produção (estimativas a verificar):**
  - Vercel Pro ~US$ 20/mês, obrigatório para uso comercial (o plano Hobby não permite);
  - Neon free tier no início;
  - e-mail US$ 0–20/mês;
  - Stripe 2,9% + US$ 0,30, cerca de US$ 0,59 por cobrança de US$ 9,99.
  - Custo marginal por usuário ≈ 0, porque o processamento roda no navegador.
- **Limitações da infraestrutura atual:**
  - dados em localStorage (um dispositivo);
  - lista de espera e eventos em `.data/*.jsonl`, que é efêmero em serverless;
  - rate limit em memória.

## 8. Marketing Readiness
- **Material produzido:** `docs/marketing/` com playbook (Reddit, TikTok, Reels, Shorts e regras a verificar), 10
  ganchos, 5 roteiros de 14–22 s com números reais do motor, plano orgânico de 7 dias e 6 hipóteses de criativos.
- **Experimento:** landing com demo real e lista de acesso antecipado, sem cartão; 13 eventos de funil registrados
  localmente (consulta em `/api/metrics`). Decisão após 300 sessões ou 4 semanas, com metas de julgamento definidas no `VALIDATION_PLAN`.
- **Nada foi publicado**, nenhuma conta foi criada.

## 9. Next Sprint (para virar MVP comercial)
1. Extratos por período semanal, com saldo de abertura e fechamento.
2. Regras de divisão versionadas: mudar a % não deve reprecificar semanas pagas.
3. Validar com **1 CSV real anonimizado** do Whatnot e com 3–5 vendedores consignantes.
4. Decisão de nome e marca; termos do preço de fundador.
5. Neon + Drizzle (`DATA_MODEL.md`), autenticação por magic link, Stripe (com aprovação), Vercel Pro.
6. Rate limit durável, CSP com nonce, HSTS, política de privacidade e termos.
7. Exportar todos os extratos em PDF de uma vez; lembrar o mapeamento de colunas; heurística de reembolso parcial vs total confirmada com dados reais.

**Decisões do proprietário:** nome público; liberar ou não uma credencial OpenAI para o Codex; termos do preço de
fundador; obter um export real anonimizado; aprovar custos de produção.
