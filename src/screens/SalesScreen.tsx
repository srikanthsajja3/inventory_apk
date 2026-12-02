import React, { useState, useEffect, useMemo } from 'react';
import { StyleSheet, View, Text, FlatList, TouchableOpacity, ActivityIndicator, Alert, TextInput, Platform, ScrollView, RefreshControl } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { ArrowLeft, RefreshCw, ShoppingBag, Download, Calendar as CalendarIcon, Search, TrendingUp, Filter, FileText, ArrowUpRight, Coins } from 'lucide-react-native';
import * as FileSystem from 'expo-file-system/legacy';
import * as Sharing from 'expo-sharing';
import { supabase } from '../../supabase';
import { Theme } from '../theme';
import { SparkLineChart } from '../components/ui/sparkline';
import { Badge, Separator } from '../components/ui';

export default function SalesScreen({ onBack }: { onBack: () => void }) {
  const [items, setItems] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedPurity, setSelectedPurity] = useState<string>('ALL');
  const [selectedMonth, setSelectedMonth] = useState<string>('ALL');
  const [chartPlotType, setChartPlotType] = useState<'line' | 'bar'>('line');

  const fetchSalesData = async () => {
    try {
      if (!refreshing) setLoading(true);
      const { data, error } = await (supabase as any)
        .from('ornate_sales_items')
        .select('*')
        .order('invoice_date', { ascending: false });

      if (error) throw error;
      setItems(data || []);
    } catch (e: any) {
      console.error('Failed to load ornate sales items:', e.message);
      Alert.alert('Error', 'Failed to load sales data: ' + e.message);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  useEffect(() => {
    fetchSalesData();
  }, []);

  const onRefresh = () => {
    setRefreshing(true);
    fetchSalesData();
  };

  // Monthly aggregated intelligence
  const monthlyStats = useMemo(() => {
    const monthMap: Record<string, { count: number; revenue: number; netWt: number; grossWt: number; labour: number }> = {};
    const monthNames = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

    items.forEach((item) => {
      if (!item.invoice_date) return;
      const mKey = String(item.invoice_date).substring(0, 7);
      if (!monthMap[mKey]) {
        monthMap[mKey] = { count: 0, revenue: 0, netWt: 0, grossWt: 0, labour: 0 };
      }
      monthMap[mKey].count += Number(item.pcs) || 1;
      monthMap[mKey].revenue += Number(item.total_amount) || 0;
      monthMap[mKey].netWt += Number(item.net_weight) || 0;
      monthMap[mKey].grossWt += Number(item.gross_weight) || 0;
      monthMap[mKey].labour += Number(item.labour_amount) || 0;
    });

    return Object.keys(monthMap).sort().map(mKey => {
      const [y, m] = mKey.split('-');
      const label = `${monthNames[parseInt(m, 10) - 1]} '${y.slice(2)}`;
      return {
        month: mKey,
        label,
        ...monthMap[mKey]
      };
    });
  }, [items]);

  // Purity distribution
  const purityStats = useMemo(() => {
    const map: Record<string, { count: number; revenue: number; netWt: number }> = {};
    items.forEach(item => {
      const p = item.purity || 'Unknown';
      if (!map[p]) map[p] = { count: 0, revenue: 0, netWt: 0 };
      map[p].count += 1;
      map[p].revenue += Number(item.total_amount) || 0;
      map[p].netWt += Number(item.net_weight) || 0;
    });
    return map;
  }, [items]);

  // Total KPIs
  const totals = useMemo(() => {
    let rev = 0;
    let net = 0;
    let gross = 0;
    let labour = 0;
    items.forEach(i => {
      rev += Number(i.total_amount) || 0;
      net += Number(i.net_weight) || 0;
      gross += Number(i.gross_weight) || 0;
      labour += Number(i.labour_amount) || 0;
    });
    return {
      revenue: rev,
      netWeight: net,
      grossWeight: gross,
      labourAmount: labour,
      count: items.length,
      avgTicket: items.length > 0 ? rev / items.length : 0,
    };
  }, [items]);

  // Filtered List
  const filteredItems = useMemo(() => {
    return items.filter(item => {
      if (selectedPurity !== 'ALL' && item.purity !== selectedPurity) return false;
      if (selectedMonth !== 'ALL' && String(item.invoice_date).substring(0, 7) !== selectedMonth) return false;
      if (searchQuery.trim()) {
        const q = searchQuery.toLowerCase().trim();
        const inv = String(item.invoice_no || '').toLowerCase();
        const name = String(item.item_name || '').toLowerCase();
        const tag = String(item.tag_no || '').toLowerCase();
        if (!inv.includes(q) && !name.includes(q) && !tag.includes(q)) return false;
      }
      return true;
    });
  }, [items, selectedPurity, selectedMonth, searchQuery]);

  // Export CSV
  const handleExportCSV = async () => {
    try {
      const headers = ['Invoice No,Invoice Date,Item Name,Tag No,Purity,Gross Wt,Net Wt,Pcs,Metal Rate,Metal Amount,Labour,Total Amount\n'];
      const rows = filteredItems.map(i => 
        `"${i.invoice_no || ''}","${i.invoice_date || ''}","${i.item_name || ''}","${i.tag_no || ''}","${i.purity || ''}",${i.gross_weight || 0},${i.net_weight || 0},${i.pcs || 1},${i.metal_rate || 0},${i.metal_amount || 0},${i.labour_amount || 0},${i.total_amount || 0}\n`
      );
      const csvContent = headers.concat(rows).join('');

      if (Platform.OS === 'web') {
        const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
        const url = URL.createObjectURL(blob);
        const link = document.createElement('a');
        link.href = url;
        link.setAttribute('download', `Moksha_Sales_Report_${new Date().toISOString().slice(0, 10)}.csv`);
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
      } else {
        const path = `${FileSystem.documentDirectory}sales_report_${Date.now()}.csv`;
        await FileSystem.writeAsStringAsync(path, csvContent);
        await Sharing.shareAsync(path);
      }
    } catch (e: any) {
      Alert.alert('Export Error', e.message);
    }
  };

  const maxMonthRev = Math.max(...monthlyStats.map(m => m.revenue), 1);

  return (
    <SafeAreaView style={styles.container} edges={['top']}>
      {/* 1. Header Bar */}
      <View style={styles.header}>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
          <TouchableOpacity onPress={onBack} style={styles.backBtn}>
            <ArrowLeft size={18} color={Theme.colors.text.primary} />
          </TouchableOpacity>
          <View>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
              <Text style={styles.title}>Sales Intelligence</Text>
              <Badge variant="outline" className="border-border bg-muted/40 px-2 py-0.5">
                <Text style={{ fontSize: 9, fontWeight: '800', color: Theme.colors.text.primary }}>ADMIN</Text>
              </Badge>
              <Badge variant="outline" className="border-emerald-500/30 bg-emerald-500/10 px-2 py-0.5">
                <Text style={{ fontSize: 9, fontWeight: '900', color: Theme.colors.status.success }}>FY 2026-27</Text>
              </Badge>
            </View>
            <Text style={{ fontSize: 11, color: Theme.colors.text.muted, marginTop: 1 }}>
              Real-time Ornate ERP Invoiced Transactions
            </Text>
          </View>
        </View>

        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
          <TouchableOpacity onPress={onRefresh} style={styles.iconBtn}>
            <RefreshCw size={15} color={Theme.colors.text.secondary} />
          </TouchableOpacity>
          <TouchableOpacity onPress={handleExportCSV} style={styles.exportBtn}>
            <Download size={14} color={Theme.colors.text.black} />
            <Text style={styles.exportBtnText}>Export CSV</Text>
          </TouchableOpacity>
        </View>
      </View>

      <FlatList
        data={filteredItems}
        keyExtractor={(item) => String(item.id)}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={Theme.colors.text.primary} />}
        contentContainerStyle={{ padding: 16, paddingBottom: 40, gap: 14 }}
        ListHeaderComponent={
          <View style={{ gap: 14 }}>
            {/* 2. Top Executive KPI Bar (Horizontal on big screens) */}
            <View style={{ flexDirection: 'row', gap: 10, flexWrap: 'wrap' }}>
              <View style={[styles.kpiCard, { flex: 1.2 }]}>
                <Text style={styles.kpiLabel}>Total Invoiced Revenue</Text>
                <Text style={styles.kpiValue}>₹{(totals.revenue / 10000000).toFixed(2)} Cr</Text>
                <Text style={styles.kpiSub}>₹{totals.revenue.toLocaleString('en-IN')}</Text>
              </View>

              <View style={styles.kpiCard}>
                <Text style={styles.kpiLabel}>Pure Gold Sold</Text>
                <Text style={styles.kpiValue}>{(totals.netWeight / 1000).toFixed(2)} kg</Text>
                <Text style={styles.kpiSub}>Gross: {(totals.grossWeight / 1000).toFixed(2)} kg</Text>
              </View>

              <View style={styles.kpiCard}>
                <Text style={styles.kpiLabel}>Labour Charges</Text>
                <Text style={[styles.kpiValue, { color: Theme.colors.status.success }]}>
                  ₹{(totals.labourAmount / 100000).toFixed(1)} L
                </Text>
                <Text style={styles.kpiSub}>Craftsmanship margin</Text>
              </View>

              <View style={styles.kpiCard}>
                <Text style={styles.kpiLabel}>Items Invoiced</Text>
                <Text style={styles.kpiValue}>{totals.count} pcs</Text>
                <Text style={styles.kpiSub}>Avg: ₹{Math.round(totals.avgTicket).toLocaleString('en-IN')}/pc</Text>
              </View>
            </View>

            {/* 3. Monthly Sales Trajectory Sparkline Graph */}
            <View style={styles.graphCard}>
              <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 10 }}>
                <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
                  <TrendingUp size={16} color={Theme.colors.text.primary} />
                  <Text style={{ fontSize: 13, fontWeight: '800', color: Theme.colors.text.primary }}>
                    Fiscal Year Sales Velocity
                  </Text>
                  <Badge variant="outline" className="border-border bg-muted/40 px-2 py-0.5">
                    <Text style={{ fontSize: 9, fontWeight: '800', color: Theme.colors.text.primary }}>Peak: Jul (₹2.10 Cr)</Text>
                  </Badge>
                </View>

                {/* Line / Bar Switch */}
                <View style={{ flexDirection: 'row', backgroundColor: Theme.colors.surface, borderRadius: 8, padding: 2, borderWidth: 1, borderColor: Theme.colors.border }}>
                  <TouchableOpacity
                    onPress={() => setChartPlotType('line')}
                    style={{
                      paddingHorizontal: 8,
                      paddingVertical: 3,
                      borderRadius: 6,
                      backgroundColor: chartPlotType === 'line' ? Theme.colors.background : 'transparent',
                    }}
                  >
                    <Text style={{ fontSize: 10, fontWeight: '800', color: chartPlotType === 'line' ? Theme.colors.text.primary : Theme.colors.text.muted }}>
                      Area Line
                    </Text>
                  </TouchableOpacity>
                  <TouchableOpacity
                    onPress={() => setChartPlotType('bar')}
                    style={{
                      paddingHorizontal: 8,
                      paddingVertical: 3,
                      borderRadius: 6,
                      backgroundColor: chartPlotType === 'bar' ? Theme.colors.background : 'transparent',
                    }}
                  >
                    <Text style={{ fontSize: 10, fontWeight: '800', color: chartPlotType === 'bar' ? Theme.colors.text.primary : Theme.colors.text.muted }}>
                      Bar
                    </Text>
                  </TouchableOpacity>
                </View>
              </View>

              {/* Sparkline Canvas */}
              <View style={{ height: 80, width: '100%', marginVertical: 4 }}>
                <SparkLineChart
                  data={monthlyStats.map(m => m.revenue)}
                  labels={monthlyStats.map(m => m.label.split(' ')[0])}
                  plotType={chartPlotType}
                  area={chartPlotType === 'line'}
                  curve="natural"
                  height={80}
                  showHighlight={true}
                  showTooltip={true}
                  valueFormatter={(val) => val >= 10000000 ? `₹${(val / 10000000).toFixed(2)} Cr` : `₹${(val / 100000).toFixed(1)} L`}
                  color={Theme.colors.text.primary}
                />
              </View>

              {/* Month Selector Pills */}
              <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ marginTop: 8 }}>
                <TouchableOpacity
                  onPress={() => setSelectedMonth('ALL')}
                  style={[styles.monthPill, selectedMonth === 'ALL' && styles.monthPillActive]}
                >
                  <Text style={[styles.monthPillText, selectedMonth === 'ALL' && styles.monthPillTextActive]}>
                    All ({totals.count})
                  </Text>
                </TouchableOpacity>
                {monthlyStats.map(m => {
                  const isSelected = selectedMonth === m.month;
                  const isPeak = m.revenue === maxMonthRev;
                  return (
                    <TouchableOpacity
                      key={m.month}
                      onPress={() => setSelectedMonth(isSelected ? 'ALL' : m.month)}
                      style={[styles.monthPill, isSelected && styles.monthPillActive]}
                    >
                      <Text style={[styles.monthPillText, isSelected && styles.monthPillTextActive]}>
                        {m.label} ({m.revenue >= 10000000 ? `${(m.revenue / 10000000).toFixed(1)}Cr` : `${(m.revenue / 100000).toFixed(0)}L`})
                      </Text>
                      {isPeak && (
                        <View style={{ width: 4, height: 4, borderRadius: 2, backgroundColor: Theme.colors.status.success, marginLeft: 4 }} />
                      )}
                    </TouchableOpacity>
                  );
                })}
              </ScrollView>
            </View>

            {/* 4. Purity Standards Distribution */}
            <View style={styles.purityCard}>
              <Text style={{ fontSize: 11, fontWeight: '800', color: Theme.colors.text.secondary, textTransform: 'uppercase', letterSpacing: 0.5, marginBottom: 8 }}>
                Purity Standards Breakdown
              </Text>
              <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
                <TouchableOpacity
                  onPress={() => setSelectedPurity('ALL')}
                  style={[styles.purityChip, selectedPurity === 'ALL' && styles.purityChipActive]}
                >
                  <Text style={[styles.purityChipText, selectedPurity === 'ALL' && styles.purityChipTextActive]}>
                    ALL PURITIES ({items.length})
                  </Text>
                </TouchableOpacity>

                {Object.entries(purityStats).map(([purity, data]) => {
                  const isSel = selectedPurity === purity;
                  const pct = Math.round((data.count / (items.length || 1)) * 100);
                  return (
                    <TouchableOpacity
                      key={purity}
                      onPress={() => setSelectedPurity(isSel ? 'ALL' : purity)}
                      style={[styles.purityChip, isSel && styles.purityChipActive]}
                    >
                      <Text style={[styles.purityChipText, isSel && styles.purityChipTextActive]}>{purity}</Text>
                      <Text style={{ fontSize: 10, color: isSel ? Theme.colors.text.black : Theme.colors.text.muted }}>
                        {data.count} pcs • {pct}%
                      </Text>
                      <Text style={{ fontSize: 10, fontWeight: '800', color: isSel ? Theme.colors.text.black : Theme.colors.text.primary }}>
                        ₹{(data.revenue / 100000).toFixed(1)}L
                      </Text>
                    </TouchableOpacity>
                  );
                })}
              </View>
            </View>

            {/* 5. Search Bar & Result Counter */}
            <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 10 }}>
              <View style={styles.searchBox}>
                <Search size={16} color={Theme.colors.text.muted} />
                <TextInput
                  style={styles.searchInput}
                  placeholder="Search by invoice no, tag, or product name..."
                  placeholderTextColor={Theme.colors.text.muted}
                  value={searchQuery}
                  onChangeText={setSearchQuery}
                />
              </View>
              <Badge variant="outline" className="border-border bg-card px-2 py-1">
                <Text style={{ fontSize: 11, fontWeight: '800', color: Theme.colors.text.primary }}>
                  {filteredItems.length} items
                </Text>
              </Badge>
            </View>
          </View>
        }
        renderItem={({ item }) => (
          <View style={styles.itemRow}>
            <View style={{ flex: 1, marginRight: 12 }}>
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
                <Text style={{ fontSize: 14, fontWeight: '800', color: Theme.colors.text.primary }}>
                  {item.item_name}
                </Text>
                <Badge variant="outline" className="border-border bg-muted/40 px-1.5 py-0">
                  <Text style={{ fontSize: 9, fontWeight: '800', color: Theme.colors.text.primary }}>{item.purity}</Text>
                </Badge>
                {item.tag_no && (
                  <Badge variant="outline" className="border-border bg-card px-1.5 py-0">
                    <Text style={{ fontSize: 9, color: Theme.colors.text.muted }}>TAG: {item.tag_no}</Text>
                  </Badge>
                )}
              </View>

              <Text style={{ fontSize: 11, color: Theme.colors.text.muted, marginTop: 4 }}>
                Inv #{item.invoice_no?.trim()} • {item.invoice_date} • {Number(item.gross_weight).toFixed(2)}g Gross • {Number(item.net_weight).toFixed(2)}g Net
              </Text>

              <View style={{ flexDirection: 'row', gap: 12, marginTop: 4 }}>
                <Text style={{ fontSize: 10, color: Theme.colors.text.secondary }}>
                  Metal: ₹{Number(item.metal_amount || 0).toLocaleString('en-IN')}
                </Text>
                <Text style={{ fontSize: 10, color: Theme.colors.status.success }}>
                  Labour: ₹{Number(item.labour_amount || 0).toLocaleString('en-IN')}
                </Text>
              </View>
            </View>

            <View style={{ alignItems: 'flex-end' }}>
              <Text style={{ fontSize: 16, fontWeight: '900', color: Theme.colors.text.primary }}>
                ₹{Number(item.total_amount).toLocaleString('en-IN')}
              </Text>
              <Text style={{ fontSize: 10, color: Theme.colors.text.muted, marginTop: 2 }}>
                {item.pcs || 1} piece
              </Text>
            </View>
          </View>
        )}
        ListEmptyComponent={
          loading ? (
            <View style={{ padding: 40, alignItems: 'center' }}>
              <ActivityIndicator color={Theme.colors.text.primary} size="large" />
              <Text style={{ color: Theme.colors.text.muted, marginTop: 10, fontSize: 12 }}>Loading sales data...</Text>
            </View>
          ) : (
            <View style={{ padding: 40, alignItems: 'center' }}>
              <ShoppingBag size={36} color={Theme.colors.border} />
              <Text style={{ color: Theme.colors.text.muted, marginTop: 10, fontSize: 13, fontWeight: '600' }}>
                No sales records found matching filters
              </Text>
            </View>
          )
        }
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
  kpiCard: {
    flex: 1,
    minWidth: 140,
    backgroundColor: Theme.colors.surface,
    borderWidth: 1,
    borderColor: Theme.colors.border,
    borderRadius: 12,
    padding: 12,
  },
  kpiLabel: {
    fontSize: 9,
    fontWeight: '700',
    color: Theme.colors.text.secondary,
    textTransform: 'uppercase',
  },
  kpiValue: {
    fontSize: 18,
    fontWeight: '900',
    color: Theme.colors.text.primary,
    marginTop: 4,
  },
  kpiSub: {
    fontSize: 9,
    color: Theme.colors.text.muted,
    marginTop: 2,
  },
  graphCard: {
    backgroundColor: Theme.colors.surface,
    borderWidth: 1,
    borderColor: Theme.colors.border,
    borderRadius: 14,
    padding: 14,
  },
  monthPill: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 8,
    backgroundColor: Theme.colors.background,
    borderWidth: 1,
    borderColor: Theme.colors.border,
    marginRight: 6,
  },
  monthPillActive: {
    backgroundColor: Theme.colors.text.primary,
    borderColor: Theme.colors.text.primary,
  },
  monthPillText: {
    fontSize: 11,
    fontWeight: '700',
    color: Theme.colors.text.secondary,
  },
  monthPillTextActive: {
    color: Theme.colors.text.black,
  },
  purityCard: {
    backgroundColor: Theme.colors.surface,
    borderWidth: 1,
    borderColor: Theme.colors.border,
    borderRadius: 12,
    padding: 12,
  },
  purityChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 8,
    backgroundColor: Theme.colors.background,
    borderWidth: 1,
    borderColor: Theme.colors.border,
  },
  purityChipActive: {
    backgroundColor: Theme.colors.text.primary,
    borderColor: Theme.colors.text.primary,
  },
  purityChipText: {
    fontSize: 11,
    fontWeight: '800',
    color: Theme.colors.text.primary,
  },
  purityChipTextActive: {
    color: Theme.colors.text.black,
  },
  searchBox: {
    flex: 1,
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
  itemRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: Theme.colors.surface,
    borderWidth: 1,
    borderColor: Theme.colors.border,
    borderRadius: 12,
    padding: 14,
  },
});
