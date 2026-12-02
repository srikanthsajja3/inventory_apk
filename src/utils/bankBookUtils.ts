export type PeriodMode = 'fortnightly' | 'monthly' | 'quarterly' | 'halfyearly';

export interface AccountRecord {
  id: string;
  ornate_id: number;
  name: string;
  short_name?: string | null;
  group_id?: number | null;
  group_name?: string | null;
  account_type?: string | null;
  opening_balance?: number | null;
  current_balance?: number | null;
  city?: string | null;
  state?: string | null;
  gstin?: string | null;
  mobile?: string | null;
}

export interface FinancialTxnRecord {
  id: string;
  ornate_tran_id?: number | null;
  voucher_no: string;
  voucher_type?: string | null;
  voucher_type_name?: string | null;
  voucher_date: string;
  account_id: number;
  account_name: string;
  debit_amount: number | string;
  credit_amount: number | string;
  reference?: string | null;
  oppAccount?: string;
}

export interface PeriodDef {
  name: string;
  shortName: string;
  start: string;
  end: string;
}

export interface SummaryPeriodRow extends PeriodDef {
  index: number;
  opBal: number;
  drAmt: number;
  crAmt: number;
  clBal: number;
  txns: FinancialTxnRecord[];
}

export interface ExpenseVoucherItem {
  id: string;
  date: string;
  vouNo: string;
  accName: string;
  category: string;
  paidVia: string;
  amount: number;
}

/**
 * Formats a number using Indian rupee comma grouping (e.g. 64,95,204.00).
 */
export function formatIndianCurrency(value: number | null | undefined): string {
  if (value === null || value === undefined || Number.isNaN(value)) return '0.00';
  const isNegative = value < 0;
  const absVal = Math.abs(value);
  const parts = absVal.toFixed(2).split('.');
  let lastThree = parts[0].substring(parts[0].length - 3);
  const otherNumbers = parts[0].substring(0, parts[0].length - 3);
  if (otherNumbers !== '') {
    lastThree = ',' + lastThree;
  }
  const formatted = otherNumbers.replace(/\B(?=(\d{2})+(?!\d))/g, ',') + lastThree + '.' + parts[1];
  return (isNegative ? '-' : '') + formatted;
}

export function formatDrCr(balance: number): string {
  if (Math.abs(balance) < 0.005) return '0.00';
  return `${formatIndianCurrency(Math.abs(balance))} ${balance >= 0 ? 'Dr' : 'Cr'}`;
}

/**
 * Generates FY 2026-2027 period definitions matching Ornate NX periodicity modes.
 */
