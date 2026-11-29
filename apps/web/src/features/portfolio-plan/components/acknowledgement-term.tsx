import type { ComponentProps } from 'react';

import { BookReference } from '@/components/common/book-reference';

type Point = {
  readonly text: string;
  readonly reference?: ComponentProps<typeof BookReference>;
};

/** PLN-07, RF-EDU-02: os cinco pontos, cada um com a página do livro. */
const POINTS: readonly Point[] = [
  {
    text: 'A estratégia pode ficar abaixo do mercado por anos.',
    reference: { pages: '68 e p. 78' },
  },
  {
    text: 'Só cerca de metade das ações escolhidas bate o mercado individualmente.',
    reference: { page: 109 },
  },
  { text: 'Bater o mercado não é o mesmo que ganhar dinheiro.', reference: { note: 24 } },
  { text: 'O compromisso mínimo é de 3 a 5 anos.', reference: { page: 111 } },
  // [Adaptação B3] O livro testou ações dos EUA; a B3 não tem esse histórico.
  { text: 'Os resultados do livro são dos EUA (1988–2009) e não garantem resultados na B3.' },
];

function PointItem({ point }: { readonly point: Point }) {
  return (
    <li className="text-body-md">
      {point.text}
      {point.reference && (
        <>
          {' '}
          <BookReference {...point.reference} />
        </>
      )}
    </li>
  );
}

/** RF-EDU-02: o que o usuário precisa saber antes de seguir a Fórmula Mágica. */
export function AcknowledgementTerm() {
  return (
    <section aria-labelledby="acknowledgement-term-title" className="flex flex-col gap-3">
      <h2 id="acknowledgement-term-title" className="text-title-md">
        Termo de ciência
      </h2>
      <ol className="flex list-decimal flex-col gap-2 pl-6">
        {POINTS.map((point) => (
          <PointItem key={point.text} point={point} />
        ))}
      </ol>
    </section>
  );
}
