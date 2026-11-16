import { describe, expect, it } from 'vitest';

import {
  aPortfolioPlan,
  aRecommendedPortfolioPlan,
} from '../../../../../../test/builders/portfolio-plan.builder.js';
import { aTopSixRecommendation } from '../../../../../../test/builders/tranche-recommendation.builder.js';
import { InMemoryPortfolioPlanRepository } from '../../../../../../test/fakes/in-memory-portfolio-plan.repository.js';
import { RecordingTranchePurchasesExporter } from '../../../../../../test/fakes/recording-tranche-purchases.exporter.js';
import type { PortfolioPlan } from '../../../domain/model/portfolio-plan.aggregate.js';
import { ExportTranchePurchasesHandler } from './export-tranche-purchases.handler.js';

function scenario(plan: PortfolioPlan | undefined) {
  const csv = new RecordingTranchePurchasesExporter('csv');
  const pdf = new RecordingTranchePurchasesExporter('pdf');
  const handler = new ExportTranchePurchasesHandler(new InMemoryPortfolioPlanRepository(plan), {
    csv,
    pdf,
  });
  return { handler, csv, pdf };
}

describe('RF-EXP-02 ExportTranchePurchasesHandler', () => {
  it('EXP-01 sends one row per recommended stock, the totals and the reference session', async () => {
    const { handler, csv, pdf } = scenario(aRecommendedPortfolioPlan(aTopSixRecommendation()));

    const result = await handler.execute({ trancheNumber: 1, format: 'csv' });

    if (!result.ok) throw result.error;
    expect(result.value.fileName).toBe('lote-1.csv');
    expect(pdf.exported).toEqual([]);
    expect(csv.exported).toEqual([
      {
        trancheNumber: 1,
        trancheDate: '2027-01-04',
        referenceSessionDate: '2026-12-30',
        capital: '20000',
        total: '19980',
        leftover: '20',
        items: ['AAAA3', 'BBBB3', 'CCCC3', 'DDDD3', 'EEEE3', 'FFFF3'].map((ticker) => ({
          ticker,
          quantity: 333,
          referencePrice: '10',
          priceDate: '2026-12-30',
          value: '3330',
        })),
      },
    ]);
  });

  it('EXP-03 uses the exporter of the requested format', async () => {
    const { handler, csv, pdf } = scenario(aRecommendedPortfolioPlan(aTopSixRecommendation()));

    const result = await handler.execute({ trancheNumber: 1, format: 'pdf' });

    if (!result.ok) throw result.error;
    expect(result.value.contentType).toBe('test/pdf');
    expect(pdf.exported).toHaveLength(1);
    expect(csv.exported).toEqual([]);
  });

  it('EXP-04 answers not found when the tranche has no recommendation', async () => {
    const { handler, csv } = scenario(aPortfolioPlan());

    const result = await handler.execute({ trancheNumber: 1, format: 'csv' });

    if (result.ok) throw new Error('deveria recusar');
    expect(result.error.code).toBe('PORTFOLIO_RECOMMENDATION_NOT_FOUND');
    expect(csv.exported).toEqual([]);
  });

  it('answers not found for a tranche the plan does not have and when there is no plan', async () => {
    const missingTranche = await scenario(aPortfolioPlan()).handler.execute({
      trancheNumber: 6,
      format: 'csv',
    });
    const missingPlan = await scenario(undefined).handler.execute({
      trancheNumber: 1,
      format: 'csv',
    });

    if (missingTranche.ok || missingPlan.ok) throw new Error('deveria recusar');
    expect(missingTranche.error.code).toBe('PORTFOLIO_TRANCHE_NOT_FOUND');
    expect(missingPlan.error.code).toBe('PORTFOLIO_PLAN_NOT_FOUND');
  });
});
