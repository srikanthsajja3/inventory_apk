import React, { useState, useMemo } from 'react';
import {
  Modal,
  View,
  Text,
  TouchableOpacity,
  TextInput,
  ScrollView,
  FlatList,
  StyleSheet,
  Platform,
} from 'react-native';
import {
  X,
  Search,
  BarChart3,
  PieChart,
  Table as TableIcon,
  TrendingUp,
  Download,
  Check,
  Wallet,
} from 'lucide-react-native';
import { Theme } from '../theme';
import { Badge } from './ui/badge';
import { SparkLineChart } from './ui/sparkline';
import { CategoryDonutChart } from './ui/bank-book-charts';
import {
  AccountRecord,
  ExpenseVoucherItem,
  SummaryPeriodRow,
  formatIndianCurrency,
  formatDrCr,
} from '../utils/bankBookUtils';

/* -------------------------------------------------------------------------- */
/*  1. Account Picker Modal (Prioritizes Bank & Cash like Ornate NX dropdown) */
/* -------------------------------------------------------------------------- */

export const AccountPickerModal: React.FC<{
  visible: boolean;
  accounts: AccountRecord[];
  selectedAccountId: number;
  onSelect: (ornateId: number) => void;
  onClose: () => void;
}> = ({ visible, accounts, selectedAccountId, onSelect, onClose }) => {
  const [query, setQuery] = useState('');

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return accounts;
    return accounts.filter(
      (a) =>
        (a.name || '').toLowerCase().includes(q) ||
        (a.group_name || '').toLowerCase().includes(q) ||
        String(a.ornate_id).includes(q)
    );
  }, [accounts, query]);

  return (
    <Modal visible={visible} animationType="fade" transparent onRequestClose={onClose}>
      <View style={styles.overlayCenter}>
        <View style={[styles.dialogCard, { maxHeight: '85%', maxWidth: 620 }]}>
          <View style={styles.modalHeader}>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
              <Wallet size={18} color={Theme.colors.text.primary} />
              <Text style={styles.modalTitle}>Select Account Ledger</Text>
              <Badge variant="outline" className="border-border bg-muted/40 px-2 py-0">
                <Text style={{ fontSize: 10, fontWeight: '800', color: Theme.colors.text.primary }}>
                  {filtered.length}
                </Text>
              </Badge>
            </View>
            <TouchableOpacity onPress={onClose} style={styles.closeBtn}>
              <X size={18} color={Theme.colors.text.secondary} />
            </TouchableOpacity>
          </View>

          <View style={styles.searchBar}>
            <Search size={15} color={Theme.colors.text.muted} />
            <TextInput
              style={styles.searchInput}
              placeholder="Search account name, group (Bank, Cash, Expenses...), or ID..."
              placeholderTextColor={Theme.colors.text.muted}
              value={query}
              onChangeText={setQuery}
              autoFocus={Platform.OS === 'web'}
            />
          </View>

          <FlatList
            data={filtered}
            keyExtractor={(item) => String(item.ornate_id)}
            style={{ marginTop: 10 }}
            contentContainerStyle={{ gap: 6, paddingBottom: 16 }}
            renderItem={({ item }) => {
              const isSelected = item.ornate_id === selectedAccountId;
              return (
                <TouchableOpacity
                  onPress={() => {
                    onSelect(item.ornate_id);
                    onClose();
                  }}
                  style={[styles.accountOption, isSelected && styles.accountOptionActive]}
                >
                  <View style={{ flex: 1, marginRight: 10 }}>
                    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6, flexWrap: 'wrap' }}>
                      <Text style={{ fontSize: 13, fontWeight: '800', color: Theme.colors.text.primary }}>
                        {item.name}
                      </Text>
                      <Badge variant="outline" className="border-border bg-muted/40 px-1.5 py-0">
                        <Text style={{ fontSize: 9, fontWeight: '700', color: Theme.colors.text.secondary }}>
                          {item.group_name || item.account_type || 'Ledger'}
                        </Text>
                      </Badge>
                    </View>
                    <Text style={{ fontSize: 10, color: Theme.colors.text.muted, marginTop: 2 }}>
                      ID: {item.ornate_id} • Opening: ₹{formatDrCr(Number(item.opening_balance) || 0)}
                    </Text>
                  </View>
                  {isSelected && <Check size={16} color={Theme.colors.status.success} />}
                </TouchableOpacity>
              );
            }}
          />
        </View>
      </View>
    </Modal>
  );
};

/* -------------------------------------------------------------------------- */
/*  2. Periodic Trend Graph Modal                                             */
/* -------------------------------------------------------------------------- */

