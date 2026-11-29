# Prova com as fontes reais (T44)

Executada em 2026-10-30 com `apps/api/scripts/real-import-proof.ts`, num banco e numa pasta temporários, apagados ao final. `data/` não foi tocada.

## Atualização completa (END-02): `SUCCEEDED` em 103 s

| Fonte | Primeira execução | Registros | Repetição |
|---|---|---|---|
| `cad_cia_aberta.csv` | SUCCEEDED | 495 | NOT_MODIFIED |
| `fca_cia_aberta_2026.zip` | SUCCEEDED | 469 | NOT_MODIFIED |
| `itr_cia_aberta_2026.zip` | SUCCEEDED | 1354 | NOT_MODIFIED |
| `dfp_cia_aberta_2026.zip` | SUCCEEDED | 9 | NOT_MODIFIED |
| `itr_cia_aberta_2025.zip` | SUCCEEDED | 2263 | NOT_MODIFIED |
| `dfp_cia_aberta_2025.zip` | SUCCEEDED | 759 | NOT_MODIFIED |
| `itr_cia_aberta_2024.zip` | SUCCEEDED | 2448 | NOT_MODIFIED |
| `dfp_cia_aberta_2024.zip` | SUCCEEDED | 872 | NOT_MODIFIED |
| `COTAHIST_A2026.ZIP` | SUCCEEDED | 67175 | NOT_MODIFIED |
| `sgs-12-cdi.json` | SUCCEEDED | 712 | NOT_MODIFIED |

A repetição levou 7 s.

## Valores do DoD

| Valor | Lido | Esperado |
|---|---|---|
| WEGE3 em 2026-10-27, fechamento | 46.16 | 46.16 |
| WEGE3 em 2026-10-27, volume | 1003920441 | 1003920441 |
| WEG, conta 3.05, 2026-01-01 a 2026-06-30, consolidada, LATEST | 3805395000 | 3805395000 |

## Linhas por tabela (iguais depois da repetição)

| Tabela | Linhas |
|---|---|
| `market_data_company` | 495 |
| `market_data_ticker_listing` | 469 |
| `market_data_financial_statement` | 7705 |
| `market_data_statement_line` | 208424 |
| `market_data_share_count` | 6918 |
| `market_data_daily_quote` | 67175 |
| `market_data_benchmark_point` | 712 |
| `market_data_sector_classification` | 0 |

Os grupos de `ALL_UPDATE_SOURCE_GROUPS` não baixam a classificação setorial nem o Ibovespa, que entram por envio manual. Por isso a tabela setorial fica vazia e os 712 pontos são todos do CDI. Esses dois arquivos não foram exercitados contra a fonte nesta prova.

## Desempenho (PERF-01): ITR 2026 em banco vazio

| Medida | Resultado | Limite |
|---|---|---|
| Tempo total, com migrations | 11,5 s | 3 min |
| Tempo da importação | 10,0 s | - |
| Pico de memória (RSS) | 382 MiB | 1,5 GB |

`/usr/bin/time` não existe nesta máquina. O tempo e o pico vieram de um invólucro em Python com `time.time()` e `resource.getrusage(RUSAGE_CHILDREN).ru_maxrss`, que é o mesmo dado do `/usr/bin/time -v`.

## Defeitos que só os dados reais mostraram

Na primeira execução, COTAHIST falhou e a repetição do CDI também. Os dois foram corrigidos com teste:

- `f0fe050`: 1 dos 3.349.338 registros `01` do COTAHIST anual (`FR0T5L`, 2026-10-22, `FROTA OCEÂNIPNA*`) traz o nome em UTF-8 dentro do arquivo Latin-1 e parecia ter 246 caracteres. Agora o registro fora do tamanho é relido como UTF-8, e REL-05 continua valendo para os demais.
- `6f5d856`: o SGS responde HTTP 400 a `dataInicial` igual a `dataFinal`, o que acontecia na repetição do mesmo dia. Agora um dia sozinho fica para a próxima execução, que parte do último ponto.

Nenhuma linha real mantida trouxe `QT_ACAO_*` ou `VL_CONTA` em branco.

## Como repetir

`pnpm --filter api proof:real`

## Repetição depois das correções da verificação (2026-10-31)

A prova foi repetida em `c9508ab`, com a checagem de CRC-32 nos ZIPs reais. Foram duas rodadas.

- **Rodada 1:** a primeira carga não foi registrada na saída guardada. Na repetição, o CDI falhou com `Layout do arquivo sgs-12-cdi.json mudou: campo corpo JSON inválido`, e as outras 9 fontes voltaram `NOT_MODIFIED`. A base manteve os 712 pontos de CDI. O corpo da resposta não foi guardado, então a causa não foi confirmada. O SGS respondeu normalmente em todas as chamadas refeitas à mão logo depois, com 200 ou 404.
- **Rodada 2:** 10 fontes `SUCCEEDED` em 109 s e repetição em 7 s, sem fonte em falha e com contagens iguais (`Idempotente: true`). WEGE3 em 27/10/2026 = 46.16, volume 1003920441, WEG 3.05 = 3805395000.

A falha da rodada 1 é tratada como resposta transitória não confirmada do SGS: a fonte fica `FAILED`, as demais seguem e a execução seguinte tenta de novo. A mensagem culpa o layout, o que pode enganar nesse caso.
