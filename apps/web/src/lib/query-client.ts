import { MutationCache, QueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';

declare module '@tanstack/react-query' {
  interface Register {
    mutationMeta: {
      /** A própria tela mostra o erro, como na linha de prévia de um arquivo recusado. */
      readonly isErrorShownOnScreen?: boolean;
    };
  }
}

/** frontend-react.md: erro de API em toast, com o `detail` em pt-BR. */
export function createQueryClient(): QueryClient {
  return new QueryClient({
    defaultOptions: {
      // API local: errar logo é melhor que deixar a tela carregando; a tela oferece nova tentativa.
      queries: { retry: false, refetchOnWindowFocus: false },
    },
    mutationCache: new MutationCache({
      onError: (error, _variables, _context, mutation) => {
        if (!mutation.meta?.isErrorShownOnScreen) toast.error(error.message);
      },
    }),
  });
}
