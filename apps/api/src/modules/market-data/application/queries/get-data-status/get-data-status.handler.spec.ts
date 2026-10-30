import { describe, expect, it } from 'vitest';

import { localDate } from '../../../../../../test/builders/dates.js';
import { FakeDataStatusReader } from '../../../../../../test/fakes/fake-data-status.reader.js';
import { FixedClock } from '../../../../../../test/fakes/fixed-clock.js';
import type { DataStatusSnapshot } from '../../ports/data-status-reader.port.js';
import { GetDataStatusHandler } from './get-data-status.handler.js';

const clock = new FixedClock(localDate('2026-10-30'));

const statusOf = (snapshot?: DataStatusSnapshot) =>
  new GetDataStatusHandler(new FakeDataStatusReader(snapshot), clock).execute();

const FRESH: DataStatusSnapshot = {
  lastSession: localDate('2026-10-29'),
  lastStatementReceivedAt: localDate('2026-08-12'),
  lastStatementImportDate: localDate('2026-08-20'),
  lastCadastreImportDate: localDate('2026-10-24'),
};

describe('GetDataStatusHandler', () => {
  it('REG-05 reports an empty database without any alert, so the screen shows the empty state', async () => {
    expect(await statusOf()).toEqual({
      isEmpty: true,
      lastSession: undefined,
      lastStatementReceivedAt: undefined,
      lastCadastreImportDate: undefined,
      isQuotesStale: false,
      isStatementsStale: false,
    });
  });

  it('REG-02 answers the dates as ISO text, with no alert when the data is fresh', async () => {
    expect(await statusOf(FRESH)).toEqual({
      isEmpty: false,
      lastSession: '2026-10-29',
      lastStatementReceivedAt: '2026-08-12',
      lastCadastreImportDate: '2026-10-24',
      isQuotesStale: false,
      isStatementsStale: false,
    });
  });

  it('REG-03 alerts for quotes more than 5 weekdays old', async () => {
    const status = await statusOf({ ...FRESH, lastSession: localDate('2026-10-22') });

    expect(status.isQuotesStale).toBe(true);
    expect(status.isStatementsStale).toBe(false);
  });

  it('REG-04 alerts for statements when no import completed after the latest CVM deadline', async () => {
    const status = await statusOf({ ...FRESH, lastStatementImportDate: localDate('2026-08-14') });

    expect(status.isStatementsStale).toBe(true);
    expect(status.isQuotesStale).toBe(false);
  });

  it('REG-04 alerts when only part of the data exists and no statement was ever imported', async () => {
    const status = await statusOf({
      ...FRESH,
      lastStatementReceivedAt: undefined,
      lastStatementImportDate: undefined,
    });

    expect(status.isEmpty).toBe(false);
    expect(status.isStatementsStale).toBe(true);
  });
});
