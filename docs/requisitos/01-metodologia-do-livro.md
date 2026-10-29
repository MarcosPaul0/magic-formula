# 01 — Metodologia do Livro

Este capítulo resume as regras do livro que o sistema implementa. Cada regra traz a página do PDF `docs/magic-formula.pdf` onde aparece. Os requisitos funcionais ([04](04-requisitos-funcionais.md)) apontam para os IDs `M-xx` daqui.

> Lembrete: `p. N` é a página do arquivo PDF, e `nota N` é a nota de rodapé numerada (as notas ficam nas páginas 135–149).

---

## M-01 — Os dois princípios: preço baixo e negócio bom

| Regra | Trecho do livro | Ref. |
|---|---|---|
| **Rendimento de resultado mais alto é melhor.** É melhor pagar pouco pelo que a empresa lucra | "você prefere ter um rendimento de resultado mais alto em vez de mais baixo; você prefere que o negócio ganhe mais em relação ao preço que você está pagando" | p. 44 |
| **Retorno sobre o capital mais alto é melhor.** É melhor um negócio que lucra muito sobre o capital investido | "você deve preferir um negócio que oferece um alto retorno sobre o capital em vez daquele que rende menos" | p. 45–46 |
| **Combinar os dois** | "comprar bons negócios a preços irrisórios, é o segredo" | p. 47 (resumo do Cap. 5), p. 49–50 |
| Os dois indicadores usam **dados passados**, sem previsões | "não vamos fazer nenhuma previsão. Em vez disso, vamos somente verificar o que aconteceu no ano passado" | p. 45 |

## M-02 — Como montar o ranking

| Regra | Ref. |
|---|---|
| Parte-se de um universo das maiores empresas negociadas em bolsa (3.500 no estudo americano) | p. 51 |
| Classificam-se as empresas de 1 a N pelo **retorno sobre o capital**. A de maior retorno fica em 1º lugar | p. 51 |
| Classificam-se as mesmas empresas de 1 a N pelo **rendimento de resultado**. A de maior rendimento fica em 1º lugar | p. 51 |
| **Soma-se as duas posições.** Exemplo: 232º em ROC + 153º em EY = 385 pontos. Quanto **menor** a soma, melhor | p. 51, nota 13 (p. 139) |
| Ser excelente nos dois critérios é melhor do que ser o primeiro em um só | p. 52 |
| Empresa com prejuízo tende a ficar em último lugar em ROC | p. 51 |

## M-03 — Definição técnica dos indicadores (Apêndice)

| Indicador | Fórmula do livro | Ref. |
|---|---|---|
| **Retorno sobre o capital (ROC)** | `EBIT / (Capital de giro líquido + Ativos fixos líquidos)` | p. 123 |
| Por que EBIT e não lucro líquido | Elimina as distorções de alavancagem e de alíquotas de imposto diferentes | p. 123 |
| Capital de giro líquido | Inclui recebíveis e estoques. **Exclui caixa excedente.** Fornecedores reduzem o capital necessário. **Dívida de curto prazo com juros é excluída do passivo circulante** | p. 123–124 |
| Ativos fixos líquidos | Imóveis, fábricas e equipamentos pelo valor líquido de depreciação | p. 124 |
| **Intangíveis e ágio (goodwill) ficam fora** | "os ativos intangíveis, especialmente as vantagens econômicas, foram excluídos dos cálculos do capital tangível empregado" | p. 124 (Nota) |
| **Rendimento de resultado (EY)** | `EBIT / Valor da Empresa (EV)` | p. 124 |
| Valor da empresa | `Valor de mercado do patrimônio (incluindo ações preferenciais) + Dívida líquida remunerada` | p. 124, nota 50 (p. 148) |
| Por que EV e não P/L | O P/L se distorce com dívida e impostos, e o EBIT/EV não. O exemplo das Companhias A e B mostra isso | p. 125–126 |
| **Período dos dados** | Lucro dos **últimos 12 meses**, **balanço mais recente**, **preço de fechamento mais recente** | nota 48 (p. 148) |
| Depreciação ≈ manutenção | Supõe-se que a depreciação e amortização equivalem ao investimento de manutenção, ou seja, EBITDA − Capex de manutenção ≈ EBIT | nota 49 (p. 148) |

## M-04 — Universo e exclusões

| Regra | Ref. |
|---|---|
| Excluir **empresas financeiras** (bancos, seguradoras, fundos) | p. 105; nota 12 (p. 139); nota 48 (p. 148) |
| Excluir **serviços de utilidade pública** (*utilities*) | p. 105; nota 12; nota 48 |
| Excluir **empresas estrangeiras** (ADRs nos EUA; **BDRs** no Brasil) | p. 105; nota 47 (p. 147) |
| Excluir empresas sem dados confiáveis, atualizados e completos | nota 48 (p. 148) |
| Excluir ações de **liquidez limitada** | nota 48 (p. 148) |
| Definir um **tamanho mínimo** (valor de mercado acima de US$ 50 mi, 100 mi, 200 mi ou 1 bi). Para a maioria das pessoas, de 50 a 100 milhões basta | p. 55–56, p. 103–104 (Passo 2) |
| A fórmula funciona com empresas grandes e pequenas | p. 56–57, p. 60 (resumo) |
| Lista de empresas listadas na B3 (nota do tradutor) | nota 11 (p. 139) |
| Evitar dados "incomuns": P/L ≤ 5 pode indicar dado atípico. **Eliminar empresas que divulgaram resultados na última semana** | p. 105 |

## M-05 — Regras da carteira

