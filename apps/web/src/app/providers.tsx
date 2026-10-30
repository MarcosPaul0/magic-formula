import { QueryClientProvider } from '@tanstack/react-query';
import { type ReactNode, useState } from 'react';
import { Toaster } from 'sonner';

import { TooltipProvider } from '@/components/ui/tooltip';
import { createQueryClient } from '@/lib/query-client';

type Props = { readonly children: ReactNode };

/** Os componentes do shadcn com tooltip (sidebar) exigem um TooltipProvider na raiz. */
export function AppProviders({ children }: Props) {
  const [queryClient] = useState(createQueryClient);
  return (
    <QueryClientProvider client={queryClient}>
      <TooltipProvider>{children}</TooltipProvider>
      <Toaster richColors={false} position="top-right" />
    </QueryClientProvider>
  );
}
