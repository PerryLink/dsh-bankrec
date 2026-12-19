import test from 'node:test';
import assert from 'node:assert/strict';
import { reconcileBankEntriesV2 } from '../lib/v2-domain-ops.js';

test('reconcileBankEntriesV2 matches within BigInt tolerance and reports net variance', () => {
  const res = reconcileBankEntriesV2(
    [
      { id: 'B1', date: '2026-05-02', amountText: '(1,250.00)', reference: 'WIRE-1' },
      { id: 'B2', date: '2026-05-03', amountText: '300.00', reference: 'DEP-2' },
    ],
    [
      { id: 'L1', date: '2026-05-01', amountText: '-1250.00', reference: 'PAY-1' },
    ],
    {
      snapshotId: 'bankrec-2026',
      effectiveFrom: '2026-01-01',
      effectiveTo: '2026-12-31',
      maxDateDriftDays: 3,
      toleranceCents: 0n,
    },
    '2026-05-05',
  );
  assert.equal(res.schemaVersion, 'DomainResult/v1');
  assert.equal(res.data.matchedPairs.length, 1);
  assert.deepEqual(res.data.unmatchedBankIds, ['B2']);
  assert.equal(res.data.netVarianceFormatted, '300.00');
});
