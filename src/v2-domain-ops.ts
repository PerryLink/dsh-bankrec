export interface BankRecSnapshot {
  readonly snapshotId: string;
  readonly effectiveFrom: string;
  readonly effectiveTo: string;
  readonly maxDateDriftDays: number;
  readonly toleranceCents: bigint;
}

export interface EntryLine {
  readonly id: string;
  readonly date: string;
  readonly amountText: string;
  readonly reference: string;
}

export interface ReconciliationResult {
  readonly matchedPairs: readonly { bankId: string; ledgerId: string; diffCents: string }[];
  readonly unmatchedBankIds: readonly string[];
  readonly unmatchedLedgerIds: readonly string[];
  readonly netVarianceFormatted: string;
}

export interface DomainResultV1<T> {
  readonly schemaVersion: 'DomainResult/v1';
  readonly domain: 'bankrec';
  readonly pinnedSnapshotId: string;
  readonly data: T;
  readonly warnings: readonly string[];
}

export function parseCents(raw: string): bigint {
  const s = raw.trim();
  const paren = s.startsWith('(') && s.endsWith(')');
  const clean = (paren ? s.slice(1, -1) : s).replace(/[,_\s¥$]/g, '');
  const neg = paren || clean.startsWith('-');
  const body = clean.replace(/^[+-]/, '');
  if (!/^\d+(\.\d+)?$/.test(body)) throw new Error(`Invalid amount: ${raw}`);
  const [w, f = ''] = body.split('.');
  const units = BigInt(w ?? '0') * 100n + BigInt(f.padEnd(2, '0').slice(0, 2));
  return neg ? -units : units;
}

export function formatCents(units: bigint): string {
  const neg = units < 0n;
  const abs = neg ? -units : units;
  return `${neg ? '-' : ''}${(abs / 100n).toString()}.${(abs % 100n).toString().padStart(2, '0')}`;
}

export function reconcileBankEntriesV2(
  bankLines: readonly EntryLine[],
  ledgerLines: readonly EntryLine[],
  snapshot: BankRecSnapshot,
  asOfDate: string,
): DomainResultV1<ReconciliationResult> {
  const warnings: string[] = [];
  if (asOfDate < snapshot.effectiveFrom || asOfDate > snapshot.effectiveTo) {
    warnings.push(`Rule snapshot ${snapshot.snapshotId} is outside effective dates.`);
  }

  const usedLedger = new Set<string>();
  const matchedPairs: { bankId: string; ledgerId: string; diffCents: string }[] = [];
  const unmatchedBankIds: string[] = [];

  for (const b of bankLines) {
    const bAmt = parseCents(b.amountText);
    const bTime = Date.parse(`${b.date}T00:00:00Z`);
    const match = ledgerLines.find((l) => {
      if (usedLedger.has(l.id)) return false;
      const lAmt = parseCents(l.amountText);
      const diff = bAmt >= lAmt ? bAmt - lAmt : lAmt - bAmt;
      const days = Math.abs(Math.floor((bTime - Date.parse(`${l.date}T00:00:00Z`)) / 86_400_000));
      return diff <= snapshot.toleranceCents && days <= snapshot.maxDateDriftDays;
    });
    if (match) {
      usedLedger.add(match.id);
      matchedPairs.push({
        bankId: b.id,
        ledgerId: match.id,
        diffCents: (bAmt - parseCents(match.amountText)).toString(),
      });
    } else {
      unmatchedBankIds.push(b.id);
    }
  }

  const unmatchedLedgerIds = ledgerLines.filter((l) => !usedLedger.has(l.id)).map((l) => l.id);
  const bankTotal = bankLines.reduce((acc, x) => acc + parseCents(x.amountText), 0n);
  const ledgerTotal = ledgerLines.reduce((acc, x) => acc + parseCents(x.amountText), 0n);

  return {
    schemaVersion: 'DomainResult/v1',
    domain: 'bankrec',
    pinnedSnapshotId: snapshot.snapshotId,
    data: {
      matchedPairs,
      unmatchedBankIds,
      unmatchedLedgerIds,
      netVarianceFormatted: formatCents(bankTotal - ledgerTotal),
    },
    warnings,
  };
}
