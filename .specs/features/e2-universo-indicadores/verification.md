# E2 — Universo e indicadores verification

**Verdict**: FAIL
**Mutations**: 5 - probed C2, C97, C40, C21, C5 (4 killed, 1 not)
**Proofs**: `proofs.md` at 3a59db4
**Verifier**: independent sub-agent (author != verifier)

## Findings

| Finding | Evidence | Fix | Closed |
| --- | --- | --- | --- |
| Ações PN em tesouraria podem deixar de ser descontadas do valor de mercado sem nenhum teste falhar (IND-09) | mutation `preferred treasury` não morta em `prisma-fundamentals.reader.ts:64`; os testes usam `preferredTreasury: '0'`, e C21 só prova `market-cap.calculator`, que não toca a tesouraria | testar no caminho real com tesouraria ON e PN diferentes de zero e nomear esse teste com IND-09 | |
| `resultado_recente` não marca a empresa que acabou de divulgar quando a versão vigente está sem linhas (UNI-18 com PIT-03) | dado real, data-base 2026-07-30: VALE3 tem v1 e v2 entregues nesse dia, sem linhas; a API responde `versao_vigente_sem_linhas`, `daysSinceResults` 93, `isPurchaseBlocked` falso e nenhum `resultado_recente`. PIT-03 chama a versão sem linhas de vigente, e UNI-18 mede a partir da vigente. Causa: `statementOf` devolve o `receivedAt` da demonstração de reserva | devolver à parte o `receivedAt` da versão vigente e usá-lo em UNI-18 e UNI-19, com teste no caminho real | |
| Cadastro, FCA e setor não são point-in-time: em data-base passada, o estado de hoje decide U1, U2, U4 e U9, contra o Problem Statement ("só dados já públicos naquela data") | `fca-ticker.parser.ts:71` faz `isActive = Data_Fim_Negociacao === ''`, e `market_data_ticker_listing` não guarda datas. NGRD3 tem cotações até 2026-07-13 (FCA: fim em 2026-05-28), mas não aparece em nenhuma empresa da resposta com data-base 2026-04-30. A causa exata de NGRD3 não foi isolada. Cotações e demonstrações não vazam | pedir a decisão do usuário: guardar as datas do FCA e comparar com `asOf`, ou registrar a limitação em um AD e no doc 03 antes da E3 e do backtest da E6 | |
| `real-proof.md` omite OBTC3 da lista de EY negativo | a resposta de 2026-10-30 tem 6 elegíveis com EBIT LTM ≤ 0: AGRO3, JALL3, LWSA3, OBTC3, TUPY3 e USIM5. OBTC3 tem EBIT de −R$ 1,07 bi e ROC −1448,61, e o relatório cita 5 | incluir OBTC3 e citar o ROC | |
| `real-proof.md` e a prova descrevem a reimportação como antes de UNI-25 | a seção "Reimportação fora da prova" diz que o mesmo cadastro é ignorado (`SKIPPED`) e o comentário de `reimport` em `real-universe-proof.ts` diz que o hash pularia o arquivo; `hasSucceededWithHash` agora compara também `parserVersion`, e o parser está em `cvm-company@2` | reescrever a seção e o comentário conforme UNI-25 | |
| Os textos dos 12 motivos estão duplicados e nada os mantém iguais | `TEXT_WITHOUT_COMPANIES` em `reason-options.ts` copia `EXCLUSION_REASON_TEXTS` do domínio; `reason-options.test.ts` confere só um texto, escrito à mão | ter uma única fonte, por exemplo a API devolvendo o catálogo de motivos ou `@mf/contracts` | |
| A lista de excluídas fica em uma página inexistente quando encolhe sem desmontar | teste descartável: 120 empresas, página 3, nova lista com 10 mostra `Página 3 de 1` e tabela vazia. Acontece ao trocar para uma data-base já em cache, porque o filtro e a página continuam | limitar a página ao total ou reiniciar página ao mudar a lista, com teste | |
| C91 e C90 são mais frouxas que o critério | C91 faz grep de 2 dos 15 itens de DOC-02 (RF-UNI-01 e RF-CFG-01); C90 procura três termos e não confere a seção nem a marca `[Adaptação B3]` de DOC-01. A leitura dos documentos não achou erro neles | fazer a prova cobrir todos os IDs e as marcas por seção | |
| C40 não prova o que UNI-11 fixa | o filtro seleciona `liquidity.calculator.spec.ts`, mas a média com zero nos pregões sem negócio está no reader. O teste que matou a mutation fica em `fundamentals-reader.int-spec.ts:211`, sem o ID, então C40 passaria sem ele | marcar esse teste com UNI-11 e incluí-lo na prova de C40 | |
| C87 e C88 passam como `Walked` com "preenchido pelo usuário", mas nada foi preenchido | `conferencia-10-empresas.md` está em "Aguardando o preenchimento", com a coluna da B3 vazia e a tabela do ENET em branco. C89 e `07-rastreabilidade.md` estão certos: a E2 segue aberta | manter C88 pendente até o preenchimento, ou separar "coluna existe" de "coluna preenchida" | |
| A conferência depende de uma escala escolhida à mão e de um comando que só funciona em uma pasta | `recalcula.py` usa só biblioteca padrão e não lê o app nem o banco, mas `ACOES_EM_MILHARES` fixa ABEV3, VALE3 e EMBJ3, então a diferença 0 nessas três não prova AD-005, e o relatório diz que lê "só os arquivos oficiais". O passo 4 usa caminhos relativos a `.specs/features/e2-universo-indicadores/` sem dizer isso. `calcula-diferencas.py` aprovou e recusou certo nos valores testados | declarar no relatório que a escala é premissa manual e que só a B3 a prova; escrever no passo 4 o caminho a partir da raiz | |
| `.binding.ts` é um padrão novo sem ADR e sem lugar nas convenções | `market-data-fundamentals.binding.ts` reexporta `MarketDataModule` e o provider para contornar a regra de importação; `folder-structure.md` põe os port bindings em `<context>.module.ts`, e não há ADR além de `0001` | registrar um ADR e atualizar `folder-structure.md` e `patterns.md`, ou mudar a regra | |

## Probed without a finding

- **Point-in-time:** `previous share count`, a DFP e o ITR anterior de `ebitTtm` e as cotações respeitam `asOf`; as duas mutations nesses filtros morreram. A correção por prefixo só enxerga cotações até `asOf`.
- **Exemplos próprios:** salto de 2,99× e 1/2,99, VM/PL de exatamente 0,03 e 0,0299, PL zero, `recentResultsDays` 0, universo vazio, janela 1,5 e 253, liquidez −0,01 e setor repetido se comportaram como a spec pede.
- **Reprodução:** `proof:universe` repetiu 109 elegíveis e 414 excluídas, mudando só os tempos. `recalcula.py` regenerou o relatório com 0 divergências.
- **Tipos e camadas:** nenhum `any`, `!` ou `@ts-ignore` no código de produção do diff, nenhum `number` para dinheiro no domínio e nenhuma regra de exclusão na web. Os `as` encontrados estão em shadcn gerado, no script de prova e em testes.

**Nota do Verifier:** uma busca por `Walked` mostrou por engano uma linha de `## Handoff` em `tasks.md` (linha 1283), que descreve o percurso de tela. Nenhum achado usa essa linha.