export const PeriodicGraphModal: React.FC<{
  visible: boolean;
  accountName: string;
  periods: SummaryPeriodRow[];
  onClose: () => void;
}> = ({ visible, accountName, periods, onClose }) => {
  const [plotMode, setPlotMode] = useState<'bar' | 'line'>('bar');
  const [activeIdx, setActiveIdx] = useState<number | null>(null);

  const labels = useMemo(() => periods.map((p) => p.shortName), [periods]);
  const drData = useMemo(() => periods.map((p) => p.drAmt), [periods]);
  const crData = useMemo(() => periods.map((p) => p.crAmt), [periods]);
  const balData = useMemo(() => periods.map((p) => p.clBal), [periods]);

  const currentIdx =
    activeIdx !== null && periods[activeIdx]
      ? activeIdx
      : Math.max(0, periods.findLastIndex((p) => p.txns.length > 0));
  const activePeriod = periods[currentIdx];

  const formatShort = (val: number) => {
    const abs = Math.abs(val);
    const sign = val < 0 ? '-' : '';
    if (abs >= 10000000) return `${sign}₹${(abs / 10000000).toFixed(2)}Cr`;
    if (abs >= 100000) return `${sign}₹${(abs / 100000).toFixed(1)}L`;
    return `${sign}₹${Math.round(abs).toLocaleString('en-IN')}`;
  };

  return (
    <Modal visible={visible} animationType="fade" transparent onRequestClose={onClose}>
      <View style={styles.overlayCenter}>
        <View style={[styles.dialogCard, { maxWidth: 840, maxHeight: '90%' }]}>
          <View style={styles.modalHeader}>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8, flex: 1 }}>
              <BarChart3 size={18} color={Theme.colors.text.primary} />
              <Text style={styles.modalTitle} numberOfLines={1}>
                Sparkline Analytics — {accountName}
              </Text>
            </View>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
              {/* Plot Type Switch (MUI Sparkline Bar vs Area Line) */}
              <View style={{ flexDirection: 'row', backgroundColor: Theme.colors.surface, borderRadius: 8, padding: 2, borderWidth: 1, borderColor: Theme.colors.border }}>
                <TouchableOpacity
                  onPress={() => setPlotMode('bar')}
                  style={{
                    paddingHorizontal: 8,
                    paddingVertical: 4,
                    borderRadius: 6,
                    backgroundColor: plotMode === 'bar' ? Theme.colors.text.primary : 'transparent',
                  }}
                >
                  <Text style={{ fontSize: 10, fontWeight: '800', color: plotMode === 'bar' ? Theme.colors.text.black : Theme.colors.text.muted }}>
                    Bar
                  </Text>
                </TouchableOpacity>
                <TouchableOpacity
                  onPress={() => setPlotMode('line')}
                  style={{
                    paddingHorizontal: 8,
                    paddingVertical: 4,
                    borderRadius: 6,
                    backgroundColor: plotMode === 'line' ? Theme.colors.text.primary : 'transparent',
                  }}
                >
                  <Text style={{ fontSize: 10, fontWeight: '800', color: plotMode === 'line' ? Theme.colors.text.black : Theme.colors.text.muted }}>
                    Area
                  </Text>
                </TouchableOpacity>
              </View>

              <TouchableOpacity onPress={onClose} style={styles.closeBtn}>
                <X size={18} color={Theme.colors.text.secondary} />
              </TouchableOpacity>
            </View>
          </View>

          <ScrollView contentContainerStyle={{ gap: 12, paddingTop: 10 }}>
            {/* Synchronized Active Period Inspector */}
            {activePeriod && (
              <View style={styles.miniStatsRow}>
                <View style={styles.miniStatBox}>
                  <Text style={styles.miniStatLabel}>Selected Period</Text>
                  <Text style={styles.miniStatVal}>{activePeriod.name}</Text>
                </View>
                <View style={styles.miniStatBox}>
                  <Text style={[styles.miniStatLabel, { color: Theme.colors.status.success }]}>Debit (Inflow)</Text>
                  <Text style={[styles.miniStatVal, { color: Theme.colors.status.success }]}>
                    ₹{formatIndianCurrency(activePeriod.drAmt)}
                  </Text>
                </View>
                <View style={styles.miniStatBox}>
                  <Text style={[styles.miniStatLabel, { color: Theme.colors.status.error }]}>Credit (Outflow)</Text>
                  <Text style={[styles.miniStatVal, { color: Theme.colors.status.error }]}>
                    ₹{formatIndianCurrency(activePeriod.crAmt)}
                  </Text>
                </View>
                <View style={styles.miniStatBox}>
                  <Text style={[styles.miniStatLabel, { color: Theme.colors.status.info }]}>Closing Balance</Text>
                  <Text style={styles.miniStatVal}>₹{formatDrCr(activePeriod.clBal)}</Text>
                </View>
              </View>
            )}

            {/* Debit & Credit Sparklines Side-by-Side */}
            <View style={{ flexDirection: 'row', gap: 12, flexWrap: 'wrap' }}>
              <View style={[styles.chartPanel, { flex: 1, minWidth: 260 }]}>
                <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 6 }}>
                  <Text style={[styles.chartPanelTitle, { marginBottom: 0, color: Theme.colors.status.success }]}>
                    Debit (Inflow) Trend
                  </Text>
                  <Text style={{ fontSize: 10, fontWeight: '800', color: Theme.colors.status.success }}>
                    {activePeriod ? formatShort(activePeriod.drAmt) : ''}
                  </Text>
                </View>
                <SparkLineChart
                  data={drData}
                  labels={labels}
                  plotType={plotMode}
                  area={plotMode === 'line'}
                  curve="natural"
                  height={95}
                  showHighlight
                  showTooltip
                  selectedIndex={currentIdx}
                  onSelectIndex={setActiveIdx}
                  color={Theme.colors.status.success}
                  valueFormatter={formatShort}
                />
              </View>

              <View style={[styles.chartPanel, { flex: 1, minWidth: 260 }]}>
                <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 6 }}>
                  <Text style={[styles.chartPanelTitle, { marginBottom: 0, color: Theme.colors.status.error }]}>
                    Credit (Outflow) Trend
                  </Text>
                  <Text style={{ fontSize: 10, fontWeight: '800', color: Theme.colors.status.error }}>
                    {activePeriod ? formatShort(activePeriod.crAmt) : ''}
                  </Text>
                </View>
                <SparkLineChart
                  data={crData}
                  labels={labels}
                  plotType={plotMode}
                  area={plotMode === 'line'}
                  curve="natural"
                  height={95}
                  showHighlight
                  showTooltip
                  selectedIndex={currentIdx}
                  onSelectIndex={setActiveIdx}
                  color={Theme.colors.status.error}
                  valueFormatter={formatShort}
                />
              </View>
            </View>

            {/* Closing Balance Trajectory */}
            <View style={styles.chartPanel}>
              <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8 }}>
                <Text style={[styles.chartPanelTitle, { marginBottom: 0 }]}>Closing Balance Trajectory</Text>
                <Text style={{ fontSize: 10, color: Theme.colors.text.muted }}>Hover or tap to scrub across periods</Text>
              </View>
              <SparkLineChart
                data={balData}
                labels={labels}
                plotType="line"
                area
                curve="natural"
                height={110}
                showHighlight
                showTooltip
                selectedIndex={currentIdx}
                onSelectIndex={setActiveIdx}
                color={Theme.colors.status.info}
                valueFormatter={(val) => `₹${formatDrCr(val)}`}
              />
              <View style={{ flexDirection: 'row', justifyContent: 'space-between', marginTop: 6, paddingTop: 6, borderTopWidth: 1, borderTopColor: Theme.colors.border }}>
                {periods.map((p, idx) => (
                  <TouchableOpacity key={p.index} onPress={() => setActiveIdx(idx)}>
                    <Text style={{
                      fontSize: 9,
                      fontWeight: currentIdx === idx ? '900' : '600',
                      color: currentIdx === idx ? Theme.colors.text.primary : Theme.colors.text.muted,
                    }}>
                      {p.shortName}
                    </Text>
                  </TouchableOpacity>
                ))}
              </View>
            </View>
          </ScrollView>
        </View>
      </View>
    </Modal>
  );
};

