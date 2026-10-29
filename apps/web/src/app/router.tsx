import type { RouteObject } from 'react-router';

import { AppShell } from './layouts/app-shell';

export const appRoutes: RouteObject[] = [
  {
    element: <AppShell />,
    children: [
      {
        index: true,
        lazy: async () => {
          const { HomePage } = await import('@/features/home');
          return { Component: HomePage };
        },
      },
    ],
  },
];
