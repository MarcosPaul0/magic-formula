import { Tooltip, TooltipContent, TooltipTrigger } from '@/components/ui/tooltip';

const BOOK_TITLE = 'A Fórmula Mágica, de Joel Greenblatt';

/** `page` para uma página só; `pages` para faixas, como "45–46 e p. 123". */
type Props = { readonly page: number } | { readonly pages: string };

function pagesOf(props: Props): string {
  return 'page' in props ? String(props.page) : props.pages;
}

/** RF-EDU-01: "Livro, p. N", com o nome do livro no tooltip. */
export function BookReference(props: Props) {
  const pages = pagesOf(props);
  return (
    <Tooltip>
      <TooltipTrigger
        type="button"
        className="text-caption text-muted-foreground underline decoration-dotted underline-offset-4"
      >
        {`Livro, p. ${pages}`}
      </TooltipTrigger>
      <TooltipContent>{`${BOOK_TITLE}, p. ${pages}`}</TooltipContent>
    </Tooltip>
  );
}