/* -------------------------------------------------------------------------- */
/*  3. Zoom / Period Drill-Down Modal (Expenses, Vouchers, Cash Flow)         */
/* -------------------------------------------------------------------------- */

export const ZoomPeriodModal: React.FC<{
  visible: boolean;
  accountName: string;
  period: SummaryPeriodRow | null;
  allExpenses: ExpenseVoucherItem[];
  onExportPeriodCsv: (period: SummaryPeriodRow) => void;
  onClose: () => void;
}> = ({ visible, accountName, period, allExpenses, onExportPeriodCsv, onClose }) => {
  const [zoomTab, setZoomTab] = useState<'expenses' | 'vouchers' | 'cashflow'>('vouchers');
  const [searchQuery, setSearchQuery] = useState('');
  const [dailyIdx, setDailyIdx] = useState<number | null>(null);

  // Expense analytics for the selected period
  const expenseAnalytics = useMemo(() => {
    if (!period) return null;
    const monthExpenses = allExpenses.filter((e) => e.date >= period.start && e.date <= period.end);
    let total = 0;
    let paidBank = 0;
    let paidCash = 0;
    const catMap: Record<string, number> = {};
    const headMap: Record<string, number> = {};

    monthExpenses.forEach((e) => {
      total += e.amount;
      const pv = e.paidVia.toLowerCase();
      if (pv.includes('bank') || pv.includes('hdfc')) {
        paidBank += e.amount;
      } else {
        paidCash += e.amount;
      }
      catMap[e.category] = (catMap[e.category] || 0) + e.amount;
      headMap[e.accName] = (headMap[e.accName] || 0) + e.amount;
    });

    const categories = Object.entries(catMap)
      .sort((a, b) => b[1] - a[1])
      .map(([label, value]) => ({ label, value }));

    const topHeads = Object.entries(headMap)
      .sort((a, b) => b[1] - a[1])
      .slice(0, 7);

    return {
      list: monthExpenses,
      total,
      paidBank,
      paidCash,
      categories,
      topHeads,
    };
  }, [period, allExpenses]);

  // Voucher ledger rows with running balance & search filter
  const vouchersWithBalance = useMemo(() => {
    if (!period) return [];
    let running = period.opBal;
    const enriched = period.txns.map((t) => {
      const dr = Number(t.debit_amount) || 0;
      const cr = Number(t.credit_amount) || 0;
      running = running + dr - cr;
      return { ...t, dr, cr, runningBal: running };
    });

    const q = searchQuery.trim().toLowerCase();
    if (!q) return enriched;
    return enriched.filter(
      (t) =>
        (t.voucher_no || '').toLowerCase().includes(q) ||
        (t.oppAccount || '').toLowerCase().includes(q) ||
        (t.reference || '').toLowerCase().includes(q) ||
        (t.voucher_date || '').includes(q)
    );
  }, [period, searchQuery]);

  // Daily Cash Flow & Top Opposite Parties for the period
  const cashFlowStats = useMemo(() => {
    if (!period) return { dailySeries: [], balanceSeries: [], dateLabels: [], topReceipts: [], topPayments: [] };
    const dateMap: Record<string, { dr: number; cr: number }> = {};
    const receiptsMap: Record<string, number> = {};
    const paymentsMap: Record<string, number> = {};

    period.txns.forEach((t) => {
      const dr = Number(t.debit_amount) || 0;
      const cr = Number(t.credit_amount) || 0;
      if (!dateMap[t.voucher_date]) dateMap[t.voucher_date] = { dr: 0, cr: 0 };
      dateMap[t.voucher_date].dr += dr;
      dateMap[t.voucher_date].cr += cr;

      const party = t.oppAccount || 'General Account';
      if (dr > 0) receiptsMap[party] = (receiptsMap[party] || 0) + dr;
      if (cr > 0) paymentsMap[party] = (paymentsMap[party] || 0) + cr;
    });

    const sortedDates = Object.keys(dateMap).sort();
    let running = period.opBal;
    const dailySeries: { label: string; dr: number; cr: number }[] = [];
    const balanceSeries: number[] = [];
    const dateLabels: string[] = [];

    sortedDates.forEach((dt) => {
      const [, m, d] = dt.split('-');
      const short = `${d}/${m}`;
      const { dr, cr } = dateMap[dt];
      running = running + dr - cr;
      dailySeries.push({ label: short, dr, cr });
      balanceSeries.push(running);
      dateLabels.push(short);
    });

    const topReceipts = Object.entries(receiptsMap).sort((a, b) => b[1] - a[1]).slice(0, 5);
    const topPayments = Object.entries(paymentsMap).sort((a, b) => b[1] - a[1]).slice(0, 5);

    return { dailySeries, balanceSeries, dateLabels, topReceipts, topPayments };
  }, [period]);

  if (!period) return null;

  return (
    <Modal visible={visible} animationType="slide" transparent onRequestClose={onClose}>
      <View style={styles.overlayCenter}>
        <View style={[styles.dialogCard, { maxWidth: 960, height: '90%' }]}>
          {/* Header */}
          <View style={styles.modalHeader}>
            <View style={{ flex: 1, marginRight: 10 }}>
              <Text style={{ fontSize: 10, fontWeight: '800', color: Theme.colors.status.info, textTransform: 'uppercase' }}>
                {accountName} • {period.start} to {period.end}
              </Text>
              <Text style={styles.modalTitle}>
                {period.name} — Period Drill-Down
              </Text>
            </View>
            <TouchableOpacity onPress={onClose} style={styles.closeBtn}>
              <X size={18} color={Theme.colors.text.secondary} />
            </TouchableOpacity>
          </View>

          {/* 4 Mini Stats */}
          <View style={styles.miniStatsRow}>
            <View style={styles.miniStatBox}>
              <Text style={styles.miniStatLabel}>Period Opening</Text>
              <Text style={styles.miniStatVal}>₹{formatDrCr(period.opBal)}</Text>
            </View>
            <View style={styles.miniStatBox}>
              <Text style={[styles.miniStatLabel, { color: Theme.colors.status.success }]}>Total Debits (Dr)</Text>
              <Text style={[styles.miniStatVal, { color: Theme.colors.status.success }]}>
                ₹{formatIndianCurrency(period.drAmt)}
              </Text>
            </View>
            <View style={styles.miniStatBox}>
              <Text style={[styles.miniStatLabel, { color: Theme.colors.status.error }]}>Total Credits (Cr)</Text>
              <Text style={[styles.miniStatVal, { color: Theme.colors.status.error }]}>
                ₹{formatIndianCurrency(period.crAmt)}
              </Text>
            </View>
            <View style={styles.miniStatBox}>
              <Text style={[styles.miniStatLabel, { color: Theme.colors.status.info }]}>Period Closing</Text>
              <Text style={[styles.miniStatVal, { color: Theme.colors.text.primary }]}>
                ₹{formatDrCr(period.clBal)}
              </Text>
            </View>
          </View>

          {/* Zoom Tabs */}
          <View style={styles.zoomTabsRow}>
            <TouchableOpacity
              onPress={() => setZoomTab('vouchers')}
              style={[styles.zoomTabBtn, zoomTab === 'vouchers' && styles.zoomTabBtnActive]}
            >
              <TableIcon size={13} color={zoomTab === 'vouchers' ? Theme.colors.text.black : Theme.colors.text.secondary} />
              <Text style={[styles.zoomTabText, zoomTab === 'vouchers' && styles.zoomTabTextActive]}>
                Vouchers Daybook ({period.txns.length})
              </Text>
            </TouchableOpacity>

            <TouchableOpacity
              onPress={() => setZoomTab('expenses')}
              style={[styles.zoomTabBtn, zoomTab === 'expenses' && styles.zoomTabBtnActive]}
            >
              <PieChart size={13} color={zoomTab === 'expenses' ? Theme.colors.text.black : Theme.colors.text.secondary} />
              <Text style={[styles.zoomTabText, zoomTab === 'expenses' && styles.zoomTabTextActive]}>
                Expenses ({expenseAnalytics?.list.length || 0})
              </Text>
            </TouchableOpacity>

            <TouchableOpacity
              onPress={() => setZoomTab('cashflow')}
              style={[styles.zoomTabBtn, zoomTab === 'cashflow' && styles.zoomTabBtnActive]}
            >
              <TrendingUp size={13} color={zoomTab === 'cashflow' ? Theme.colors.text.black : Theme.colors.text.secondary} />
              <Text style={[styles.zoomTabText, zoomTab === 'cashflow' && styles.zoomTabTextActive]}>
                Cash Flow Trend
              </Text>
            </TouchableOpacity>
          </View>

          {/* Tab Content */}
          {zoomTab === 'vouchers' && (
            <View style={{ flex: 1 }}>
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8, marginBottom: 10 }}>
                <View style={[styles.searchBar, { flex: 1 }]}>
                  <Search size={14} color={Theme.colors.text.muted} />
                  <TextInput
                    style={styles.searchInput}
                    placeholder="Search voucher #, opposite account, or reference..."
                    placeholderTextColor={Theme.colors.text.muted}
                    value={searchQuery}
                    onChangeText={setSearchQuery}
                  />
                </View>
                <TouchableOpacity onPress={() => onExportPeriodCsv(period)} style={styles.exportSmallBtn}>
                  <Download size={13} color={Theme.colors.text.black} />
                  <Text style={{ fontSize: 11, fontWeight: '800', color: Theme.colors.text.black }}>CSV</Text>
                </TouchableOpacity>
              </View>

              <FlatList
                data={vouchersWithBalance}
                keyExtractor={(t) => t.id}
                contentContainerStyle={{ gap: 6, paddingBottom: 20 }}
                renderItem={({ item }) => (
                  <View style={styles.voucherRow}>
                    <View style={{ flex: 1, marginRight: 10 }}>
                      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6, flexWrap: 'wrap' }}>
                        <Text style={{ fontSize: 12, fontWeight: '800', color: Theme.colors.text.primary }}>
                          {item.oppAccount || 'General Account'}
                        </Text>
                        <Badge variant="outline" className="border-border bg-muted/40 px-1.5 py-0">
                          <Text style={{ fontSize: 9, fontWeight: '700', color: Theme.colors.text.secondary }}>
                            {item.voucher_no.trim()}
                          </Text>
                        </Badge>
                        {!!item.voucher_type_name && (
                          <Text style={{ fontSize: 9, color: Theme.colors.text.muted }}>{item.voucher_type_name}</Text>
                        )}
                      </View>
                      <Text style={{ fontSize: 10, color: Theme.colors.text.muted, marginTop: 2 }}>
                        {item.voucher_date}
                        {item.reference ? ` • Ref: ${item.reference}` : ''}
                      </Text>
                    </View>

                    <View style={{ alignItems: 'flex-end' }}>
                      {item.dr > 0 && (
                        <Text style={{ fontSize: 13, fontWeight: '900', color: Theme.colors.status.success }}>
                          +₹{formatIndianCurrency(item.dr)} Dr
                        </Text>
                      )}
                      {item.cr > 0 && (
                        <Text style={{ fontSize: 13, fontWeight: '900', color: Theme.colors.status.error }}>
                          -₹{formatIndianCurrency(item.cr)} Cr
                        </Text>
                      )}
                      <Text style={{ fontSize: 10, color: Theme.colors.text.muted, marginTop: 2 }}>
                        Bal: ₹{formatDrCr(item.runningBal)}
                      </Text>
                    </View>
                  </View>
                )}
                ListEmptyComponent={
                  <View style={{ padding: 36, alignItems: 'center' }}>
                    <Text style={{ fontSize: 12, color: Theme.colors.text.muted }}>
                      No vouchers found in this period
                    </Text>
                  </View>
                }
              />
            </View>
          )}

          {zoomTab === 'expenses' && expenseAnalytics && (
            <ScrollView contentContainerStyle={{ gap: 12, paddingBottom: 20 }}>
              {/* Expense KPIs */}
              <View style={{ flexDirection: 'row', gap: 8, flexWrap: 'wrap' }}>
                <View style={[styles.expKpiCard, { borderColor: 'rgba(239, 68, 68, 0.35)' }]}>
                  <Text style={styles.miniStatLabel}>Total Period Expenses</Text>
                  <Text style={[styles.expKpiVal, { color: Theme.colors.status.error }]}>
                    ₹{formatIndianCurrency(expenseAnalytics.total)}
                  </Text>
                  <Text style={{ fontSize: 10, color: Theme.colors.text.muted }}>
                    {expenseAnalytics.list.length} vouchers
                  </Text>
                </View>

                <View style={styles.expKpiCard}>
                  <Text style={styles.miniStatLabel}>Paid via Bank</Text>
                  <Text style={styles.expKpiVal}>₹{formatIndianCurrency(expenseAnalytics.paidBank)}</Text>
                  <Text style={{ fontSize: 10, color: Theme.colors.text.muted }}>
                    {expenseAnalytics.total > 0
                      ? `${((expenseAnalytics.paidBank / expenseAnalytics.total) * 100).toFixed(1)}% of total`
                      : '0%'}
                  </Text>
                </View>

                <View style={styles.expKpiCard}>
                  <Text style={styles.miniStatLabel}>Paid via Cash / Other</Text>
                  <Text style={styles.expKpiVal}>₹{formatIndianCurrency(expenseAnalytics.paidCash)}</Text>
                  <Text style={{ fontSize: 10, color: Theme.colors.text.muted }}>
                    {expenseAnalytics.total > 0
                      ? `${((expenseAnalytics.paidCash / expenseAnalytics.total) * 100).toFixed(1)}% of total`
                      : '0%'}
                  </Text>
                </View>
              </View>

              {/* Category Donut */}
              <View style={styles.chartPanel}>
                <Text style={styles.chartPanelTitle}>Expenses by Category</Text>
                <CategoryDonutChart
                  data={expenseAnalytics.categories}
                  formatValue={(v) => `₹${formatIndianCurrency(v)}`}
                />
              </View>

              {/* Top Expense Heads */}
              <View style={styles.chartPanel}>
                <Text style={styles.chartPanelTitle}>Top Expense Ledgers This Period</Text>
                {expenseAnalytics.topHeads.length === 0 ? (
                  <Text style={{ fontSize: 11, color: Theme.colors.text.muted }}>No expenses recorded</Text>
                ) : (
                  <View style={{ gap: 8 }}>
                    {expenseAnalytics.topHeads.map(([head, amt]) => {
                      const pct = Math.min(100, Math.round((amt / (expenseAnalytics.topHeads[0][1] || 1)) * 100));
                      return (
                        <View key={head} style={{ gap: 3 }}>
                          <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
                            <Text numberOfLines={1} style={{ fontSize: 11, fontWeight: '700', color: Theme.colors.text.primary, flex: 1, marginRight: 8 }}>
                              {head}
                            </Text>
                            <Text style={{ fontSize: 11, fontWeight: '800', color: Theme.colors.status.error }}>
                              ₹{formatIndianCurrency(amt)}
                            </Text>
                          </View>
                          <View style={{ height: 6, borderRadius: 3, backgroundColor: Theme.colors.background, overflow: 'hidden' }}>
                            <View style={{ width: `${pct}%`, height: '100%', backgroundColor: '#F43F5E', borderRadius: 3 }} />
                          </View>
                        </View>
                      );
                    })}
                  </View>
                )}
              </View>

              {/* Itemized Expense Vouchers */}
              <View style={styles.chartPanel}>
                <Text style={styles.chartPanelTitle}>Expense Vouchers ({expenseAnalytics.list.length})</Text>
                {expenseAnalytics.list.slice(0, 50).map((e) => (
                  <View key={e.id} style={styles.expRow}>
                    <View style={{ flex: 1, marginRight: 8 }}>
                      <Text style={{ fontSize: 12, fontWeight: '700', color: Theme.colors.text.primary }}>{e.accName}</Text>
                      <Text style={{ fontSize: 10, color: Theme.colors.text.muted }}>
                        {e.date} • {e.vouNo} • {e.category} • Paid via {e.paidVia}
                      </Text>
                    </View>
                    <Text style={{ fontSize: 12, fontWeight: '800', color: Theme.colors.status.error }}>
                      ₹{formatIndianCurrency(e.amount)}
                    </Text>
                  </View>
                ))}
              </View>
            </ScrollView>
          )}

          {zoomTab === 'cashflow' && (
            <ScrollView contentContainerStyle={{ gap: 12, paddingBottom: 20 }}>
              <View style={{ flexDirection: 'row', gap: 10, flexWrap: 'wrap' }}>
                <View style={[styles.chartPanel, { flex: 1, minWidth: 240 }]}>
                  <Text style={[styles.chartPanelTitle, { color: Theme.colors.status.success }]}>
                    Daily Deposits / Inflow (Dr)
                  </Text>
                  <SparkLineChart
                    data={cashFlowStats.dailySeries.map((d) => d.dr)}
                    labels={cashFlowStats.dateLabels}
                    plotType="bar"
                    height={95}
                    showHighlight
                    showTooltip
                    selectedIndex={dailyIdx}
                    onSelectIndex={setDailyIdx}
                    color={Theme.colors.status.success}
                    valueFormatter={(val) => `₹${formatIndianCurrency(val)}`}
                  />
                </View>

                <View style={[styles.chartPanel, { flex: 1, minWidth: 240 }]}>
                  <Text style={[styles.chartPanelTitle, { color: Theme.colors.status.error }]}>
                    Daily Payments / Outflow (Cr)
                  </Text>
                  <SparkLineChart
                    data={cashFlowStats.dailySeries.map((d) => d.cr)}
                    labels={cashFlowStats.dateLabels}
                    plotType="bar"
                    height={95}
                    showHighlight
                    showTooltip
                    selectedIndex={dailyIdx}
                    onSelectIndex={setDailyIdx}
                    color={Theme.colors.status.error}
                    valueFormatter={(val) => `₹${formatIndianCurrency(val)}`}
                  />
                </View>
              </View>

              {cashFlowStats.balanceSeries.length > 0 && (
                <View style={styles.chartPanel}>
                  <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 6 }}>
                    <Text style={[styles.chartPanelTitle, { marginBottom: 0 }]}>Daily Running Balance Trend</Text>
                    <Text style={{ fontSize: 10, color: Theme.colors.text.muted }}>Hover or tap to inspect</Text>
                  </View>
                  <SparkLineChart
                    data={cashFlowStats.balanceSeries}
                    labels={cashFlowStats.dateLabels}
                    plotType="line"
                    area
                    curve="natural"
                    height={100}
                    showHighlight
                    showTooltip
                    selectedIndex={dailyIdx}
                    onSelectIndex={setDailyIdx}
                    color={Theme.colors.status.info}
                    valueFormatter={(val) => `₹${formatDrCr(val)}`}
                  />
                </View>
              )}

              <View style={{ flexDirection: 'row', gap: 10, flexWrap: 'wrap' }}>
                <View style={[styles.chartPanel, { flex: 1, minWidth: 240 }]}>
                  <Text style={[styles.chartPanelTitle, { color: Theme.colors.status.success }]}>Top Inflow Sources (Dr)</Text>
                  {cashFlowStats.topReceipts.length === 0 ? (
                    <Text style={{ fontSize: 11, color: Theme.colors.text.muted }}>No receipts in this period</Text>
                  ) : (
                    cashFlowStats.topReceipts.map(([party, amt]) => (
                      <View key={party} style={styles.expRow}>
                        <Text numberOfLines={1} style={{ fontSize: 11, fontWeight: '600', color: Theme.colors.text.primary, flex: 1, marginRight: 8 }}>
                          {party}
                        </Text>
                        <Text style={{ fontSize: 11, fontWeight: '800', color: Theme.colors.status.success }}>
                          ₹{formatIndianCurrency(amt)}
                        </Text>
                      </View>
                    ))
                  )}
                </View>

                <View style={[styles.chartPanel, { flex: 1, minWidth: 240 }]}>
                  <Text style={[styles.chartPanelTitle, { color: Theme.colors.status.error }]}>Top Outflow Parties (Cr)</Text>
                  {cashFlowStats.topPayments.length === 0 ? (
                    <Text style={{ fontSize: 11, color: Theme.colors.text.muted }}>No payments in this period</Text>
                  ) : (
                    cashFlowStats.topPayments.map(([party, amt]) => (
                      <View key={party} style={styles.expRow}>
                        <Text numberOfLines={1} style={{ fontSize: 11, fontWeight: '600', color: Theme.colors.text.primary, flex: 1, marginRight: 8 }}>
                          {party}
                        </Text>
                        <Text style={{ fontSize: 11, fontWeight: '800', color: Theme.colors.status.error }}>
                          ₹{formatIndianCurrency(amt)}
                        </Text>
                      </View>
                    ))
                  )}
                </View>
              </View>
            </ScrollView>
          )}
        </View>
      </View>
    </Modal>
  );
};