export function getFyPeriods(mode: PeriodMode): PeriodDef[] {
  if (mode === 'monthly') {
    const months = [
      { name: 'April', shortName: 'Apr', start: '2026-04-01', end: '2026-04-30' },
      { name: 'May', shortName: 'May', start: '2026-05-01', end: '2026-05-31' },
      { name: 'June', shortName: 'Jun', start: '2026-06-01', end: '2026-06-30' },
      { name: 'July', shortName: 'Jul', start: '2026-07-01', end: '2026-07-31' },
      { name: 'August', shortName: 'Aug', start: '2026-08-01', end: '2026-08-31' },
      { name: 'September', shortName: 'Sep', start: '2026-09-01', end: '2026-09-30' },
      { name: 'October', shortName: 'Oct', start: '2026-10-01', end: '2026-10-31' },
      { name: 'November', shortName: 'Nov', start: '2026-11-01', end: '2026-11-30' },
      { name: 'December', shortName: 'Dec', start: '2026-12-01', end: '2026-12-31' },
      { name: 'January', shortName: 'Jan', start: '2027-01-01', end: '2027-01-31' },
      { name: 'February', shortName: 'Feb', start: '2027-02-01', end: '2027-02-28' },
      { name: 'March', shortName: 'Mar', start: '2027-03-01', end: '2027-03-31' },
    ];
    return months;
  }

  if (mode === 'fortnightly') {
    const monthsInfo = [
      { name: 'April', short: 'Apr', days: 30, y: 2026, m: '04' },
      { name: 'May', short: 'May', days: 31, y: 2026, m: '05' },
      { name: 'June', short: 'Jun', days: 30, y: 2026, m: '06' },
      { name: 'July', short: 'Jul', days: 31, y: 2026, m: '07' },
      { name: 'August', short: 'Aug', days: 31, y: 2026, m: '08' },
      { name: 'September', short: 'Sep', days: 30, y: 2026, m: '09' },
      { name: 'October', short: 'Oct', days: 31, y: 2026, m: '10' },
      { name: 'November', short: 'Nov', days: 30, y: 2026, m: '11' },
      { name: 'December', short: 'Dec', days: 31, y: 2026, m: '12' },
      { name: 'January', short: 'Jan', days: 31, y: 2027, m: '01' },
      { name: 'February', short: 'Feb', days: 28, y: 2027, m: '02' },
      { name: 'March', short: 'Mar', days: 31, y: 2027, m: '03' },
    ];
    const periods: PeriodDef[] = [];
    monthsInfo.forEach((mi) => {
      periods.push({
        name: `${mi.name} (1st - 15th)`,
        shortName: `${mi.short} 1`,
        start: `${mi.y}-${mi.m}-01`,
        end: `${mi.y}-${mi.m}-15`,
      });
      periods.push({
        name: `${mi.name} (16th - ${mi.days}th)`,
        shortName: `${mi.short} 2`,
        start: `${mi.y}-${mi.m}-16`,
        end: `${mi.y}-${mi.m}-${mi.days}`,
      });
    });
    return periods;
  }

  if (mode === 'quarterly') {
    return [
      { name: 'Q1 (Apr - Jun 2026)', shortName: 'Q1', start: '2026-04-01', end: '2026-06-30' },
      { name: 'Q2 (Jul - Sep 2026)', shortName: 'Q2', start: '2026-07-01', end: '2026-09-30' },
      { name: 'Q3 (Oct - Dec 2026)', shortName: 'Q3', start: '2026-10-01', end: '2026-12-31' },
      { name: 'Q4 (Jan - Mar 2027)', shortName: 'Q4', start: '2027-01-01', end: '2027-03-31' },
    ];
  }

  return [
    { name: 'H1 (Apr - Sep 2026)', shortName: 'H1', start: '2026-04-01', end: '2026-09-30' },
    { name: 'H2 (Oct 2026 - Mar 2027)', shortName: 'H2', start: '2026-10-01', end: '2027-03-31' },
  ];
}

const PRIORITY_GROUPS = ['Bank', 'Cash', 'Sundry Debtors', 'Sundry Creditors', 'Indirect Expenses', 'Administrative Expenses', "Partners' Capital"];

/**
 * Sorts accounts prioritizing Bank & Cash groups first, matching Ornate Bank Book selector.
 */
export function sortAccountsWithPriority(accounts: AccountRecord[]): AccountRecord[] {
  return [...accounts].sort((a, b) => {
    const gA = a.group_name || 'Other';
    const gB = b.group_name || 'Other';
    const pA = PRIORITY_GROUPS.indexOf(gA);
    const pB = PRIORITY_GROUPS.indexOf(gB);
    if (pA !== -1 && pB !== -1 && pA !== pB) return pA - pB;
    if (pA !== -1 && pB === -1) return -1;
    if (pB !== -1 && pA === -1) return 1;
    if (gA !== gB) return gA.localeCompare(gB);
    return (a.name || '').localeCompare(b.name || '');
  });
}

/**
 * Enriches each transaction with its Opposite Account(s) from the same voucher,
 * and builds the FY expense ledger list for drill-down analytics.
 */