| Regra | Ref. |
|---|---|
| Manter **de 20 a 30 ações** ao mesmo tempo, porque a fórmula funciona "com médias" | p. 102 |
| O estudo usou cerca de **30 ações**, cada uma mantida por **1 ano** | p. 50, p. 58, p. 102 |
| **Não comprar tudo de uma vez.** No primeiro ano, adicionar **5 a 7 ações a cada poucos meses** | p. 103 |
| **Passo 4:** comprar de 5 a 7 das mais bem classificadas, investindo **20% a 33%** do capital do primeiro ano | p. 104 |
| **Passo 5:** repetir o Passo 4 **a cada 2 ou 3 meses** até investir tudo. Em 9 ou 10 meses chega-se a 20–30 ações (por exemplo, 7 ações a cada 3 meses ou 5–6 a cada 2 meses) | p. 104 |
| **Passo 6:** **vender cada ação depois de 1 ano** e repor com novas ações da fórmula até voltar ao mesmo número | p. 104 |
| Ajuste fiscal (EUA): vender as perdedoras alguns dias **antes** de 1 ano e as vencedoras 1 ou 2 dias **depois** | p. 102, p. 104 |
| **No Brasil esse ajuste não traz vantagem**: a alíquota é de 15% (20% em day trade) sem redução por prazo. Há isenção para vendas de até R$ 20 mil por mês, e as perdas compensam ganhos | nota 43 (p. 147) |
| **Passo 7:** manter o processo por **no mínimo 3 a 5 anos**, sejam quais forem os resultados | p. 104 |
| Comprar as 30 seguintes do ranking também funciona bem: a fórmula "funciona em ordem" | p. 59–60 |
| A diversificação de 20 a 30 ações é o plano certo para quem não analisa empresas individualmente | nota 42 (p. 147) |
| **Não escolher a dedo** dentro da lista: a maioria das ações da lista está "desfavorecida" por algum motivo | p. 109–110 |
| Pensar como uma **seguradora**: não se sabe quais ações vão bater o mercado, só que, na média, a carteira o fará | p. 110 |
| Dinheiro que será necessário nos próximos anos deve ficar fora da bolsa | nota 31 (p. 145) |

## M-06 — Opção alternativa (sem o site oficial)

| Regra | Ref. |
|---|---|
| Usar **ROA ≥ 25%** como substituto do ROC (ou ROE, segundo a nota 45) | p. 105; nota 45 (p. 147) |
| Entre as empresas de ROA alto, preferir o **menor P/L** como substituto do EY | p. 105 |
| Excluir financeiras, utilities, estrangeiras, P/L ≤ 5 e quem divulgou resultado na última semana | p. 105 |
| Depois disso, seguir os Passos 4 a 8 | p. 105 |
| Sites brasileiros que listam ROA e P/L: Fundamentus, Guiainvest | nota 44 (p. 147) |

## M-07 — Expectativas, risco e comportamento

| Fato | Ref. |
|---|---|
| Resultado nos EUA de 1988 a 2004: **30,8% ao ano** contra 12,3% do mercado (Tabela 6.1) | p. 50, p. 53 |
| Entre as mil maiores empresas: **22,9% ao ano** (Tabela 7.1) | p. 56–57 |
| **Decis em ordem**: o Grupo 1 bate o Grupo 2, que bate o Grupo 3, e assim até o 10 (Tabelas 7.2 e A.2) | p. 58–59, p. 116–117 |
| Em 1 de cada 6 períodos de 2 anos, a fórmula ficou **abaixo** do mercado | p. 78 |
| Em janelas de 3 anos, bateu o mercado em 95% dos casos e **nunca perdeu dinheiro** no período testado | p. 78 |
| Mesmo assim, **haverá períodos de perda** no futuro | nota 24 (p. 143) |
| Risco = (1) chance de perder dinheiro no longo prazo e (2) chance de ficar abaixo de alternativas no longo prazo | p. 79 |
| Horizonte mínimo de **3 a 5 anos**. O ideal é de 5 a 20 anos | p. 79–80 |
| A fórmula **costuma não funcionar por vários anos seguidos**, e a maioria dos investidores desiste | p. 68 (resumo do Cap. 8) |
| Só **50% a 60%** das ações da lista batem o mercado individualmente | p. 109 |
| **Bater o mercado não é o mesmo que ganhar dinheiro**: se a bolsa cai 40%, a carteira também pode cair | p. 111 |
| Entre 1999 e 2009 houve 34 meses mais 13 meses de desempenho inferior ao S&P | p. 115 |
| A carteira capturou 95% das quedas e 140% das altas do mercado | p. 119 |
| No curto prazo o "sr. Mercado" é emocional. No longo prazo, precifica pelo valor | p. 80, p. 83 |
| Acompanhar o desempenho todo dia, mês ou trimestre **pode atrapalhar** e levar a decisões impulsivas | p. 120 |
| A dificuldade prática está em "muitas compras a serem feitas, ações a serem acompanhadas, momentos de agir a serem lembrados e registros a serem mantidos". **É exatamente isso que o sistema deve automatizar** | p. 120 |
| A lógica é universal e deve funcionar fora dos EUA, mas não houve teste próprio | p. 119–120 |

## M-08 — Metodologia do estudo (para o backtest)

| Fato | Ref. |
|---|---|
| Base "Point in Time": usa apenas a informação **conhecida na data** de cada compra | nota 10 (p. 139) |
| Retornos anuais em **janelas móveis mensais** (jan→jan, fev→fev…): 193 períodos | nota 17 (p. 141), nota 19 (p. 143) |
| Carteiras **refeitas a cada mês** e mantidas por 1 ano | p. 59; nota 59 (p. 149) |
| Média de mercado **igualmente ponderada** do universo | p. 53 (nota da Tabela 6.1) |
| Decis: universo dividido em 10 grupos iguais pelo ranking, cada um mantido por 1 ano | p. 58–59 |
