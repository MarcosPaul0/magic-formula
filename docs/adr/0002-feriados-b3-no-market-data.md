# ADR-0002 — Feriados da B3 no `market-data`

- **Status:** Aceito
- **Data:** 16/11/2026
- **Requisitos relacionados:** RF-CFG-02, RF-CAR-02, RF-REV-01
- **Decisão registrada:** AD-014 (`.specs/STATE.md`)
- **Altera:** a tabela de contextos e o mapa de contextos em [`ddd.md`](../../.claude/rules/ddd.md) e [`AGENTS.md`](../../AGENTS.md)

## Contexto

O calendário de feriados da B3 (RF-CFG-02) estava no contexto `review-calendar`. A E4a precisa dele antes: as datas dos lotes do `portfolio` caem no próximo dia útil da B3 (03 §4.2), e AD-013 trouxe RF-CFG-02 para a E4a.

Com os feriados no `review-calendar`, o `portfolio` passaria a depender dele. Na E4b, porém, o `review-calendar` reage aos eventos do `portfolio` (`TrancheScheduled`, `PurchaseConfirmed`, `PositionSold`). Isso forma um ciclo, e `ddd.md` proíbe que um contexto reaja a eventos de um contexto que depende dele.

O `market-data` já é upstream de todos os contextos e guarda os dados de mercado, como as cotações, que só existem em dias de pregão.

## Decisão

Os feriados da B3 pertencem ao `market-data`.

- A tabela `market_data_b3_holiday` guarda a data (`AAAA-MM-DD`) e a descrição. A migração já carrega os feriados de 2026 e 2027.
- O usuário inclui e remove feriados pela API (`/api/v1/b3-holidays`) e pela seção "Feriados B3" de `/configuracoes`.
- A `MarketDataFacade` expõe `holidaysBetween(from, to)`, que devolve as datas e os anos com algum feriado cadastrado.
- O `portfolio` (E4a) e o `review-calendar` (E4b) leem os dias úteis por uma porta própria e um adapter (ACL) que chama a facade. Cada um monta o seu `BusinessDayCalendar` no domínio.
- O `review-calendar` fica com os eventos de revisão, a próxima ação e as janelas de atualização.

## Alternativas consideradas

| Alternativa | Por que não |
|---|---|
| Feriados no `review-calendar` | O `portfolio` dependeria do `review-calendar`, que reage a eventos do `portfolio`: ciclo proibido em `ddd.md` |
| Feriados no `portfolio` | Calendário de mercado dentro do contexto do plano; o `review-calendar` passaria a depender do `portfolio` |

## Consequências

- **Positivas:**
  - Não há ciclo entre contextos. O fluxo continua de `market-data` para os demais.
  - Um só lugar para editar os feriados, usado pelo plano e pelo calendário de revisão.
- **Negativas:**
  - O mapa de contextos original muda: o `market-data` passa a fornecer dias úteis ao `portfolio` e ao `review-calendar`.
  - A lista de feriados é digitada à mão. O usuário confere com o calendário oficial da B3 e cadastra os anos seguintes.
