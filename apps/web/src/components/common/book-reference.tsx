import { Tooltip, TooltipContent, TooltipTrigger } from '@/components/ui/tooltip';

const BOOK_TITLE = 'A Fórmula Mágica, de Joel Greenblatt';

/**
 * `page` para uma página só; `pages` para faixas, como "45–46 e p. 123"; `note` para uma nota do
 * livro, como a nota 24.
 */
type Props = { readonly page: number } | { readonly pages: string } | { readonly note: number };

function locationOf(props: Props): string {
  if ('note' in props) return `nota ${String(props.note)}`;
  return `p. ${'page' in props ? String(props.page) : props.pages}`;
}

/** RF-EDU-01: "Livro, p. N" (ou "Livro, nota N"), com o nome do livro no tooltip. */
export function BookReference(props: Props) {
  const location = locationOf(props);
  return (
    <Tooltip>
      <TooltipTrigger
        type="button"
        className="text-caption text-muted-foreground underline decoration-dotted underline-offset-4"
      >
        {`Livro, ${location}`}
      </TooltipTrigger>
      <TooltipContent>{`${BOOK_TITLE}, ${location}`}</TooltipContent>
    </Tooltip>
  );
}
