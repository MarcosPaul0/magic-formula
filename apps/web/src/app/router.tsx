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
      {
        path: 'universo',
        lazy: async () => {
          const { UniversePage } = await import('@/features/ranking');
          return { Component: UniversePage };
        },
      },
      {
        path: 'ranking',
        lazy: async () => {
          const { RankingPage } = await import('@/features/ranking');
          return { Component: RankingPage };
        },
      },
      {
        path: 'ranking/comparacao',
        lazy: async () => {
          const { RankingComparisonPage } = await import('@/features/ranking');
          return { Component: RankingComparisonPage };
        },
      },
      {
        path: 'ranking/:ticker',
        lazy: async () => {
          const { CompanyCalculationPage } = await import('@/features/ranking');
          return { Component: CompanyCalculationPage };
        },
      },
      {
        path: 'carteira',
        lazy: async () => {
          const { PortfolioPage } = await import('@/features/portfolio-plan');
          return { Component: PortfolioPage };
        },
      },
      {
        path: 'carteira/novo-plano',
        lazy: async () => {
          const { NewPlanPage } = await import('@/features/portfolio-plan');
          return { Component: NewPlanPage };
        },
      },
      {
        path: 'carteira/lotes/:n',
        lazy: async () => {
          const { TranchePage } = await import('@/features/tranche');
          return { Component: TranchePage };
        },
      },
      {
        path: 'configuracoes',
        lazy: async () => {
          const { SettingsPage } = await import('@/features/settings');
          return { Component: SettingsPage };
        },
      },
      { path: '*', element: <NotFoundState /> },
    ],
  },
];
