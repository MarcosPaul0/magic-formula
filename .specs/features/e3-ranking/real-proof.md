# Prova com dados reais da E3 (T29)

Gerada por `pnpm --filter api proof:ranking` sobre uma cópia temporária de `data/app.db`, apagada ao final. `data/` não foi alterada. Na cópia, o cadastro e o FCA de `data/raw` são reimportados como na prova da E2 (AD-009). Data-base 2026-10-30, parâmetros padrão, cálculo por `POST /api/v1/ranking-snapshots`.

## PER-01: PASSOU

| Chamada | Status | Tempo (ms) | Snapshot | Hash de conteúdo |
|---|---|---|---|---|
| 1ª | 201 | 2669 | `0a3be879-7e81-4dc6-a94d-e882875bbc3d` | `064bdfa7ea728c33e9d76c080a59f2c199d7e47feac91e3bb5fe9c13077a4490` |
| 2ª | 200 | 2337 | `0a3be879-7e81-4dc6-a94d-e882875bbc3d` | `064bdfa7ea728c33e9d76c080a59f2c199d7e47feac91e3bb5fe9c13077a4490` |

Limite da RNF-DES-01: 5000 ms por chamada. A 2ª chamada reaproveitou o snapshot da 1ª (SNP-05).

Tamanho do universo: **109**. Linhas com `ebit_negativo`: 5. Versão do algoritmo: 1.0.0.

## Top 30

| Posição | Ticker | Empresa | ROC | EY | Pontuação | Marcações |
|---|---|---|---|---|---|---|
| 1 | JHSF3 | JHSF PARTICIPAÇÕES SA | 67.43% | 32.38% | 13 | - |
| 2 | RIAA3 | GUARARAPES CONFECÇÕES SA | 42.84% | 55.50% | 20 | - |
| 3 | TEND3 | CONSTRUTORA TENDA S/A | 41.00% | 48.91% | 23 | quantidade_acoes_inferida |
| 4 | VTRU3 | VITRU EDUCAÇÃO S.A. | 104.70% | 22.77% | 25 | - |
| 5 | CSED3 | CRUZEIRO DO SUL EDUCACIONAL S.A. | 41.54% | 28.10% | 27 | - |
| 6 | CURY3 | CURY CONSTRUTORA E INCORPORADORA S.A. | 431.41% | 18.94% | 28 | - |
| 7 | MDNE3 | MOURA DUBEUX ENGENHARIA S/A | 39.14% | 29.76% | 29 | - |
| 8 | VLID3 | VALID SOLUÇÕES S.A. | 44.81% | 24.06% | 30 | - |
| 9 | SEER3 | SER EDUCACIONAL S.A. | 37.80% | 27.66% | 34 | - |
| 10 | BEEF3 | MINERVA S/A | 44.06% | 23.03% | 34 | - |
| 11 | LEVE3 | MAHLE METAL LEVE S.A. | 60.29% | 18.19% | 39 | - |
| 12 | DIRR3 | DIRECIONAL ENGENHARIA SA | 33.46% | 24.34% | 44 | - |
| 13 | ECOR3 | ECORODOVIAS INFRAESTRUTURA E LOGÍSTICA S.A. | 529.92% | 15.29% | 44 | quantidade_acoes_inferida |
| 14 | CEAB3 | C&A MODAS S.A. | 26.83% | 45.23% | 45 | - |
| 15 | GGPS3 | GPS PARTICIPAÇÕES E EMPREENDIMENTOS S/A | 58.49% | 17.37% | 45 | - |
| 16 | POMO4 | MARCOPOLO SA | 33.92% | 20.89% | 50 | - |
| 17 | MGLU3 | MAGAZINE LUIZA SA | 28.11% | 24.66% | 53 | preco_estimado |
| 18 | CMIN3 | CSN MINERAÇÃO S.A. | 39.99% | 17.02% | 56 | - |
| 19 | AZUL3 | AZUL S.A. | 35.11% | 17.98% | 58 | quantidade_acoes_suspeita |
| 20 | MATD3 | HOSPITAL MATER DEI S.A. | 30.91% | 18.43% | 59 | - |
| 21 | TGMA3 | TEGMA GESTÃO LOGÍSTICA SA | 49.87% | 14.84% | 60 | - |
| 22 | UGPA3 | ULTRAPAR PARTICIPAÇÕES SA | 39.83% | 16.53% | 61 | - |
| 23 | PGMN3 | EMPREENDIMENTOS PAGUE MENOS SA | 19.19% | 29.26% | 62 | - |
| 24 | VBBR3 | VIBRA ENERGIA S/A | 35.38% | 17.01% | 62 | quantidade_acoes_inferida |
| 25 | RDOR3 | REDE D'OR SÃO LUIZ S.A. | 52.41% | 14.36% | 63 | - |
| 26 | MOTV3 | MOTIVA INFRAESTRUTURA DE MOBILIDADE S.A. | 311.15% | 13.01% | 63 | resultado_recente |
| 27 | LREN3 | LOJAS RENNER SA | 21.28% | 23.85% | 67 | quantidade_acoes_inferida |
| 28 | HAPV3 | HAPVIDA PARTICIPAÇÕES E INVESTIMENTOS S.A. | 23.78% | 22.00% | 67 | - |
| 29 | COGN3 | COGNA EDUCAÇÃO S.A. | 29.37% | 17.40% | 69 | - |
| 30 | CYRE3 | CYRELA BRAZIL REALTY S.A.EMPREEND E PART | 24.48% | 19.18% | 70 | quantidade_acoes_inferida |