export function buildVoucherIntelligence(
  transactions: FinancialTxnRecord[],
  accounts: AccountRecord[]
): {
  enrichedTxns: FinancialTxnRecord[];
  expenses: ExpenseVoucherItem[];
} {
  const accMap = new Map<number, AccountRecord>();
  accounts.forEach((a) => accMap.set(a.ornate_id, a));

  const voucherGroups = new Map<string, FinancialTxnRecord[]>();
  transactions.forEach((t) => {
    const key = `${(t.voucher_no || '').trim()}|${t.voucher_date}`;
    const list = voucherGroups.get(key) || [];
    list.push(t);
    voucherGroups.set(key, list);
  });

  const expenses: ExpenseVoucherItem[] = [];
  const enrichedTxns = transactions.map((t) => {
    const key = `${(t.voucher_no || '').trim()}|${t.voucher_date}`;
    const siblings = (voucherGroups.get(key) || []).filter((s) => s.account_id !== t.account_id);

    let oppAccount = 'General Account';
    if (siblings.length === 1) {
      oppAccount = siblings[0].account_name || 'General Account';
    } else if (siblings.length > 1) {
      // Pick the largest opposite leg as primary
      const sorted = [...siblings].sort(
        (a, b) =>
          (Number(b.debit_amount) || Number(b.credit_amount) || 0) -
          (Number(a.debit_amount) || Number(a.credit_amount) || 0)
      );
      oppAccount = `${sorted[0].account_name} (+${siblings.length - 1})`;
    }

    // Derive expense record when an Expense ledger has a Debit entry in FY 2026-27
    const acc = accMap.get(t.account_id);
    const drAmt = Number(t.debit_amount) || 0;
    const isExpenseAcc =
      acc?.account_type === 'Expense' ||
      (acc?.group_name || '').toLowerCase().includes('expense');

    if (isExpenseAcc && drAmt > 0 && t.voucher_date >= '2026-04-01') {
      const creditLeg = siblings.find((s) => (Number(s.credit_amount) || 0) > 0) || siblings[0];
      const paidVia = creditLeg?.account_name || 'Other / Journal';
      expenses.push({
        id: t.id,
        date: t.voucher_date,
        vouNo: (t.voucher_no || '').trim(),
        accName: t.account_name,
        category: acc?.group_name || 'Operational Expense',
        paidVia,
        amount: drAmt,
      });
    }

    return {
      ...t,
      oppAccount,
    };
  });

  return { enrichedTxns, expenses };
}

/**
 * Computes periodic Opening Balance, Debit, Credit, and Closing Balance rows for one account.
 */
export function computeAccountSummaryPeriods(
  account: AccountRecord | undefined,
  allTxns: FinancialTxnRecord[],
  mode: PeriodMode
): {
  periods: SummaryPeriodRow[];
  openingBalance: number;
  totalDr: number;
  totalCr: number;
  closingBalance: number;
} {
  const ornateId = account?.ornate_id;
  const openingBalance = Number(account?.opening_balance) || 0;
  const periodsDef = getFyPeriods(mode);

  const accTxns = allTxns
    .filter((t) => t.account_id === ornateId && t.voucher_date >= '2026-04-01')
    .sort((a, b) => a.voucher_date.localeCompare(b.voucher_date));

  let runningBal = openingBalance;
  let totalDr = 0;
  let totalCr = 0;

  const periods: SummaryPeriodRow[] = periodsDef.map((p, index) => {
    const pOpBal = runningBal;
    const pTxns = accTxns.filter((t) => t.voucher_date >= p.start && t.voucher_date <= p.end);

    let pDr = 0;
    let pCr = 0;
    pTxns.forEach((t) => {
      pDr += Number(t.debit_amount) || 0;
      pCr += Number(t.credit_amount) || 0;
    });

    const pClBal = pOpBal + pDr - pCr;
    runningBal = pClBal;
    totalDr += pDr;
    totalCr += pCr;

    return {
      ...p,
      index,
      opBal: pOpBal,
      drAmt: pDr,
      crAmt: pCr,
      clBal: pClBal,
      txns: pTxns,
    };
  });

  return {
    periods,
    openingBalance,
    totalDr,
    totalCr,
    closingBalance: runningBal,
  };
}
