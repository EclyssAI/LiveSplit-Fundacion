# Relatório final V2 — LiveSplit (nome de trabalho) — 01/12/2026

## Status: **PARTIAL — `TECHNICALLY_READY_FOR_REAL_DATA_VALIDATION` não atingido formalmente**
- Nota ponderada auditada (ciclo 2, auditores independentes): **≈ 86,0/100**. A meta era 90.
- Nenhum achado **Critical** nem **Major** de integridade financeira em aberto.
  - O último Major (N1, fechamento de período vazio) foi encontrado no ciclo 2 e corrigido depois da nota, com teste de regressão, sem reavaliação.
- A base está tecnicamente pronta para o próximo passo: validar com **um arquivo real anonimizado**.
- O produto **não** foi validado comercialmente nem usado por vendedores reais.

## Antes / depois
| Dimensão (peso) | V1 final | V2 ciclo 1 | **V2 ciclo 2** |
|---|---|---|---|
| Produto (20%) | 74 | 79 | **85** |
| UI/UX (20%) | 79 | 78 | **83** |
| Funcionalidade (25%) | 86 | 84 | **88** |
| Arquitetura e segurança (20%) | 87 | 86 | **88** |
| Marketing e posicionamento (15%) | 80 | 79 | **85** |
| **Ponderada** | ≈ 81,5 | ≈ 81,3 | **≈ 86,0** |

| Capacidade | V1 | V2 |
|---|---|---|
| Fonte de dados | colunas de um PR público (relato de usuário) | contrato oficial: Weekly Orders Report lido via API do help center; Ledger e Seller API rejeitados com motivo |
| Identidade das linhas | impressão digital do conteúdo | Ledger Transaction ID; várias transações do mesmo pedido continuam distintas |
| Moedas | somadas | só USD é somado; outras moedas ficam segregadas e nunca entram nos totais |
| Reembolso por apelação / custo de frete de reembolso | tratados como receita avulsa / como reembolso do item | apelação devolve a participação do consignador; frete fica sempre com o vendedor |
| Mudança de percentual | recalculava semanas já pagas | versões imutáveis, aplicadas pela data do pedido e travadas após o fechamento |
| Extratos | visão de todo o período | ciclo semanal Import → Review → Close → Share → Record payment, com saldo de abertura e de fechamento |
| Extrato fechado | inexistente | snapshot imutável; mudanças posteriores viram uma correção vinculada, lançada uma única vez |
| Custo desconhecido | podia valer $0 silenciosamente | "Unknown" é diferente de $0; fechamento bloqueado e NOT FINAL no painel, na lista, no extrato, no CSV, no PDF e no fluxo de fechamento |
| Testes unitários / E2E | 83 / 10 | **119 / 14** |

## Entregas da missão
| Tarefa | Resultado | Documento |
|---|---|---|
| 01 Contrato de dados | As 4 URLs oficiais foram lidas (help center via API do Zendesk, pois o HTML respondeu 403). O parser foi alinhado e as fixtures regeneradas: Title Case oficial, UPPER_SNAKE, semana 48 de casos de borda, Ledger e API. | `docs/WHATNOT_DATA_CONTRACT.md`, `docs/research/whatnot-official-reports.md` |
| 02 Regras versionadas | `RuleVersion` com id, consignador, %, base, custos considerados, vigência, criação, nota e cadeia de histórico | `docs/SETTLEMENT_RULES.md` §1 |
| 03 Ciclo de fechamento | DRAFT/NEEDS_REVIEW → CLOSED → PARTIALLY_PAID/PAID; saldo carregado; histórico; correções vinculadas | `docs/SETTLEMENT_RULES.md` §2–5 |
| 04 Precisão financeira | Os 12 cenários de regressão exigidos, mais os casos do contrato e todos os achados de auditoria. Auditor independente recalculou tudo em Python a partir só da especificação: 1.892 valores comparados, cenários exigidos idênticos. | `tests/unit/settlement.test.ts`, `docs/audit/FINANCIAL_AUDIT_V2.md` |
| 05 Marca | Shortlist: **ShowSplit** (recomendado), ConsignTab, SettleWeek. Não é parecer jurídico e nenhum rebranding foi aplicado. | `docs/BRAND_SHORTLIST.md` |
| 06 Codex | **Bloqueado** (ver abaixo); o frontend foi feito por agentes Claude como substitutos | `docs/handoffs/CODEX_HANDOFF.md` |
| 07 Dados reais | Mensagem de 86 palavras, passos de exportação e anonimização com pseudônimos consistentes, validação mínima, demo sem call com atribuição `?src=` implementada | `docs/REAL_DATA_ACQUISITION.md` |
| 08 Reauditoria | Dois ciclos com auditores novos a cada ciclo | `docs/audit/REAUDIT_V2*.md` |

