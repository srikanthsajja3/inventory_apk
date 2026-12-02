import React, { useState, useEffect, useMemo } from 'react';
import {
  StyleSheet,
  View,
  Text,
  FlatList,
  TouchableOpacity,
  ActivityIndicator,
  Alert,
  TextInput,
  Platform,
  ScrollView,
  RefreshControl,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import {
  ArrowLeft,
  RefreshCw,
  Download,
  Search,
  ArrowUpRight,
  ArrowDownLeft,
  FileText,
  Building2,
  BarChart3,
  ZoomIn,
  ChevronDown,
  BookOpen,
  Calendar,
} from 'lucide-react-native';
import * as FileSystem from 'expo-file-system/legacy';
import * as Sharing from 'expo-sharing';
import { supabase } from '../../supabase';
import { Theme } from '../theme';
import { Badge, SparkLineChart } from '../components/ui';
import {
  AccountRecord,
  FinancialTxnRecord,
  PeriodMode,
  SummaryPeriodRow,
  buildVoucherIntelligence,
  computeAccountSummaryPeriods,
  formatDrCr,
  formatIndianCurrency,
  sortAccountsWithPriority,
} from '../utils/bankBookUtils';
import {
  AccountPickerModal,
  PeriodicGraphModal,
  ZoomPeriodModal,
} from '../components/BankBookModals';

/**
 * Paginates a Supabase table in 1000-row batches so no records are truncated by PostgREST limits.
 */
async function fetchAllTableRows<T>(table: string, orderCol: string, ascending: boolean): Promise<T[]> {
  const allRows: T[] = [];
  let from = 0;
  const pageSize = 1000;

  while (true) {
    const { data, error } = await (supabase as any)
      .from(table)
      .select('*')
      .order(orderCol, { ascending })
      .range(from, from + pageSize - 1);

    if (error) throw error;
    if (!data || data.length === 0) break;
    allRows.push(...(data as T[]));
    if (data.length < pageSize) break;
    from += pageSize;
  }

  return allRows;
}

async function downloadCsv(csvContent: string, filename: string) {
  if (Platform.OS === 'web') {
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.setAttribute('download', filename);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  } else {
    const path = `${FileSystem.documentDirectory}${filename}`;
    await FileSystem.writeAsStringAsync(path, csvContent);
    await Sharing.shareAsync(path);
  }
}

export default function AccountsScreen({ onBack }: { onBack: () => void }) {
  const [activeTab, setActiveTab] = useState<'summary' | 'vouchers' | 'accounts'>('summary');
  const [rawTransactions, setRawTransactions] = useState<FinancialTxnRecord[]>([]);
  const [accounts, setAccounts] = useState<AccountRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  // Bank Book Monthly Summary State
  const [selectedAccountId, setSelectedAccountId] = useState<number>(2); // Default: HDFC BANK -6619
  const [periodMode, setPeriodMode] = useState<PeriodMode>('monthly');
  const [showAccountPicker, setShowAccountPicker] = useState(false);
  const [showGraphModal, setShowGraphModal] = useState(false);
  const [zoomPeriod, setZoomPeriod] = useState<SummaryPeriodRow | null>(null);

  // Global Daybook & Accounts Search/Filter State
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedVoucherType, setSelectedVoucherType] = useState<string>('ALL');
  const [selectedGroup, setSelectedGroup] = useState<string>('ALL');

  const fetchAccountsData = async () => {
    try {
      if (!refreshing) setLoading(true);
      const [allTxns, allAccs] = await Promise.all([
        fetchAllTableRows<FinancialTxnRecord>('ornate_financial_transactions', 'voucher_date', false),
        fetchAllTableRows<AccountRecord>('accounts', 'name', true),
      ]);

      setRawTransactions(allTxns);
      const sortedAccs = sortAccountsWithPriority(allAccs);
      setAccounts(sortedAccs);

      // Fallback if ornate_id 2 doesn't exist
      if (sortedAccs.length > 0 && !sortedAccs.some((a) => a.ornate_id === selectedAccountId)) {
        setSelectedAccountId(sortedAccs[0].ornate_id);
      }
    } catch (e: any) {
      console.error('Accounts fetch error:', e.message);
      Alert.alert('Database Error', 'Failed to load financial records: ' + e.message);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  useEffect(() => {
    fetchAccountsData();
  }, []);

  const onRefresh = () => {
    setRefreshing(true);
    fetchAccountsData();
  };

  // Enrich vouchers with Opposite Account and Expense Ledger tracking
  const { enrichedTxns, expenses } = useMemo(
    () => buildVoucherIntelligence(rawTransactions, accounts),
    [rawTransactions, accounts]
  );

  const selectedAccount = useMemo(
    () => accounts.find((a) => a.ornate_id === selectedAccountId) || accounts[0],
    [accounts, selectedAccountId]
  );

  // Quick bank/cash shortcuts matching Ornate NX priority accounts
  const quickBankCashAccounts = useMemo(
    () =>
      accounts
        .filter((a) => a.group_name === 'Bank' || a.group_name === 'Cash')
        .slice(0, 4),
    [accounts]
  );

  // Compute Bank Book Periodic Summary (Monthly / Fortnightly / Quarterly / Half Yearly)
  const summaryResult = useMemo(
    () => computeAccountSummaryPeriods(selectedAccount, enrichedTxns, periodMode),
    [selectedAccount, enrichedTxns, periodMode]
  );

  // Global KPI Totals across all 3,993+ voucher rows
  const financialTotals = useMemo(() => {
    let credit = 0;
    let debit = 0;
    rawTransactions.forEach((t) => {
      credit += Number(t.credit_amount) || 0;
      debit += Number(t.debit_amount) || 0;
    });
    return {
      credit,
      debit,
      transCount: rawTransactions.length,
      accCount: accounts.length,
    };
  }, [rawTransactions, accounts]);

  // Voucher Types & Account Groups
  const voucherTypes = useMemo(() => {
    const set = new Set<string>();
    enrichedTxns.forEach((t) => {
      if (t.voucher_type_name) set.add(t.voucher_type_name);
    });
    return Array.from(set).sort();
  }, [enrichedTxns]);

  const accountGroups = useMemo(() => {
    const set = new Set<string>();
    accounts.forEach((a) => {
      if (a.group_name) set.add(a.group_name);
    });
    return Array.from(set).sort();
  }, [accounts]);

  // Filtered Global Daybook
  const filteredTransactions = useMemo(() => {
    const q = searchQuery.toLowerCase().trim();
    return enrichedTxns.filter((t) => {
      if (selectedVoucherType !== 'ALL' && t.voucher_type_name !== selectedVoucherType) return false;
      if (q) {
        const vNo = (t.voucher_no || '').toLowerCase();
        const acc = (t.account_name || '').toLowerCase();
        const opp = (t.oppAccount || '').toLowerCase();
        const ref = (t.reference || '').toLowerCase();
        if (!vNo.includes(q) && !acc.includes(q) && !opp.includes(q) && !ref.includes(q)) return false;
      }
      return true;
    });
  }, [enrichedTxns, selectedVoucherType, searchQuery]);

  // Filtered Chart of Accounts
  const filteredAccounts = useMemo(() => {
    const q = searchQuery.toLowerCase().trim();
    return accounts.filter((a) => {
      if (selectedGroup !== 'ALL' && a.group_name !== selectedGroup) return false;
      if (q) {
        const name = (a.name || '').toLowerCase();
        const city = (a.city || '').toLowerCase();
        const mob = (a.mobile || '').toLowerCase();
        if (!name.includes(q) && !city.includes(q) && !mob.includes(q)) return false;
      }
      return true;
    });
  }, [accounts, selectedGroup, searchQuery]);

  // Export Handlers
  const handleExportMainCsv = async () => {
    try {
      const dateStamp = new Date().toISOString().slice(0, 10);
      if (activeTab === 'summary') {
        const header = 'Index,Period,Opening Balance,Debit Amount,Credit Amount,Closing Balance\n';
        const rows = summaryResult.periods
          .map(
            (p) =>
              `"${p.index + 1}","${p.name}","${formatDrCr(p.opBal)}","${p.drAmt.toFixed(2)}","${p.crAmt.toFixed(2)}","${formatDrCr(p.clBal)}"\n`
          )
          .join('');
        const safeAcc = (selectedAccount?.name || 'Ledger').replace(/[^a-zA-Z0-9]/g, '_');
        await downloadCsv(header + rows, `BankBook_${safeAcc}_${dateStamp}.csv`);
      } else if (activeTab === 'accounts') {
        const header = 'Account Name,ID,Group,Type,Opening Balance,Current Balance,City,GSTIN\n';
        const rows = filteredAccounts
          .map(
            (a) =>
              `"${a.name || ''}",${a.ornate_id},"${a.group_name || ''}","${a.account_type || ''}",${a.opening_balance || 0},${a.current_balance || 0},"${a.city || ''}","${a.gstin || ''}"\n`
          )
          .join('');
        await downloadCsv(header + rows, `Chart_of_Accounts_${dateStamp}.csv`);
      } else {
        const header = 'Date,Voucher No,Type,Account,Opposite Account,Debit,Credit,Reference\n';
        const rows = filteredTransactions
          .map(
            (t) =>
              `"${t.voucher_date}","${t.voucher_no.trim()}","${t.voucher_type_name || ''}","${t.account_name}","${t.oppAccount || ''}",${t.debit_amount || 0},${t.credit_amount || 0},"${t.reference || ''}"\n`
          )
          .join('');
        await downloadCsv(header + rows, `Vouchers_Daybook_${dateStamp}.csv`);
      }
    } catch (e: any) {
      Alert.alert('Export Error', e.message);
    }
  };

  const handleExportPeriodCsv = async (period: SummaryPeriodRow) => {
    try {
      const header = 'Date,Voucher No,Type,Particulars (Opposite Account),Reference,Debit,Credit\n';
      const rows = period.txns
        .map(
          (t) =>
            `"${t.voucher_date}","${t.voucher_no.trim()}","${t.voucher_type_name || ''}","${(t.oppAccount || '').replace(/"/g, '""')}","${t.reference || ''}",${t.debit_amount || 0},${t.credit_amount || 0}\n`
        )
        .join('');
      const safeAcc = (selectedAccount?.name || 'Ledger').replace(/[^a-zA-Z0-9]/g, '_');
      const safePeriod = period.shortName.replace(/[^a-zA-Z0-9]/g, '_');
      await downloadCsv(header + rows, `Daybook_${safeAcc}_${safePeriod}.csv`);
    } catch (e: any) {
      Alert.alert('Export Error', e.message);
    }
  };

  const PERIOD_OPTIONS: { key: PeriodMode; label: string }[] = [
    { key: 'fortnightly', label: 'Fortnightly' },
    { key: 'monthly', label: 'Monthly' },
    { key: 'quarterly', label: 'Quarterly' },
    { key: 'halfyearly', label: 'Half Yearly' },
  ];

  return (
    <SafeAreaView style={styles.container} edges={['top']}>
      {/* 1. Header Bar */}
      <View style={styles.header}>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12, flex: 1 }}>
          <TouchableOpacity onPress={onBack} style={styles.backBtn}>
            <ArrowLeft size={18} color={Theme.colors.text.primary} />
          </TouchableOpacity>
          <View style={{ flex: 1 }}>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
              <Text style={styles.title}>Bank Book &amp; Accounts</Text>
              <Badge variant="outline" className="border-border bg-muted/40 px-2 py-0.5">
                <Text style={{ fontSize: 9, fontWeight: '800', color: Theme.colors.text.primary }}>ADMIN</Text>
              </Badge>
              <Badge variant="outline" className="border-emerald-500/30 bg-emerald-500/10 px-2 py-0.5">
                <Text style={{ fontSize: 9, fontWeight: '900', color: Theme.colors.status.success }}>FY 2026-27</Text>
              </Badge>
            </View>
            <Text style={{ fontSize: 11, color: Theme.colors.text.muted, marginTop: 1 }}>
              {financialTotals.transCount.toLocaleString('en-IN')} Voucher Legs • {financialTotals.accCount} Ledgers
            </Text>
          </View>
        </View>

        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
          {activeTab === 'summary' && (
            <TouchableOpacity onPress={() => setShowGraphModal(true)} style={styles.graphBtn}>
              <BarChart3 size={14} color={Theme.colors.text.primary} />
              <Text style={styles.graphBtnText}>Graph</Text>
            </TouchableOpacity>
          )}
          <TouchableOpacity onPress={onRefresh} style={styles.iconBtn}>
            <RefreshCw size={15} color={Theme.colors.text.secondary} />
          </TouchableOpacity>
          <TouchableOpacity onPress={handleExportMainCsv} style={styles.exportBtn}>
            <Download size={14} color={Theme.colors.text.black} />
            <Text style={styles.exportBtnText}>Export CSV</Text>
          </TouchableOpacity>
        </View>
      </View>

      {/* 2. Top Navigation Mode Tabs */}
      <View style={styles.tabsRow}>
        <TouchableOpacity
          onPress={() => setActiveTab('summary')}
          style={[styles.tabBtn, activeTab === 'summary' && styles.tabBtnActive]}
        >
          <BookOpen size={14} color={activeTab === 'summary' ? Theme.colors.text.black : Theme.colors.text.secondary} />
          <Text style={[styles.tabBtnText, activeTab === 'summary' && styles.tabBtnTextActive]}>
            Bank Book Summary
          </Text>
        </TouchableOpacity>

        <TouchableOpacity
          onPress={() => setActiveTab('vouchers')}
          style={[styles.tabBtn, activeTab === 'vouchers' && styles.tabBtnActive]}
        >
          <FileText size={14} color={activeTab === 'vouchers' ? Theme.colors.text.black : Theme.colors.text.secondary} />
          <Text style={[styles.tabBtnText, activeTab === 'vouchers' && styles.tabBtnTextActive]}>
            All Vouchers ({financialTotals.transCount})
          </Text>
        </TouchableOpacity>

        <TouchableOpacity
          onPress={() => setActiveTab('accounts')}
          style={[styles.tabBtn, activeTab === 'accounts' && styles.tabBtnActive]}
        >
          <Building2 size={14} color={activeTab === 'accounts' ? Theme.colors.text.black : Theme.colors.text.secondary} />
          <Text style={[styles.tabBtnText, activeTab === 'accounts' && styles.tabBtnTextActive]}>
            Accounts ({accounts.length})
          </Text>
        </TouchableOpacity>
      </View>

      {loading ? (
        <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center' }}>
          <ActivityIndicator color={Theme.colors.text.primary} size="large" />
          <Text style={{ color: Theme.colors.text.muted, marginTop: 12, fontSize: 12, fontWeight: '600' }}>
            Loading Ornate NX financial ledgers...
          </Text>
        </View>
      ) : activeTab === 'summary' ? (
        /* ------------------------------------------------------------------ */
        /*  VIEW 1: ORNATE NX BANK BOOK & LEDGER MONTHLY SUMMARY              */
        /* ------------------------------------------------------------------ */
        <ScrollView
          refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={Theme.colors.text.primary} />}
          contentContainerStyle={{ padding: 16, paddingTop: 4, paddingBottom: 40, gap: 12 }}
        >
          {/* Controls Card: Account Selector + Periodicity */}
          <View style={styles.controlsCard}>
            <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: 10 }}>
              {/* Account Dropdown Trigger */}
              <TouchableOpacity onPress={() => setShowAccountPicker(true)} style={styles.accountSelectorBtn}>
                <View style={{ flex: 1 }}>
                  <Text style={{ fontSize: 9, fontWeight: '800', color: Theme.colors.text.muted, textTransform: 'uppercase' }}>
                    Selected Ledger Account
                  </Text>
                  <Text numberOfLines={1} style={{ fontSize: 13, fontWeight: '900', color: Theme.colors.text.primary, marginTop: 1 }}>
                    {selectedAccount?.name || 'HDFC BANK -6619'} (ID: {selectedAccount?.ornate_id || 2})
                  </Text>
                </View>
                <ChevronDown size={16} color={Theme.colors.text.secondary} />
              </TouchableOpacity>

              {/* Periodicity Toggle */}
              <View style={styles.periodSegmented}>
                {PERIOD_OPTIONS.map((opt) => {
                  const active = periodMode === opt.key;
                  return (
                    <TouchableOpacity
                      key={opt.key}
                      onPress={() => setPeriodMode(opt.key)}
                      style={[styles.periodSegBtn, active && styles.periodSegBtnActive]}
                    >
                      <Text style={[styles.periodSegText, active && styles.periodSegTextActive]}>
                        {opt.label}
                      </Text>
                    </TouchableOpacity>
                  );
                })}
              </View>
            </View>

            {/* Quick Bank & Cash Account Chips */}
            {quickBankCashAccounts.length > 0 && (
              <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ marginTop: 10 }}>
                {quickBankCashAccounts.map((acc) => {
                  const active = acc.ornate_id === selectedAccount?.ornate_id;
                  return (
                    <TouchableOpacity
                      key={acc.ornate_id}
                      onPress={() => setSelectedAccountId(acc.ornate_id)}
                      style={[styles.chip, active && styles.chipActive]}
                    >
                      <Text style={[styles.chipText, active && styles.chipTextActive]}>
                        {acc.name}
                      </Text>
                    </TouchableOpacity>
                  );
                })}
              </ScrollView>
            )}
          </View>

          {/* Account Info Header Banner with Embedded MUI Sparkline */}
          {selectedAccount && (
            <View style={styles.bannerCard}>
              <View style={{ flex: 1, minWidth: 200 }}>
                <Text style={{ fontSize: 10, fontWeight: '800', color: Theme.colors.status.info, textTransform: 'uppercase' }}>
                  {selectedAccount.group_name || selectedAccount.account_type || 'Ledger Account'}
                </Text>
                <Text style={{ fontSize: 18, fontWeight: '900', color: Theme.colors.text.primary, marginTop: 2 }}>
                  {selectedAccount.name}
                </Text>
                <Text style={{ fontSize: 11, color: Theme.colors.text.muted, marginTop: 2 }}>
                  Account ID: {selectedAccount.ornate_id} • Currency: INR (₹)
                </Text>
              </View>

              {/* Inline Compact Sparkline (Click to open Full Sparkline Analytics) */}
              <TouchableOpacity
                onPress={() => setShowGraphModal(true)}
                activeOpacity={0.8}
                style={{ width: 170, paddingHorizontal: 8, paddingVertical: 4, borderRadius: 10, backgroundColor: Theme.colors.background, borderWidth: 1, borderColor: Theme.colors.border }}
              >
                <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 2 }}>
                  <Text style={{ fontSize: 8, fontWeight: '800', color: Theme.colors.text.muted, textTransform: 'uppercase' }}>
                    Balance Sparkline
                  </Text>
                  <BarChart3 size={10} color={Theme.colors.status.info} />
                </View>
                <SparkLineChart
                  data={summaryResult.periods.map((p) => p.clBal)}
                  labels={summaryResult.periods.map((p) => p.shortName)}
                  area
                  curve="natural"
                  height={34}
                  showHighlight
                  showTooltip={false}
                  color={Theme.colors.status.info}
                />
              </TouchableOpacity>

              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 16, flexWrap: 'wrap' }}>
                <View style={{ alignItems: 'flex-end' }}>
                  <Text style={{ fontSize: 10, color: Theme.colors.text.muted, fontWeight: '600' }}>
                    Opening Balance (01-Apr-2026)
                  </Text>
                  <Text style={{ fontSize: 15, fontWeight: '900', color: Theme.colors.status.success, marginTop: 2 }}>
                    ₹{formatDrCr(summaryResult.openingBalance)}
                  </Text>
                </View>

                <View style={{ width: 1, height: 32, backgroundColor: Theme.colors.border }} />

                <View style={{ alignItems: 'flex-end' }}>
                  <Text style={{ fontSize: 10, color: Theme.colors.text.muted, fontWeight: '600' }}>
                    Closing Book Balance
                  </Text>
                  <Text style={{ fontSize: 15, fontWeight: '900', color: Theme.colors.text.primary, marginTop: 2 }}>
                    ₹{formatDrCr(summaryResult.closingBalance)}
                  </Text>
                </View>
              </View>
            </View>
          )}

          {/* Main Periodic Summary Grid */}
          <View style={styles.tableContainer}>
            {/* Table Header */}
            <View style={styles.tableHeaderRow}>
              <Text style={[styles.thCell, { width: 32, textAlign: 'center' }]}>#</Text>
              <Text style={[styles.thCell, { flex: 1.3 }]}>Period</Text>
              <Text style={[styles.thCell, { flex: 1.1, textAlign: 'right' }]}>Opening</Text>
              <Text style={[styles.thCell, { flex: 1.1, textAlign: 'right', color: Theme.colors.status.success }]}>Debit (Dr)</Text>
              <Text style={[styles.thCell, { flex: 1.1, textAlign: 'right', color: Theme.colors.status.error }]}>Credit (Cr)</Text>
              <Text style={[styles.thCell, { flex: 1.2, textAlign: 'right' }]}>Closing</Text>
              <Text style={[styles.thCell, { width: 64, textAlign: 'center' }]}>Zoom</Text>
            </View>

            {/* Period Rows */}
            {summaryResult.periods.map((p) => {
              const hasTxns = p.txns.length > 0;
              return (
                <TouchableOpacity
                  key={p.index}
                  onPress={() => setZoomPeriod(p)}
                  activeOpacity={0.75}
                  style={[styles.tableRow, !hasTxns && { opacity: 0.55 }]}
                >
                  <Text style={[styles.tdCell, { width: 32, textAlign: 'center', color: Theme.colors.text.muted }]}>
                    {p.index + 1}
                  </Text>

                  <View style={{ flex: 1.3, flexDirection: 'row', alignItems: 'center', gap: 6, paddingRight: 6 }}>
                    <Calendar size={12} color={Theme.colors.text.muted} />
                    <View style={{ flex: 1 }}>
                      <Text numberOfLines={1} style={{ fontSize: 12, fontWeight: '700', color: Theme.colors.text.primary }}>
                        {p.name}
                      </Text>
                      {hasTxns && (
                        <Text style={{ fontSize: 9, color: Theme.colors.text.muted }}>
                          {p.txns.length} vouchers
                        </Text>
                      )}
                    </View>
                  </View>

                  <Text numberOfLines={1} style={[styles.tdCell, { flex: 1.1, textAlign: 'right', color: Theme.colors.text.secondary }]}>
                    {formatDrCr(p.opBal)}
                  </Text>

                  <Text numberOfLines={1} style={[styles.tdCell, { flex: 1.1, textAlign: 'right', fontWeight: '700', color: p.drAmt > 0 ? Theme.colors.status.success : Theme.colors.text.muted }]}>
                    {formatIndianCurrency(p.drAmt)}
                  </Text>

                  <Text numberOfLines={1} style={[styles.tdCell, { flex: 1.1, textAlign: 'right', fontWeight: '700', color: p.crAmt > 0 ? Theme.colors.status.error : Theme.colors.text.muted }]}>
                    {formatIndianCurrency(p.crAmt)}
                  </Text>

                  <Text numberOfLines={1} style={[styles.tdCell, { flex: 1.2, textAlign: 'right', fontWeight: '800', color: p.clBal >= 0 ? Theme.colors.text.primary : Theme.colors.status.error }]}>
                    {formatDrCr(p.clBal)}
                  </Text>

                  <View style={{ width: 64, alignItems: 'center' }}>
                    <TouchableOpacity onPress={() => setZoomPeriod(p)} style={styles.zoomRowBtn}>
                      <ZoomIn size={12} color={Theme.colors.text.primary} />
                      <Text style={{ fontSize: 10, fontWeight: '800', color: Theme.colors.text.primary }}>Zoom</Text>
                    </TouchableOpacity>
                  </View>
                </TouchableOpacity>
              );
            })}

            {/* Grand Totals Footer */}
            <View style={styles.tableFooterRow}>
              <Text style={[styles.tdCell, { width: 32 }]} />
              <Text style={[styles.tdCell, { flex: 1.3, fontWeight: '900', color: Theme.colors.text.primary }]}>
                GRAND TOTAL
              </Text>
              <Text style={[styles.tdCell, { flex: 1.1, textAlign: 'right', color: Theme.colors.text.muted }]}>
                —
              </Text>
              <Text numberOfLines={1} style={[styles.tdCell, { flex: 1.1, textAlign: 'right', fontWeight: '900', color: Theme.colors.status.success }]}>
                {formatIndianCurrency(summaryResult.totalDr)}
              </Text>
              <Text numberOfLines={1} style={[styles.tdCell, { flex: 1.1, textAlign: 'right', fontWeight: '900', color: Theme.colors.status.error }]}>
                {formatIndianCurrency(summaryResult.totalCr)}
              </Text>
              <Text numberOfLines={1} style={[styles.tdCell, { flex: 1.2, textAlign: 'right', fontWeight: '900', color: Theme.colors.text.primary }]}>
                {formatDrCr(summaryResult.closingBalance)}
              </Text>
              <View style={{ width: 64 }} />
            </View>
          </View>

          <Text style={{ fontSize: 11, color: Theme.colors.text.muted, textAlign: 'center', marginTop: 4 }}>
            Tip: Tap any period row to inspect Expenses breakdown, Opposite Accounts daybook, and Cash Flow charts.
          </Text>
        </ScrollView>
      ) : (
        /* ------------------------------------------------------------------ */
        /*  VIEW 2 & 3: ALL VOUCHERS DAYBOOK & CHART OF ACCOUNTS              */
        /* ------------------------------------------------------------------ */
        <>
          <View style={{ paddingHorizontal: 16, paddingBottom: 8, gap: 10 }}>
            <View style={styles.searchBox}>
              <Search size={16} color={Theme.colors.text.muted} />
              <TextInput
                style={styles.searchInput}
                placeholder={
                  activeTab === 'vouchers'
                    ? 'Search voucher #, account, opposite account, reference...'
                    : 'Search account name, city, phone...'
                }
                placeholderTextColor={Theme.colors.text.muted}
                value={searchQuery}
                onChangeText={setSearchQuery}
              />
            </View>

            {activeTab === 'vouchers' ? (
              <ScrollView horizontal showsHorizontalScrollIndicator={false}>
                <TouchableOpacity
                  onPress={() => setSelectedVoucherType('ALL')}
                  style={[styles.chip, selectedVoucherType === 'ALL' && styles.chipActive]}
                >
                  <Text style={[styles.chipText, selectedVoucherType === 'ALL' && styles.chipTextActive]}>ALL VOUCHERS</Text>
                </TouchableOpacity>
                {voucherTypes.map((t) => (
                  <TouchableOpacity
                    key={t}
                    onPress={() => setSelectedVoucherType(t === selectedVoucherType ? 'ALL' : t)}
                    style={[styles.chip, selectedVoucherType === t && styles.chipActive]}
                  >
                    <Text style={[styles.chipText, selectedVoucherType === t && styles.chipTextActive]}>{t}</Text>
                  </TouchableOpacity>
                ))}
              </ScrollView>
            ) : (
              <ScrollView horizontal showsHorizontalScrollIndicator={false}>
                <TouchableOpacity
                  onPress={() => setSelectedGroup('ALL')}
                  style={[styles.chip, selectedGroup === 'ALL' && styles.chipActive]}
                >
                  <Text style={[styles.chipText, selectedGroup === 'ALL' && styles.chipTextActive]}>ALL GROUPS</Text>
                </TouchableOpacity>
                {accountGroups.map((g) => (
                  <TouchableOpacity
                    key={g}
                    onPress={() => setSelectedGroup(g === selectedGroup ? 'ALL' : g)}
                    style={[styles.chip, selectedGroup === g && styles.chipActive]}
                  >
                    <Text style={[styles.chipText, selectedGroup === g && styles.chipTextActive]}>{g}</Text>
                  </TouchableOpacity>
                ))}
              </ScrollView>
            )}
          </View>

          {activeTab === 'vouchers' ? (
            <FlatList
              data={filteredTransactions}
              keyExtractor={(item) => String(item.id)}
              refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={Theme.colors.text.primary} />}
              contentContainerStyle={{ paddingHorizontal: 16, paddingBottom: 40, gap: 8 }}
              renderItem={({ item }) => (
                <View style={styles.transRow}>
                  <View style={{ flex: 1, marginRight: 12 }}>
                    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
                      <Text style={{ fontSize: 13, fontWeight: '800', color: Theme.colors.text.primary }}>
                        {item.account_name}
                      </Text>
                      <Badge variant="outline" className="border-border bg-muted/40 px-1.5 py-0">
                        <Text style={{ fontSize: 9, fontWeight: '800', color: Theme.colors.text.primary }}>
                          {item.voucher_type_name || item.voucher_type}
                        </Text>
                      </Badge>
                    </View>
                    <Text style={{ fontSize: 11, color: Theme.colors.text.muted, marginTop: 3 }}>
                      Voucher: {item.voucher_no.trim()} • {item.voucher_date} • Vs: {item.oppAccount}
                      {item.reference ? ` • Ref: ${item.reference}` : ''}
                    </Text>
                  </View>

                  <View style={{ alignItems: 'flex-end' }}>
                    {Number(item.credit_amount) > 0 ? (
                      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 4 }}>
                        <ArrowUpRight size={13} color={Theme.colors.status.error} />
                        <Text style={{ fontSize: 14, fontWeight: '900', color: Theme.colors.status.error }}>
                          ₹{formatIndianCurrency(Number(item.credit_amount))} Cr
                        </Text>
                      </View>
                    ) : (
                      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 4 }}>
                        <ArrowDownLeft size={13} color={Theme.colors.status.success} />
                        <Text style={{ fontSize: 14, fontWeight: '900', color: Theme.colors.status.success }}>
                          ₹{formatIndianCurrency(Number(item.debit_amount))} Dr
                        </Text>
                      </View>
                    )}
                  </View>
                </View>
              )}
              ListEmptyComponent={
                <View style={{ padding: 40, alignItems: 'center' }}>
                  <FileText size={36} color={Theme.colors.border} />
                  <Text style={{ color: Theme.colors.text.muted, marginTop: 10, fontSize: 13, fontWeight: '600' }}>
                    No vouchers found matching search
                  </Text>
                </View>
              }
            />
          ) : (
            <FlatList
              data={filteredAccounts}
              keyExtractor={(item) => String(item.id)}
              refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={Theme.colors.text.primary} />}
              contentContainerStyle={{ paddingHorizontal: 16, paddingBottom: 40, gap: 8 }}
              renderItem={({ item }) => (
                <TouchableOpacity
                  onPress={() => {
                    setSelectedAccountId(item.ornate_id);
                    setActiveTab('summary');
                  }}
                  style={styles.transRow}
                >
                  <View style={{ flex: 1, marginRight: 12 }}>
                    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
                      <Text style={{ fontSize: 13, fontWeight: '800', color: Theme.colors.text.primary }}>
                        {item.name}
                      </Text>
                      <Badge variant="outline" className="border-border bg-muted/40 px-1.5 py-0">
                        <Text style={{ fontSize: 9, fontWeight: '800', color: Theme.colors.text.primary }}>
                          {item.group_name || item.account_type || 'Ledger'}
                        </Text>
                      </Badge>
                    </View>
                    <Text style={{ fontSize: 11, color: Theme.colors.text.muted, marginTop: 3 }}>
                      ID: {item.ornate_id}
                      {item.city ? ` • ${item.city}` : ''}
                      {item.gstin ? ` • GSTIN: ${item.gstin}` : ''}
                      {' • Tap to open Bank Book'}
                    </Text>
                  </View>

                  <View style={{ alignItems: 'flex-end' }}>
                    <Text style={{ fontSize: 14, fontWeight: '900', color: Number(item.current_balance) >= 0 ? Theme.colors.status.success : Theme.colors.status.error }}>
                      ₹{formatDrCr(Number(item.current_balance) || 0)}
                    </Text>
                    <Text style={{ fontSize: 9, color: Theme.colors.text.muted, marginTop: 2 }}>
                      Opening: ₹{formatDrCr(Number(item.opening_balance) || 0)}
                    </Text>
                  </View>
                </TouchableOpacity>
              )}
              ListEmptyComponent={
                <View style={{ padding: 40, alignItems: 'center' }}>
                  <Building2 size={36} color={Theme.colors.border} />
                  <Text style={{ color: Theme.colors.text.muted, marginTop: 10, fontSize: 13, fontWeight: '600' }}>
                    No ledger accounts found matching search
                  </Text>
                </View>
              }
            />
          )}
        </>
      )}

      {/* Modals */}
      <AccountPickerModal
        visible={showAccountPicker}
        accounts={accounts}
        selectedAccountId={selectedAccount?.ornate_id || 2}
        onSelect={setSelectedAccountId}
        onClose={() => setShowAccountPicker(false)}
      />

      <PeriodicGraphModal
        visible={showGraphModal}
        accountName={selectedAccount?.name || 'HDFC BANK -6619'}
        periods={summaryResult.periods}
        onClose={() => setShowGraphModal(false)}
      />

      <ZoomPeriodModal
        visible={!!zoomPeriod}
        accountName={selectedAccount?.name || 'HDFC BANK -6619'}
        period={zoomPeriod}
        allExpenses={expenses}
        onExportPeriodCsv={handleExportPeriodCsv}
        onClose={() => setZoomPeriod(null)}
      />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: Theme.colors.background,
  },
  header: {
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: Theme.colors.border,
    backgroundColor: Theme.colors.surface,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 10,
  },
  backBtn: {
    padding: 8,
    borderRadius: 8,
    backgroundColor: Theme.colors.background,
    borderWidth: 1,
    borderColor: Theme.colors.border,
  },
  title: {
    fontSize: 16,
    fontWeight: '900',
    color: Theme.colors.text.primary,
  },
  iconBtn: {
    padding: 8,
    borderRadius: 8,
    backgroundColor: Theme.colors.background,
    borderWidth: 1,
    borderColor: Theme.colors.border,
  },
  graphBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 10,
    paddingVertical: 8,
    borderRadius: 8,
    backgroundColor: Theme.colors.background,
    borderWidth: 1,
    borderColor: Theme.colors.border,
  },
  graphBtnText: {
    fontSize: 12,
    fontWeight: '800',
    color: Theme.colors.text.primary,
  },
  exportBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 8,
    backgroundColor: Theme.colors.text.primary,
  },
  exportBtnText: {
    fontSize: 12,
    fontWeight: '800',
    color: Theme.colors.text.black,
  },
  tabsRow: {
    flexDirection: 'row',
    paddingHorizontal: 16,
    paddingVertical: 10,
    gap: 8,
  },
  tabBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    paddingVertical: 8,
    borderRadius: 10,
    backgroundColor: Theme.colors.surface,
    borderWidth: 1,
    borderColor: Theme.colors.border,
  },
  tabBtnActive: {
    backgroundColor: Theme.colors.text.primary,
    borderColor: Theme.colors.text.primary,
  },
  tabBtnText: {
    fontSize: 11,
    fontWeight: '700',
    color: Theme.colors.text.secondary,
  },
  tabBtnTextActive: {
    color: Theme.colors.text.black,
  },
  controlsCard: {
    backgroundColor: Theme.colors.surface,
    borderWidth: 1,
    borderColor: Theme.colors.border,
    borderRadius: 14,
    padding: 12,
  },
  accountSelectorBtn: {
    flex: 1,
    minWidth: 230,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: Theme.colors.background,
    borderWidth: 1,
    borderColor: Theme.colors.border,
    borderRadius: 10,
    paddingHorizontal: 12,
    paddingVertical: 8,
    gap: 8,
  },
  periodSegmented: {
    flexDirection: 'row',
    backgroundColor: Theme.colors.background,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: Theme.colors.border,
    padding: 3,
    gap: 2,
  },
  periodSegBtn: {
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 7,
  },
  periodSegBtnActive: {
    backgroundColor: Theme.colors.text.primary,
  },
  periodSegText: {
    fontSize: 11,
    fontWeight: '700',
    color: Theme.colors.text.secondary,
  },
  periodSegTextActive: {
    color: Theme.colors.text.black,
    fontWeight: '800',
  },
  bannerCard: {
    backgroundColor: Theme.colors.surface,
    borderWidth: 1,
    borderColor: Theme.colors.border,
    borderRadius: 14,
    padding: 14,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    flexWrap: 'wrap',
    gap: 12,
  },
  tableContainer: {
    backgroundColor: Theme.colors.surface,
    borderWidth: 1,
    borderColor: Theme.colors.border,
    borderRadius: 14,
    overflow: 'hidden',
  },
  tableHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: Theme.colors.background,
    borderBottomWidth: 1,
    borderBottomColor: Theme.colors.border,
    paddingVertical: 10,
    paddingHorizontal: 10,
  },
  thCell: {
    fontSize: 10,
    fontWeight: '800',
    color: Theme.colors.text.secondary,
    textTransform: 'uppercase',
    letterSpacing: 0.4,
  },
  tableRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 10,
    paddingHorizontal: 10,
    borderBottomWidth: 1,
    borderBottomColor: Theme.colors.border,
  },
  tdCell: {
    fontSize: 12,
    color: Theme.colors.text.primary,
    paddingRight: 4,
  },
  zoomRowBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 6,
    backgroundColor: Theme.colors.background,
    borderWidth: 1,
    borderColor: Theme.colors.border,
  },
  tableFooterRow: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: Theme.colors.background,
    borderTopWidth: 2,
    borderTopColor: Theme.colors.border,
    paddingVertical: 12,
    paddingHorizontal: 10,
  },
  searchBox: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: Theme.colors.surface,
    borderWidth: 1,
    borderColor: Theme.colors.border,
    borderRadius: 10,
    paddingHorizontal: 12,
    height: 40,
  },
  searchInput: {
    flex: 1,
    fontSize: 12,
    fontWeight: '600',
    color: Theme.colors.text.primary,
  },
  chip: {
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 8,
    backgroundColor: Theme.colors.background,
    borderWidth: 1,
    borderColor: Theme.colors.border,
    marginRight: 6,
  },
  chipActive: {
    backgroundColor: Theme.colors.text.primary,
    borderColor: Theme.colors.text.primary,
  },
  chipText: {
    fontSize: 10,
    fontWeight: '700',
    color: Theme.colors.text.secondary,
  },
  chipTextActive: {
    color: Theme.colors.text.black,
  },
  transRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: Theme.colors.surface,
    borderWidth: 1,
    borderColor: Theme.colors.border,
    borderRadius: 12,
    padding: 13,
  },
});
