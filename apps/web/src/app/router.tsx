import type { RouteObject } from 'react-router';

import { AppShell } from './layouts/app-shell';

import { NotFoundState } from '@/components/common/not-found-state';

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
      {
        path: 'dados',
        lazy: async () => {
          const { DataPage } = await import('@/features/data-import');
          return { Component: DataPage };
        },
      },
      { path: '*', element: <NotFoundState /> },
    ],
  },
];