const styles = StyleSheet.create({
  overlayCenter: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.72)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: 16,
  },
  dialogCard: {
    width: '100%',
    backgroundColor: Theme.colors.background,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: Theme.colors.border,
    padding: 16,
    overflow: 'hidden',
  },
  modalHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingBottom: 12,
    borderBottomWidth: 1,
    borderBottomColor: Theme.colors.border,
  },
  modalTitle: {
    fontSize: 15,
    fontWeight: '900',
    color: Theme.colors.text.primary,
  },
  closeBtn: {
    padding: 6,
    borderRadius: 8,
    backgroundColor: Theme.colors.surface,
    borderWidth: 1,
    borderColor: Theme.colors.border,
  },
  searchBar: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: Theme.colors.surface,
    borderWidth: 1,
    borderColor: Theme.colors.border,
    borderRadius: 10,
    paddingHorizontal: 12,
    height: 38,
    marginTop: 10,
  },
  searchInput: {
    flex: 1,
    fontSize: 12,
    fontWeight: '600',
    color: Theme.colors.text.primary,
  },
  accountOption: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: 12,
    borderRadius: 10,
    backgroundColor: Theme.colors.surface,
    borderWidth: 1,
    borderColor: Theme.colors.border,
  },
  accountOptionActive: {
    borderColor: Theme.colors.text.primary,
  },
  miniStatsRow: {
    flexDirection: 'row',
    gap: 8,
    marginVertical: 10,
    flexWrap: 'wrap',
  },
  miniStatBox: {
    flex: 1,
    minWidth: 120,
    backgroundColor: Theme.colors.surface,
    borderWidth: 1,
    borderColor: Theme.colors.border,
    borderRadius: 10,
    padding: 10,
  },
  miniStatLabel: {
    fontSize: 9,
    fontWeight: '700',
    color: Theme.colors.text.secondary,
    textTransform: 'uppercase',
  },
  miniStatVal: {
    fontSize: 13,
    fontWeight: '900',
    color: Theme.colors.text.primary,
    marginTop: 2,
  },
  zoomTabsRow: {
    flexDirection: 'row',
    gap: 8,
    marginBottom: 10,
  },
  zoomTabBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    paddingVertical: 8,
    borderRadius: 8,
    backgroundColor: Theme.colors.surface,
    borderWidth: 1,
    borderColor: Theme.colors.border,
  },
  zoomTabBtnActive: {
    backgroundColor: Theme.colors.text.primary,
    borderColor: Theme.colors.text.primary,
  },
  zoomTabText: {
    fontSize: 11,
    fontWeight: '700',
    color: Theme.colors.text.secondary,
  },
  zoomTabTextActive: {
    color: Theme.colors.text.black,
  },
  exportSmallBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 12,
    height: 38,
    marginTop: 10,
    borderRadius: 10,
    backgroundColor: Theme.colors.text.primary,
  },
  voucherRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: Theme.colors.surface,
    borderWidth: 1,
    borderColor: Theme.colors.border,
    borderRadius: 10,
    padding: 10,
  },
  chartPanel: {
    backgroundColor: Theme.colors.surface,
    borderWidth: 1,
    borderColor: Theme.colors.border,
    borderRadius: 12,
    padding: 12,
  },
  chartPanelTitle: {
    fontSize: 11,
    fontWeight: '800',
    color: Theme.colors.text.secondary,
    textTransform: 'uppercase',
    letterSpacing: 0.4,
    marginBottom: 8,
  },
  expKpiCard: {
    flex: 1,
    minWidth: 140,
    backgroundColor: Theme.colors.surface,
    borderWidth: 1,
    borderColor: Theme.colors.border,
    borderRadius: 10,
    padding: 10,
  },
  expKpiVal: {
    fontSize: 15,
    fontWeight: '900',
    color: Theme.colors.text.primary,
    marginTop: 2,
  },
  expRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 7,
    borderBottomWidth: 1,
    borderBottomColor: Theme.colors.border,
  },
});
