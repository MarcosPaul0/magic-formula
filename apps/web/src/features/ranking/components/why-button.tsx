import { useRef } from 'react';

import { BookReference } from '@/components/common/book-reference';
import { Button } from '@/components/ui/button';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';

export type WhyTopic =
  | 'returnOnCapital'
  | 'earningsYield'
  | 'combinedRank'
  | 'finalPosition'
  | 'topRanked'
  | 'negativeEbit';

type Explanation = { readonly label: string; readonly text: string; readonly pages: string };

/** RF-EDU-01; as páginas são as da tabela de assumptions da E3. */
const EXPLANATIONS: Readonly<Record<WhyTopic, Explanation>> = {
  returnOnCapital: {
    label: 'ROC',
    text: 'Quanto a empresa lucra (EBIT) sobre o capital tangível que usa para operar. Quanto maior, melhor o negócio.',
    pages: '45–46 e p. 123',
  },
  earningsYield: {
    label: 'EY',
    text: 'Quanto a empresa lucra (EBIT) em relação ao valor da empresa (EV). Quanto maior, mais barata ela está.',
    pages: '124',
  },
  combinedRank: {
    label: 'Pontuação',
    text: 'Soma da posição no ROC com a posição no EY. Quanto menor, melhor a combinação de negócio bom com preço baixo.',
    pages: '51–52',
  },
  finalPosition: {
    label: 'Posição',
    text: 'Ordem pela pontuação, da menor para a maior. No empate vence o maior EY, depois o maior ROC e, por fim, o ticker.',
    pages: '51–52',
  },
  topRanked: {
    label: 'Top 30',
    text: 'As 30 primeiras posições sem EBIT negativo. O livro sugere uma carteira de 20 a 30 ações.',
    pages: '102',
  },
  negativeEbit: {
    label: 'Não elegível para compra',
    text: 'A empresa teve EBIT zero ou negativo nos últimos 12 meses. Ela continua no ranking, mas não entra no Top 30 nem é recomendada para compra.',
    pages: '51',
  },
};

type Props = { readonly topic: WhyTopic };

/** EDU-01 e EDU-03: o Popover do Radix abre com Enter ou espaço e fecha com Esc. */
export function WhyButton({ topic }: Props) {
  const explanation = EXPLANATIONS[topic];
  const contentRef = useRef<HTMLDivElement>(null);
  return (
    <Popover>
      <PopoverTrigger asChild>
        <Button variant="link" size="xs" aria-label={`Por quê? ${explanation.label}`}>
          Por quê?
        </Button>
      </PopoverTrigger>
      <PopoverContent
        ref={contentRef}
        tabIndex={-1}
        aria-label={explanation.label}
        className="text-body-sm font-normal"
        onOpenAutoFocus={(event) => {
          // O foco vai para a explicação, não para o BookReference: focado, ele abriria o
          // tooltip, e o primeiro Esc fecharia o tooltip em vez da explicação.
          event.preventDefault();
          contentRef.current?.focus();
        }}
      >
        <p className="text-title-sm">{explanation.label}</p>
        <p>{explanation.text}</p>
        <BookReference pages={explanation.pages} />
      </PopoverContent>
    </Popover>
  );
}