## Evidências de teste (executadas por mim no commit final)
- `npm run verify`: typecheck ✓, lint ✓, **119/119** testes unitários ✓, build ✓.
- `npx playwright test --trace off`: **14/14** ✓, em desktop 1440×900 e iPhone 13.
  - Cobre a jornada completa, o loop semanal, o fechamento em lote, o chip de pagamento devido, as exportações, os formatos rejeitados e o formulário.
- Screenshots reais em `docs/audit/screenshots/`:
  - `v2-*` e `v2b-*`: produto;
  - `reaudit-v2-*` e `reaudit-v2c-*`: evidências dos auditores.

## Diff (desde o checkpoint V1 `73b1462`)
- `src/`, `tests/` e `scripts/`: 43 arquivos, +4.727/−580 linhas.
- Núcleo financeiro (`src/core`): 10 arquivos, +1.418/−69.
- Módulo novo: `src/core/settlement.ts`.
- Telas novas: `LoopStepper`, `DraftStatement`, `StatementHistory`, `RuleHistory` e `ThisWeek`.

## Bloqueios e pendências restantes
1. **Nenhum arquivo real validado.** A grafia literal dos cabeçalhos, o sinal das colunas de taxa, o conteúdo de um `Order Refund` e a heurística de reembolso total vs. parcial continuam não verificados. A compatibilidade com a documentação não equivale a validação.
2. **Codex:** a CLI aceita login com a conta ChatGPT do proprietário (`codex login`, ou o fluxo com código de dispositivo). Isso exige o proprietário presente, e este container é efêmero. O comando exato para rodar o Codex no computador do proprietário está no handoff. **Nenhuma participação do Codex** foi declarada.
3. **Nome:** "LiveSplit" conflita com um timer de speedrun open source. ShowSplit é recomendado, mas showsplit.com já está registrado. A decisão é do proprietário e passa por advogado.
4. **Minors ainda abertos:**
   - reembolso aplicado ao primeiro item de pedidos com vários itens (exige confirmação ao fechar);
   - consignador sem tela para editar nome e tag;
   - PDFs fora do estilo "Graded";
   - dados salvos inválidos são descartados com aviso;
   - rate limit em memória.
5. **Antes de qualquer teste público:** Neon para lista de espera e eventos, URL pública, termos do "early access", autenticação e plano Vercel Pro (uso comercial). Tudo isso exige aprovação do proprietário.

## Custos
**Custo realizado: R$ 0.** Nenhuma ferramenta, API, domínio ou hospedagem foi contratada. Nenhuma dependência nova além das já aprovadas no V1.

## Próximo passo recomendado
1. Executar `docs/REAL_DATA_ACQUISITION.md` com 1–3 vendedores voluntários, um arquivo semanal cada.
2. Rodar as 8 verificações descritas lá.
3. Corrigir aliases e sinais conforme o que o arquivo real mostrar.
4. Só então declarar `REAL_DATA_VALIDATED` para o formato.
