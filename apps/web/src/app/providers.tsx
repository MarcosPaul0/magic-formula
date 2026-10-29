import type { ReactNode } from 'react';

import { TooltipProvider } from '@/components/ui/tooltip';

type Props = { readonly children: ReactNode };

/** Os componentes do shadcn com tooltip (sidebar) exigem um TooltipProvider na raiz. */
export function AppProviders({ children }: Props) {
  return <TooltipProvider>{children}</TooltipProvider>;
}
