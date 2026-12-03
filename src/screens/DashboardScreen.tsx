import React, { useState, useEffect } from 'react';
import { StyleSheet, View, Text, ScrollView, ActivityIndicator, RefreshControl, TouchableOpacity, Modal, TextInput, Alert, Platform, FlatList } from 'react-native';
import { Package, AlertTriangle, ArrowUpRight, ArrowDownLeft, Clock, Settings, X, Save, RefreshCw, Coins, Diamond, UserPlus, UserMinus, Shield, User as UserIcon, ShoppingBag, Users, Trash2, Plus, TrendingUp, Wallet, Sliders } from 'lucide-react-native';
import { RoleControlsModal } from '../components/RoleControlsModal';
import * as SecureStore from 'expo-secure-store';
import { supabase } from '../../supabase';
import { useRole } from '../hooks/useRole';
import { Theme } from '../theme';
import { useJewelryCalc } from '../hooks/useJewelryCalc';
import { Card, CardHeader, CardTitle, CardDescription, CardContent, Button, Badge, Separator, SparkLineChart } from '../components/ui';
import { cn } from '../lib/utils';
import {
  AccountRecord,
  FinancialTxnRecord,
  computeAccountSummaryPeriods,
  formatDrCr,
  formatIndianCurrency,
} from '../utils/bankBookUtils';

const styles = StyleSheet.create({
  container: {
    flex: 1,
    padding: Theme.spacing.md,
    backgroundColor: Theme.colors.background,
  },
  centerContent: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: Theme.colors.background,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: Theme.spacing.md,
  },
  ratesBtn: {
    padding: Theme.spacing.sm,
    backgroundColor: Theme.colors.surface,
    borderRadius: Theme.radius.md,
    borderWidth: 1,
    borderColor: Theme.colors.border,
  },
  sectionHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginTop: Theme.spacing.lg,
    marginBottom: Theme.spacing.sm,
  },
  sectionTitle: {
    fontSize: Theme.typography.size.lg,
    fontWeight: '700',
    color: Theme.colors.text.primary,
  },
  statsRow: {
    flexDirection: 'row',
    gap: Theme.spacing.sm,
    marginBottom: Theme.spacing.sm,
  },
  statCard: {
    flex: 1,
    padding: Theme.spacing.md,
    borderRadius: Theme.radius.lg,
    alignItems: 'flex-start',
    borderWidth: 1,
    borderColor: Theme.colors.border,
  },
  statValue: {
    fontSize: Theme.typography.size.xl,
    fontWeight: '800',
    color: Theme.colors.text.primary,
    marginTop: Theme.spacing.sm,
  },
  statLabel: {
    fontSize: Theme.typography.size.xs,
    color: Theme.colors.text.secondary,
    fontWeight: '600',
    marginTop: 4,
  },
  adminActionCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: Theme.colors.surface,
    padding: Theme.spacing.md,
    borderRadius: Theme.radius.lg,
    borderWidth: 1,
    borderColor: Theme.colors.border,
  },
  adminActionTitle: {
    fontSize: Theme.typography.size.md,
    fontWeight: '800',
    color: Theme.colors.text.primary,
  },
  adminActionSub: {
    fontSize: Theme.typography.size.xs,
    color: Theme.colors.text.secondary,
    marginTop: 2,
  },
  activityList: {
    backgroundColor: Theme.colors.surface,
    borderRadius: Theme.radius.lg,
    padding: Theme.spacing.xs,
    borderWidth: 1,
    borderColor: Theme.colors.border,
    marginBottom: Theme.spacing.xl,
  },
  activityItem: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: Theme.spacing.md,
    borderBottomWidth: 1,
    borderBottomColor: Theme.colors.border,
  },
  iconBadge: {
    width: 40,
    height: 40,
    borderRadius: Theme.radius.sm,
    alignItems: 'center',
    justifyContent: 'center',
  },
  activityInfo: {
    flex: 1,
    marginLeft: Theme.spacing.md,
  },
  activityText: {
    fontSize: Theme.typography.size.md,
    fontWeight: '700',
    color: Theme.colors.text.primary,
  },
  activityTime: {
    fontSize: Theme.typography.size.xs,
    color: Theme.colors.text.muted,
    marginTop: 2,
  },
  activityQty: {
    fontSize: Theme.typography.size.md,
    fontWeight: '800',
  },
  emptyActivity: {
    padding: Theme.spacing.xl,
    alignItems: 'center',
    justifyContent: 'center',
  },
  emptyText: {
    color: Theme.colors.text.muted,
    marginTop: Theme.spacing.sm,
    fontSize: Theme.typography.size.md,
    fontWeight: '600',
  },
  // Modal Styles
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.7)',
    justifyContent: 'flex-end',
  },
  modalContent: {
    backgroundColor: Theme.colors.background,
    borderTopLeftRadius: Theme.radius.xl,
    borderTopRightRadius: Theme.radius.xl,
    padding: Theme.spacing.lg,
    height: '85%',
    borderTopWidth: 1,
    borderTopColor: Theme.colors.border,
  },
  modalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: Theme.spacing.lg,
  },
  modalTitle: {
    fontSize: Theme.typography.size.lg,
    fontWeight: '800',
    color: Theme.colors.text.primary,
  },
  modalBody: {
    flex: 1,
  },
  categorySection: {
    marginBottom: Theme.spacing.lg,
    backgroundColor: Theme.colors.surface,
    padding: Theme.spacing.md,
    borderRadius: Theme.radius.lg,
  },
  categoryTitle: {
    fontSize: Theme.typography.size.xs,
    fontWeight: '800',
    color: Theme.colors.primary,
    marginBottom: Theme.spacing.md,
    letterSpacing: 1,
  },
  rateInputGroup: {
    marginBottom: Theme.spacing.md,
  },
  rateLabel: {
    fontSize: Theme.typography.size.sm,
    fontWeight: '600',
    color: Theme.colors.text.secondary,
    marginBottom: 6,
  },
  rateInputWrapper: {
    backgroundColor: Theme.colors.background,
    borderRadius: Theme.radius.sm,
    borderWidth: 1,
    borderColor: Theme.colors.border,
    paddingHorizontal: Theme.spacing.md,
  },
  rateInput: {
    paddingVertical: Theme.spacing.sm,
    fontSize: Theme.typography.size.md,
    color: Theme.colors.text.primary,
    fontWeight: '700',
  },
  saveBtn: {
    backgroundColor: Theme.colors.primary,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: Theme.spacing.md,
    borderRadius: Theme.radius.md,
    gap: 12,
    marginTop: Theme.spacing.md,
    marginBottom: Platform.OS === 'ios' ? 20 : 0,
  },
  saveBtnText: {
    color: Theme.colors.text.black,
    fontSize: Theme.typography.size.md,
    fontWeight: '700',
  },
  // User Management
  userForm: {
    backgroundColor: Theme.colors.surface,
    padding: Theme.spacing.md,
    borderRadius: Theme.radius.lg,
    gap: 12,
  },
  userInput: {
    backgroundColor: Theme.colors.background,
    borderRadius: Theme.radius.sm,
    padding: Theme.spacing.sm,
    color: Theme.colors.text.primary,
    fontWeight: '600',
    borderWidth: 1,
    borderColor: Theme.colors.border,
  },
  roleBtn: {
    flex: 1,
    padding: Theme.spacing.sm,
    borderRadius: Theme.radius.sm,
    backgroundColor: Theme.colors.background,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: Theme.colors.border,
  },
  roleBtnActive: {
    backgroundColor: Theme.colors.primary,
    borderColor: Theme.colors.primary,
  },
  roleBtnText: {
    fontSize: Theme.typography.size.xs,
    fontWeight: '700',
    color: Theme.colors.text.secondary,
  },
  roleBtnTextActive: {
    color: Theme.colors.text.black,
  },
  userAddBtn: {
    backgroundColor: Theme.colors.primary,
    width: 44,
    borderRadius: Theme.radius.sm,
    alignItems: 'center',
    justifyContent: 'center',
  },
  userRow: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: Theme.spacing.md,
    backgroundColor: Theme.colors.surface,
    borderRadius: Theme.radius.md,
    marginBottom: 10,
    borderWidth: 1,
    borderColor: Theme.colors.border,
  },
  userRowName: {
    color: Theme.colors.text.primary,
    fontWeight: '700',
    fontSize: Theme.typography.size.md,
  },
  userRowRole: {
    color: Theme.colors.primary,
    fontSize: Theme.typography.size.xs,
  },
  userRowPass: {
    color: Theme.colors.text.muted,
    fontSize: Theme.typography.size.xs,
    marginTop: 2,
  },
  staffCard: {
    backgroundColor: Theme.colors.surface,
    padding: Theme.spacing.md,
    borderRadius: Theme.radius.lg,
    marginRight: 12,
    minWidth: 150,
    borderWidth: 1,
    borderColor: Theme.colors.border,
  },
  staffName: {
    fontSize: Theme.typography.size.md,
    fontWeight: '800',
    color: Theme.colors.text.primary,
  },
  staffSales: {
    fontSize: Theme.typography.size.lg,
    fontWeight: '900',
    color: Theme.colors.primary,
    marginVertical: 4,
  },
  staffMeta: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginTop: 4,
  },
  staffMetaText: {
    fontSize: Theme.typography.size.xs,
    fontWeight: '700',
    color: Theme.colors.text.muted,
  }
});

const ActivityItem = ({ type, item, qty, time }: any) => (
  <View style={styles.activityItem}>
    <View style={[styles.iconBadge, { backgroundColor: Theme.colors.muted }]}>
      {type === 'IN' ? 
        <ArrowDownLeft size={18} color={Theme.colors.status.success} /> : 
        <ArrowUpRight size={18} color={Theme.colors.status.error} />
      }
    </View>
    <View style={styles.activityInfo}>
      <Text style={styles.activityText} numberOfLines={1}>{item}</Text>
      <Text style={styles.activityTime}>{time}</Text>
    </View>
    <Text style={[styles.activityQty, { color: type === 'IN' ? Theme.colors.status.success : Theme.colors.status.error }]}>
      {qty}
    </Text>
  </View>
);

const MasterRatesModal = ({ isVisible, onClose }: any) => {
  const [rates, setRates] = useState<any[]>([]);
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (isVisible) fetchRates();
  }, [isVisible]);

  const fetchRates = async () => {
    setLoading(true);
    const { data } = await supabase.from('master_rates').select('*').order('category');
    setRates((data || []).filter((r: any) => r.category !== 'role_permissions'));
    setLoading(false);
  };

  const handleUpdate = (id: string, value: string) => {
    setRates(rates.map(r => r.id === id ? { ...r, value: parseFloat(value) || 0 } : r));
  };

  const saveRates = async () => {
    setSaving(true);
    try {
      const updates = rates.map(rate => ({
        id: rate.id,
        value: rate.value,
        key: rate.key,
        label: rate.label,
        category: rate.category
      }));

      const { error } = await supabase.from('master_rates').upsert(updates);
      if (error) throw error;

      Alert.alert('Success', 'Settings updated successfully');
      onClose();
    } catch (e: any) {
      Alert.alert('Error', 'Failed to save settings: ' + e.message);
    } finally {
      setSaving(false);
    }
  };

  const groupedRates = rates.reduce((acc: any, curr: any) => {
    const cat = curr.category || 'other';
    if (!acc[cat]) acc[cat] = [];
    acc[cat].push(curr);
    return acc;
  }, {});

  return (
    <Modal visible={isVisible} animationType="slide" transparent={true}>
      <View style={styles.modalOverlay}>
        <View style={styles.modalContent}>
          <View style={styles.modalHeader}>
            <Text style={styles.modalTitle}>System Settings</Text>
            <TouchableOpacity onPress={onClose}><X size={24} color={Theme.colors.text.secondary} /></TouchableOpacity>
          </View>
          
          <ScrollView style={styles.modalBody} showsVerticalScrollIndicator={false}>
            {loading ? (
              <ActivityIndicator size="large" color={Theme.colors.primary} style={{ marginTop: 40 }} />
            ) : (
              Object.keys(groupedRates).map(cat => (
                <View key={cat} style={styles.categorySection}>
                  <Text style={styles.categoryTitle}>{cat.toUpperCase()}</Text>
                  {groupedRates[cat].map((rate: any) => (
                    <View key={rate.id} style={styles.rateInputGroup}>
                      <Text style={styles.rateLabel}>{rate.label}</Text>
                      <View style={styles.rateInputWrapper}>
                        <TextInput
                          style={styles.rateInput}
                          value={String(rate.value)}
                          onChangeText={(v) => handleUpdate(rate.id, v)}
                          keyboardType="numeric"
                          placeholderTextColor={Theme.colors.text.muted}
                        />
                      </View>
                    </View>
                  ))}
                </View>
              ))
            )}
          </ScrollView>

          <TouchableOpacity 
            style={[styles.saveBtn, saving && { opacity: 0.7 }]} 
            onPress={saveRates}
            disabled={saving}
          >
            {saving ? <ActivityIndicator color={Theme.colors.text.black} /> : <Save size={20} color={Theme.colors.text.black} />}
            <Text style={styles.saveBtnText}>Save All Settings</Text>
          </TouchableOpacity>
        </View>
      </View>
    </Modal>
  );
};

const EmployeeManagementModal = ({ isVisible, onClose }: any) => {
  const [employees, setEmployees] = useState<any[]>([]);
  const [loading, setLoading] = useState(false);
  const [name, setName] = useState('');

  useEffect(() => {
    if (isVisible) fetchEmployees();
  }, [isVisible]);

  const fetchEmployees = async () => {
    try {
      setLoading(true);
      const { data, error } = await supabase.from('employees').select('*').order('name');
      if (error) throw error;
      setEmployees(data || []);
    } catch (e: any) {
      Alert.alert('Database Error', 'Failed to fetch staff: ' + e.message);
    } finally {
      setLoading(false);
    }
  };

  const handleAdd = async () => {
    if (!name.trim()) return;
    try {
      const { error } = await supabase.from('employees').insert([{ name: name.toUpperCase().trim() }]);
      if (error) throw error;
      setName('');
      fetchEmployees();
    } catch (e: any) { Alert.alert('Error', e.message); }
  };

  const toggleStatus = async (emp: any) => {
    try {
      await supabase.from('employees').update({ is_active: !emp.is_active }).eq('id', emp.id);
      fetchEmployees();
    } catch (e: any) { Alert.alert('Error', e.message); }
  };

  const deleteEmployee = async (id: string) => {
    try {
      const { error } = await supabase.from('employees').delete().eq('id', id);
      if (error) throw error;
      fetchEmployees();
    } catch (e: any) { Alert.alert('Error', e.message); }
  };

  return (
    <Modal visible={isVisible} animationType="slide" transparent={true}>
      <View style={styles.modalOverlay}>
        <View style={styles.modalContent}>
          <View style={styles.modalHeader}>
            <Text style={styles.modalTitle}>Staff Directory</Text>
            <TouchableOpacity onPress={onClose}><X size={24} color={Theme.colors.text.secondary} /></TouchableOpacity>
          </View>

          <View style={styles.userForm}>
            <View style={{ flexDirection: 'row', gap: 10 }}>
              <TextInput 
                style={[styles.userInput, { flex: 1 }]} 
                placeholder="Enter Staff Name" 
                value={name} 
                onChangeText={setName} 
                placeholderTextColor={Theme.colors.text.muted}
                autoCapitalize="characters"
              />
              <TouchableOpacity style={styles.userAddBtn} onPress={handleAdd}>
                <Plus size={24} color={Theme.colors.text.black} />
              </TouchableOpacity>
            </View>
          </View>
          
          <FlatList
            data={employees}
            keyExtractor={item => item.id}
            renderItem={({ item }) => (
              <View style={styles.userRow}>
                <View style={{ flex: 1 }}>
                  <Text style={[styles.userRowName, !item.is_active && { color: Theme.colors.text.muted }]}>{item.name}</Text>
                  <Text style={styles.userRowRole}>{item.is_active ? 'Active' : 'Inactive'}</Text>
                </View>
                <TouchableOpacity onPress={() => toggleStatus(item)} style={{ marginRight: 15 }}>
                  <Shield size={20} color={item.is_active ? Theme.colors.status.success : Theme.colors.text.muted} />
                </TouchableOpacity>
                <TouchableOpacity onPress={() => deleteEmployee(item.id)}>
                  <Trash2 size={20} color={Theme.colors.status.error} />
                </TouchableOpacity>
              </View>
            )}
            style={{ flex: 1, marginTop: 20 }}
            ListEmptyComponent={
              <View style={{ alignItems: 'center', marginTop: 40 }}>
                <Users size={48} color={Theme.colors.border} />
                <Text style={{ color: Theme.colors.text.muted, marginTop: 10 }}>No staff added yet</Text>
              </View>
            }
          />
        </View>
      </View>
    </Modal>
  );
};

const UserManagementModal = ({ isVisible, onClose }: any) => {
  const [users, setUsers] = useState<any[]>([]);
  const [loading, setLoading] = useState(false);
  const [editingUser, setEditingUser] = useState<any>(null);
  const [form, setForm] = useState({ username: '', password: '', role: 'staff', email: '' });

  useEffect(() => {
    if (isVisible) fetchUsers();
  }, [isVisible]);

  const fetchUsers = async () => {
    setLoading(true);
    const { data } = await supabase.from('app_users').select('*').order('username');
    setUsers(data || []);
    setLoading(false);
  };

  const handleSave = async () => {
    if (!form.username || !form.password) {
      Alert.alert('Error', 'Username and Password are required');
      return;
    }
    try {
      const { error } = await supabase.from('app_users').upsert({
        username: form.username.toUpperCase().trim(),
        password: form.password,
        role: form.role,
        email: form.email,
        is_active: true
      });
      if (error) throw error;
      Alert.alert('Success', 'User saved successfully');
      setEditingUser(null);
      setForm({ username: '', password: '', role: 'staff', email: '' });
      fetchUsers();
    } catch (e: any) {
      Alert.alert('Error', e.message);
    }
  };

  const toggleStatus = async (user: any) => {
    try {
      await supabase.from('app_users').update({ is_active: !user.is_active }).eq('username', user.username);
      fetchUsers();
    } catch (e: any) { Alert.alert('Error', e.message); }
  };

  return (
    <Modal visible={isVisible} animationType="slide" transparent={true}>
      <View style={styles.modalOverlay}>
        <View style={styles.modalContent}>
          <View style={styles.modalHeader}>
            <Text style={styles.modalTitle}>User Management</Text>
            <TouchableOpacity onPress={onClose}><X size={24} color={Theme.colors.text.secondary} /></TouchableOpacity>
          </View>

          <View style={styles.userForm}>
            <TextInput 
              style={styles.userInput} 
              placeholder="Username" 
              value={form.username} 
              onChangeText={v => setForm({...form, username: v})} 
              placeholderTextColor={Theme.colors.text.muted}
              autoCapitalize="characters"
            />
            <TextInput 
              style={styles.userInput} 
              placeholder="Password" 
              value={form.password} 
              onChangeText={v => setForm({...form, password: v})} 
              placeholderTextColor={Theme.colors.text.muted}
            />
            <View style={{ flexDirection: 'row', gap: 8, marginBottom: 8 }}>
                <TouchableOpacity 
                    style={[styles.roleBtn, form.role === 'admin' && styles.roleBtnActive]} 
                    onPress={() => setForm({...form, role: 'admin'})}
                >
                    <Text style={[styles.roleBtnText, form.role === 'admin' && styles.roleBtnTextActive]}>Admin</Text>
                </TouchableOpacity>
                <TouchableOpacity 
                    style={[styles.roleBtn, form.role === 'staff' && styles.roleBtnActive]} 
                    onPress={() => setForm({...form, role: 'staff'})}
                >
                    <Text style={[styles.roleBtnText, form.role === 'staff' && styles.roleBtnTextActive]}>Staff</Text>
                </TouchableOpacity>
            </View>
            <View style={{ flexDirection: 'row', gap: 8, alignItems: 'center' }}>
                <TouchableOpacity 
                    style={[styles.roleBtn, form.role === 'cashier' && styles.roleBtnActive]} 
                    onPress={() => setForm({...form, role: 'cashier'})}
                >
                    <Text style={[styles.roleBtnText, form.role === 'cashier' && styles.roleBtnTextActive]}>Cash Counter</Text>
                </TouchableOpacity>
                <TouchableOpacity 
                    style={[styles.roleBtn, form.role === 'inventory' && styles.roleBtnActive]} 
                    onPress={() => setForm({...form, role: 'inventory'})}
                >
                    <Text style={[styles.roleBtnText, form.role === 'inventory' && styles.roleBtnTextActive]}>Inventory</Text>
                </TouchableOpacity>
                <TouchableOpacity style={styles.userAddBtn} onPress={handleSave}>
                    <UserPlus size={20} color={Theme.colors.text.black} />
                </TouchableOpacity>
            </View>
          </View>
          
          <FlatList
            data={users}
            keyExtractor={item => item.username}
            renderItem={({ item }) => (
              <View style={styles.userRow}>
                <View style={{ flex: 1 }}>
                  <Text style={styles.userRowName}>
                    {item.username} <Text style={styles.userRowRole}>({item.role === 'cashier' ? 'Cash Counter' : item.role === 'inventory' ? 'Inventory' : item.role})</Text>
                  </Text>
                  <Text style={styles.userRowPass}>PW: {item.password}</Text>
                </View>
                <TouchableOpacity onPress={() => toggleStatus(item)}>
                  <Shield size={20} color={item.is_active ? Theme.colors.status.success : Theme.colors.text.muted} />
                </TouchableOpacity>
                <TouchableOpacity style={{ marginLeft: 15 }} onPress={() => setForm({ username: item.username, password: item.password, role: item.role, email: item.email || '' })}>
                    <Settings size={20} color={Theme.colors.primary} />
                </TouchableOpacity>
              </View>
            )}
            style={{ flex: 1, marginTop: 20 }}
          />
        </View>
      </View>
    </Modal>
  );
};

export default function DashboardScreen({ onUpdateGoldRate, onManageStones, onEstimation, onNavigate }: { onUpdateGoldRate?: () => void, onManageStones?: () => void, onEstimation?: (item: any) => void, onNavigate?: (tab: string) => void }) {
  const [stats, setStats] = useState({ total: 0, salesToday: 0, inventoryValue: 0 });
  const [recentActivity, setRecentActivity] = useState<any[]>([]);
  const [goldRates, setGoldRates] = useState<{ gold24: number; gold22: number; gold18: number } | null>(null);
  const [invoiceSummary, setInvoiceSummary] = useState<{
    count: number;
    totalBill: number;
    cashTotal: number;
    bankTotal: number;
    cardTotal: number;
    creditTotal: number;
    taxTotal: number;
    discountTotal: number;
  } | null>(null);
  const [receivablesSummary, setReceivablesSummary] = useState<{ debtors: number; creditors: number } | null>(null);
  const [inventoryHealth, setInventoryHealth] = useState<{
    exhibitionCount: number;
    missingPhotoCount: number;
    missingLocationCount: number;
    purityMix: Array<{ purity: string; count: number; netWt: number }>;
  } | null>(null);
  const [bankBookSummary, setBankBookSummary] = useState<{
    hdfcName: string;
    hdfcClosing: number;
    cashClosing: number;
    cardBalance: number;
    totalDr: number;
    totalCr: number;
    txCount: number;
    monthlySeries: Array<{ label: string; clBal: number }>;
  } | null>(null);
  const [ornateSalesSummary, setOrnateSalesSummary] = useState<{
    totalRevenue: number;
    totalMetalRevenue: number;
    totalLabourRevenue: number;
    totalGrossWt: number;
    totalNetWt: number;
    totalPieces: number;
    monthly: Array<{ month: string; label: string; count: number; revenue: number; netWt: number }>;
    purity: Record<string, number>;
    recentItems: any[];
  } | null>(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [calculatingValue, setCalculatingValue] = useState(false);
  const [showRatesModal, setShowRatesModal] = useState(false);
  const [showUsersModal, setShowUsersModal] = useState(false);
  const [showEmployeesModal, setShowEmployeesModal] = useState(false);
  const [showRoleControlsModal, setShowRoleControlsModal] = useState(false);
  const { role } = useRole();

  const { calculateEstimation } = useJewelryCalc();

  const CACHE_KEY = 'cached_dashboard_stats';

  // 1. Load from cache immediately on mount
  useEffect(() => {
    const loadCache = async () => {
      try {
        let cached: string | null = null;
        if (Platform.OS === 'web') {
          cached = localStorage.getItem(CACHE_KEY);
        } else {
          cached = await SecureStore.getItemAsync(CACHE_KEY);
        }
        if (cached) {
          const parsed = JSON.parse(cached);
          setStats(parsed.stats || stats);
          setRecentActivity(parsed.activity || []);
          if (parsed.goldRates) setGoldRates(parsed.goldRates);
          if (parsed.ornateSales) setOrnateSalesSummary(parsed.ornateSales);
          if (parsed.bankBook) setBankBookSummary(parsed.bankBook);
          if (parsed.invoiceSummary) setInvoiceSummary(parsed.invoiceSummary);
          if (parsed.receivables) setReceivablesSummary(parsed.receivables);
          if (parsed.inventoryHealth) setInventoryHealth(parsed.inventoryHealth);
          setLoading(false);
        }
      } catch (e) {
        console.error('Cache Load Error:', e);
      }
    };
    loadCache();
  }, []);

  const fetchAdminOrnateData = React.useCallback(async () => {
    if (role !== 'admin') return null;
    try {
      const [salesRes, invoicesRes, accsRes, page1Res, page2Res] = await Promise.all([
        (supabase as any)
          .from('ornate_sales_items')
          .select('id, invoice_no, invoice_date, item_name, purity, gross_weight, net_weight, pcs, metal_rate, metal_amount, labour_amount, total_amount')
          .order('invoice_date', { ascending: false }),
        (supabase as any)
          .from('ornate_sales_invoices')
          .select('bill_amount, tax_amount, discount_amount, cash_amount, bank_amount, card_amount'),
        (supabase as any)
          .from('accounts')
          .select('ornate_id, name, group_name, account_type, opening_balance, current_balance'),
        (supabase as any)
          .from('ornate_financial_transactions')
          .select('id, voucher_no, voucher_type, voucher_type_name, voucher_date, account_id, account_name, debit_amount, credit_amount')
          .in('account_id', [2, 3])
          .gte('voucher_date', '2026-04-01')
          .range(0, 999),
        (supabase as any)
          .from('ornate_financial_transactions')
          .select('id, voucher_no, voucher_type, voucher_type_name, voucher_date, account_id, account_name, debit_amount, credit_amount')
          .in('account_id', [2, 3])
          .gte('voucher_date', '2026-04-01')
          .range(1000, 1999),
      ]);

      let nextOrnateSales = ornateSalesSummary;
      const salesItems = salesRes?.data;
      if (!salesRes?.error && salesItems && salesItems.length > 0) {
        let totRev = 0;
        let totMetal = 0;
        let totLabour = 0;
        let totGross = 0;
        let totNet = 0;
        let totPcs = 0;
        const monthMap: Record<string, { count: number; revenue: number; netWt: number }> = {};
        const purityMap: Record<string, number> = {};

        salesItems.forEach((row: any) => {
          const rev = Number(row.total_amount) || 0;
          const metal = Number(row.metal_amount) || 0;
          const labour = Number(row.labour_amount) || 0;
          const gross = Number(row.gross_weight) || 0;
          const net = Number(row.net_weight) || 0;
          const pcs = Number(row.pcs) || 1;

          totRev += rev;
          totMetal += metal;
          totLabour += labour;
          totGross += gross;
          totNet += net;
          totPcs += pcs;

          if (row.invoice_date) {
            const mKey = String(row.invoice_date).substring(0, 7);
            if (!monthMap[mKey]) {
              monthMap[mKey] = { count: 0, revenue: 0, netWt: 0 };
            }
            monthMap[mKey].count += 1;
            monthMap[mKey].revenue += rev;
            monthMap[mKey].netWt += net;
          }

          const p = row.purity || 'Unknown';
          purityMap[p] = (purityMap[p] || 0) + 1;
        });

        const monthNames = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
        const monthlyList = Object.keys(monthMap).sort().map(mKey => {
          const [y, m] = mKey.split('-');
          const mIdx = parseInt(m, 10) - 1;
          const label = `${monthNames[mIdx]} '${y.slice(2)}`;
          return {
            month: mKey,
            label,
            ...monthMap[mKey]
          };
        });

        nextOrnateSales = {
          totalRevenue: totRev,
          totalMetalRevenue: totMetal,
          totalLabourRevenue: totLabour,
          totalGrossWt: totGross,
          totalNetWt: totNet,
          totalPieces: totPcs,
          monthly: monthlyList,
          purity: purityMap,
          recentItems: salesItems.slice(0, 5)
        };
        setOrnateSalesSummary(nextOrnateSales);
      }

      let nextInvoiceSummary = invoiceSummary;
      const invRows = invoicesRes?.data;
      if (!invoicesRes?.error && invRows && invRows.length > 0) {
        let totalBill = 0;
        let cashTotal = 0;
        let bankTotal = 0;
        let cardTotal = 0;
        let taxTotal = 0;
        let discountTotal = 0;
        invRows.forEach((inv: any) => {
          totalBill += Number(inv.bill_amount) || 0;
          cashTotal += Number(inv.cash_amount) || 0;
          bankTotal += Number(inv.bank_amount) || 0;
          cardTotal += Number(inv.card_amount) || 0;
          taxTotal += Number(inv.tax_amount) || 0;
          discountTotal += Number(inv.discount_amount) || 0;
        });
        const creditTotal = Math.max(0, totalBill - (cashTotal + bankTotal + cardTotal));
        nextInvoiceSummary = {
          count: invRows.length,
          totalBill,
          cashTotal,
          bankTotal,
          cardTotal,
          creditTotal,
          taxTotal,
          discountTotal,
        };
        setInvoiceSummary(nextInvoiceSummary);
      }

      let nextReceivables = receivablesSummary;
      let nextBankBook = bankBookSummary;
      const keyAccs = accsRes?.data;
      if (keyAccs && keyAccs.length > 0) {
        let debtors = 0;
        let creditors = 0;
        (keyAccs as AccountRecord[]).forEach((a) => {
          const bal = Number(a.current_balance) || 0;
          const grp = (a.group_name || '').toLowerCase();
          const typ = (a.account_type || '').toLowerCase();
          if (grp.includes('debtor') || typ === 'customer') {
            debtors += bal;
          } else if (grp.includes('creditor') || grp.includes('supplier') || typ === 'supplier' || typ === 'karigar') {
            creditors += bal;
          }
        });
        nextReceivables = { debtors, creditors };
        setReceivablesSummary(nextReceivables);

        const bankTxns: FinancialTxnRecord[] = [
          ...(page1Res?.data || []),
          ...(page2Res?.data || []),
        ];
        // Fetch any remaining pages beyond 2000 if needed
        if ((page2Res?.data || []).length === 1000) {
          let from = 2000;
          while (true) {
            const { data: extraPage } = await (supabase as any)
              .from('ornate_financial_transactions')
              .select('id, voucher_no, voucher_type, voucher_type_name, voucher_date, account_id, account_name, debit_amount, credit_amount')
              .in('account_id', [2, 3])
              .gte('voucher_date', '2026-04-01')
              .range(from, from + 999);
            if (!extraPage || extraPage.length === 0) break;
            bankTxns.push(...extraPage);
            if (extraPage.length < 1000) break;
            from += 1000;
          }
        }

        const hdfcAcc = (keyAccs as AccountRecord[]).find((a) => a.ornate_id === 2);
        const cashAcc = (keyAccs as AccountRecord[]).find((a) => a.ornate_id === 3);
        const cardAcc = (keyAccs as AccountRecord[]).find((a) => a.ornate_id === 511);

        const hdfcSummary = computeAccountSummaryPeriods(hdfcAcc, bankTxns, 'monthly');
        const cashSummary = computeAccountSummaryPeriods(cashAcc, bankTxns, 'monthly');

        const lastActiveIdx = Math.max(
          7,
          hdfcSummary.periods.reduce((acc, p, idx) => (p.txns.length > 0 ? idx : acc), 0)
        );
        const monthlySeries = hdfcSummary.periods.slice(0, lastActiveIdx + 1).map((p) => ({
          label: p.shortName,
          clBal: p.clBal,
        }));

        nextBankBook = {
          hdfcName: hdfcAcc?.name || 'HDFC BANK -6619',
          hdfcClosing: hdfcSummary.closingBalance,
          cashClosing: cashSummary.closingBalance,
          cardBalance: Number(cardAcc?.current_balance) || 0,
          totalDr: hdfcSummary.totalDr,
          totalCr: hdfcSummary.totalCr,
          txCount: bankTxns.length,
          monthlySeries,
        };
        setBankBookSummary(nextBankBook);
      }

      return {
        ornateSales: nextOrnateSales,
        bankBook: nextBankBook,
        invoiceSummary: nextInvoiceSummary,
        receivables: nextReceivables,
      };
    } catch (sErr) {
      console.warn('Ornate admin fetch error:', sErr);
      return null;
    }
  }, [role]);

  const fetchDashboardData = async () => {
    try {
      if (!refreshing) setLoading(true);
      
      const today = new Date();
      today.setHours(0,0,0,0);

      // Start heavy Ornate admin queries in parallel without blocking initial render
      const adminPromise = role === 'admin' ? fetchAdminOrnateData() : Promise.resolve(null);

      // PHASE 1: Fast Parallel Fetches (Blocking only on lightweight queries)
      const [settingsRes, todaySalesRes, activityRes, countRes] = await Promise.all([
        supabase.from('master_rates').select('*'),
        supabase.from('sales').select('sale_amount').gte('sold_at', today.toISOString()),
        supabase.from('transactions').select('*, items(id, name, sku, purity, image_url, net_wt, dai_wt, labour_amt, wastage, stones_in_detail, other_charges, gross_wt, prc_amount)').order('created_at', { ascending: false }).limit(5),
        supabase.from('items').select('*', { count: 'exact', head: true }),
      ]);

      if (settingsRes.error) throw settingsRes.error;

      const rateMap: any = {};
      settingsRes.data?.forEach(r => { rateMap[r.key] = r.value; });
      const nextGoldRates = {
        gold24: Number(rateMap.gold_24kt) || 0,
        gold22: Number(rateMap.gold_22kt) || 0,
        gold18: Number(rateMap.gold_18kt) || 0,
      };
      setGoldRates(nextGoldRates);

      const salesToday = (todaySalesRes.data || []).reduce((acc, s) => acc + (parseFloat(String(s.sale_amount)) || 0), 0);
      const activity = activityRes.data || [];
      const totalItems = countRes.count;

      // Update blocking state immediately
      const updatedStats = { ...stats, total: totalItems || 0, salesToday };
      setStats(updatedStats);
      setRecentActivity(activity);
      setLoading(false);
      setRefreshing(false);

      // PHASE 2: Heavy Background Fetch (Non-blocking)
      setCalculatingValue(true);
      const [{ data: allItems }, adminRes] = await Promise.all([
        supabase
          .from('items')
          .select('name, gross_wt, net_wt, wastage, labour_amt, dai_wt, stones_in_detail, other_charges, purity, in_exhibition, image_url, location, quantity'),
        adminPromise,
      ]);

      const ornateSalesResult = adminRes?.ornateSales ?? ornateSalesSummary;
      const bankBookResult = adminRes?.bankBook ?? bankBookSummary;
      const invoiceResult = adminRes?.invoiceSummary ?? invoiceSummary;
      const receivablesResult = adminRes?.receivables ?? receivablesSummary;

      // Compute Stock Purity Mix, Exhibition Tray & Inventory Health from allItems
      let nextInventoryHealth = inventoryHealth;
      if (allItems && allItems.length > 0) {
        let exhibitionCount = 0;
        let missingPhotoCount = 0;
        let missingLocationCount = 0;
        const purityAgg: Record<string, { count: number; netWt: number }> = {};

        allItems.forEach((it: any) => {
          if ((Number(it.quantity) || 0) <= 0) return;
          if (it.in_exhibition) exhibitionCount += 1;
          if (!it.image_url) missingPhotoCount += 1;
          if (!it.location || !String(it.location).trim()) missingLocationCount += 1;
          const pKey = it.purity || 'Other';
          if (!purityAgg[pKey]) purityAgg[pKey] = { count: 0, netWt: 0 };
          purityAgg[pKey].count += 1;
          purityAgg[pKey].netWt += Number(it.net_wt) || 0;
        });

        const purityMix = Object.entries(purityAgg)
          .sort((a, b) => b[1].count - a[1].count)
          .slice(0, 6)
          .map(([purity, v]) => ({ purity, count: v.count, netWt: v.netWt }));

        nextInventoryHealth = {
          exhibitionCount,
          missingPhotoCount,
          missingLocationCount,
          purityMix,
        };
        setInventoryHealth(nextInventoryHealth);
      }
      
      // Use asynchronous chunking to prevent UI thread freezing during heavy calculation
      const calculateInChunks = async (itemsList: any[], rates: any): Promise<number> => {
        return new Promise((resolve) => {
          let total = 0;
          let index = 0;
          const chunkSize = 250; // Process 250 items per cycle to minimize timer overhead without blocking UI

          const processChunk = () => {
            const end = Math.min(index + chunkSize, itemsList.length);
            for (; index < end; index++) {
              total += calculateEstimation(itemsList[index], rates);
            }

            if (index < itemsList.length) {
              setTimeout(processChunk, 1); // Yield to JS event loop
            } else {
              resolve(total);
            }
          };

          processChunk();
        });
      };

      const totalInventoryValue = await calculateInChunks(allItems || [], rateMap);

      const finalStats = { ...updatedStats, inventoryValue: totalInventoryValue };
      setStats(finalStats);
      setCalculatingValue(false);

      // 3. Save everything to cache for next load (prune heavy fields to stay under SecureStore size limits)
      const prunedActivity = activity.map((act: any) => ({
        id: act.id,
        type: act.type,
        quantity_changed: act.quantity_changed,
        created_at: act.created_at,
        items: act.items ? { name: act.items.name } : null
      }));

      const cacheData = JSON.stringify({
        stats: finalStats,
        activity: prunedActivity,
        goldRates: nextGoldRates,
        ornateSales: ornateSalesResult,
        bankBook: bankBookResult,
        invoiceSummary: invoiceResult,
        receivables: receivablesResult,
        inventoryHealth: nextInventoryHealth,
        timestamp: Date.now()
      });

      if (Platform.OS === 'web') {
        localStorage.setItem(CACHE_KEY, cacheData);
      } else {
        await SecureStore.setItemAsync(CACHE_KEY, cacheData);
      }

    } catch (error: any) {
      console.error('Dashboard Fetch Error:', error.message);
      setLoading(false);
      setRefreshing(false);
      setCalculatingValue(false);
    }
  };

  const prevRoleRef = React.useRef(role);
  useEffect(() => { fetchDashboardData(); }, []);
  useEffect(() => {
    if (role === 'admin' && prevRoleRef.current !== 'admin') {
      fetchAdminOrnateData();
    }
    prevRoleRef.current = role;
  }, [role, fetchAdminOrnateData]);
  const onRefresh = () => { setRefreshing(true); fetchDashboardData(); };

  if (loading && !refreshing) {
    return <View style={styles.centerContent}><ActivityIndicator size="large" color={Theme.colors.primary} /></View>;
  }

  return (
    <ScrollView 
      style={styles.container} 
      contentContainerStyle={{ paddingBottom: 40 }}
      refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={Theme.colors.primary} />}
    >
      {/* Top Quick Actions Bar */}
      <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 14 }}>
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 8, alignItems: 'center' }} style={{ flex: 1 }}>
          <TouchableOpacity 
            onPress={onUpdateGoldRate}
            style={{ flexDirection: 'row', alignItems: 'center', gap: 6, backgroundColor: Theme.colors.surface, borderWidth: 1, borderColor: Theme.colors.border, paddingHorizontal: 12, paddingVertical: 7, borderRadius: 8 }}
          >
            <Coins size={14} color={Theme.colors.text.primary} />
            <Text style={{ fontSize: 12, fontWeight: '700', color: Theme.colors.text.primary }}>Rates</Text>
          </TouchableOpacity>

          {role === 'admin' && (
            <>
              <TouchableOpacity 
                onPress={onManageStones}
                style={{ flexDirection: 'row', alignItems: 'center', gap: 6, backgroundColor: Theme.colors.surface, borderWidth: 1, borderColor: Theme.colors.border, paddingHorizontal: 12, paddingVertical: 7, borderRadius: 8 }}
              >
                <Diamond size={14} color={Theme.colors.text.primary} />
                <Text style={{ fontSize: 12, fontWeight: '700', color: Theme.colors.text.primary }}>Stones</Text>
              </TouchableOpacity>

              <TouchableOpacity 
                onPress={() => setShowEmployeesModal(true)}
                style={{ flexDirection: 'row', alignItems: 'center', gap: 6, backgroundColor: Theme.colors.surface, borderWidth: 1, borderColor: Theme.colors.border, paddingHorizontal: 12, paddingVertical: 7, borderRadius: 8 }}
              >
                <Users size={14} color={Theme.colors.text.primary} />
                <Text style={{ fontSize: 12, fontWeight: '700', color: Theme.colors.text.primary }}>Staff</Text>
              </TouchableOpacity>

              <TouchableOpacity 
                onPress={() => setShowUsersModal(true)}
                style={{ flexDirection: 'row', alignItems: 'center', gap: 6, backgroundColor: Theme.colors.surface, borderWidth: 1, borderColor: Theme.colors.border, paddingHorizontal: 12, paddingVertical: 7, borderRadius: 8 }}
              >
                <UserIcon size={14} color={Theme.colors.text.primary} />
                <Text style={{ fontSize: 12, fontWeight: '700', color: Theme.colors.text.primary }}>Users</Text>
              </TouchableOpacity>

              <TouchableOpacity 
                onPress={() => setShowRoleControlsModal(true)}
                style={{ flexDirection: 'row', alignItems: 'center', gap: 6, backgroundColor: Theme.colors.surface, borderWidth: 1, borderColor: Theme.colors.border, paddingHorizontal: 12, paddingVertical: 7, borderRadius: 8 }}
              >
                <Sliders size={14} color={Theme.colors.text.primary} />
                <Text style={{ fontSize: 12, fontWeight: '700', color: Theme.colors.text.primary }}>Controls</Text>
              </TouchableOpacity>

              <TouchableOpacity 
                onPress={() => setShowRatesModal(true)}
                style={{ flexDirection: 'row', alignItems: 'center', gap: 6, backgroundColor: Theme.colors.surface, borderWidth: 1, borderColor: Theme.colors.border, paddingHorizontal: 10, paddingVertical: 7, borderRadius: 8 }}
              >
                <Settings size={14} color={Theme.colors.text.secondary} />
              </TouchableOpacity>
            </>
          )}
        </ScrollView>

        <TouchableOpacity 
          onPress={onRefresh}
          style={{ flexDirection: 'row', alignItems: 'center', gap: 6, backgroundColor: Theme.colors.surface, borderWidth: 1, borderColor: Theme.colors.border, paddingHorizontal: 10, paddingVertical: 7, borderRadius: 8, marginLeft: 8 }}
        >
          <RefreshCw size={14} color={Theme.colors.text.secondary} />
        </TouchableOpacity>
      </View>

      {/* Live Gold Rates Strip */}
      {goldRates && (goldRates.gold24 > 0 || goldRates.gold22 > 0 || goldRates.gold18 > 0) && (
        <TouchableOpacity
          activeOpacity={0.85}
          onPress={onUpdateGoldRate}
          style={{
            flexDirection: 'row',
            alignItems: 'center',
            justifyContent: 'space-between',
            flexWrap: 'wrap',
            gap: 10,
            backgroundColor: Theme.colors.surface,
            borderWidth: 1,
            borderColor: Theme.colors.border,
            borderRadius: 12,
            paddingHorizontal: 14,
            paddingVertical: 10,
            marginBottom: 12,
          }}
        >
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
            <Coins size={14} color="#F59E0B" />
            <Text style={{ fontSize: 11, fontWeight: '800', color: Theme.colors.text.secondary, textTransform: 'uppercase', letterSpacing: 0.4 }}>
              Today's Bullion Rates
            </Text>
          </View>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 14, flexWrap: 'wrap' }}>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 5 }}>
              <Text style={{ fontSize: 10, fontWeight: '700', color: Theme.colors.text.muted }}>24K</Text>
              <Text style={{ fontSize: 13, fontWeight: '900', color: Theme.colors.text.primary }}>
                ₹{goldRates.gold24.toLocaleString('en-IN')}/g
              </Text>
            </View>
            <Separator orientation="vertical" style={{ height: 14 }} />
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 5 }}>
              <Text style={{ fontSize: 10, fontWeight: '700', color: Theme.colors.text.muted }}>22K</Text>
              <Text style={{ fontSize: 13, fontWeight: '900', color: Theme.colors.status.success }}>
                ₹{goldRates.gold22.toLocaleString('en-IN')}/g
              </Text>
            </View>
            <Separator orientation="vertical" style={{ height: 14 }} />
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 5 }}>
              <Text style={{ fontSize: 10, fontWeight: '700', color: Theme.colors.text.muted }}>18K</Text>
              <Text style={{ fontSize: 13, fontWeight: '900', color: Theme.colors.text.primary }}>
                ₹{goldRates.gold18.toLocaleString('en-IN')}/g
              </Text>
            </View>
          </View>
        </TouchableOpacity>
      )}

      {/* KPI Stats Cards */}
      {role === 'admin' && (
        <View style={{ flexDirection: 'row', gap: 10, marginBottom: 10 }}>
          {/* Total Items Card */}
          <Card className="flex-1 p-4 border-border bg-card rounded-xl">
            <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
              <Text className="text-[11px] font-semibold text-muted-foreground uppercase tracking-wider">Inventory</Text>
              <Package size={16} color={Theme.colors.text.primary} />
            </View>
            <Text className="text-2xl sm:text-3xl font-black text-foreground mt-2 tracking-tight">{stats.total}</Text>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6, marginTop: 4 }}>
              <Badge variant="outline" className="border-border bg-muted/40 px-1.5 py-0">
                <Text className="text-foreground font-bold text-[9px]">Live Items</Text>
              </Badge>
            </View>
          </Card>

          {/* Today's Sales Card */}
          <Card className="flex-1 p-4 border-border bg-card rounded-xl">
            <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
              <Text className="text-[11px] font-semibold text-muted-foreground uppercase tracking-wider">Sales Today</Text>
              <ShoppingBag size={16} color={Theme.colors.status.success} />
            </View>
            <Text className="text-2xl sm:text-3xl font-black text-foreground mt-2 tracking-tight">₹{stats.salesToday.toLocaleString('en-IN')}</Text>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6, marginTop: 4 }}>
              <Badge variant="outline" className="border-emerald-500/30 bg-emerald-500/10 px-1.5 py-0">
                <Text className="text-emerald-500 font-bold text-[9px]">Active</Text>
              </Badge>
            </View>
          </Card>
        </View>
      )}

      {/* Admin Only: Invoiced Sales & Revenue (Horizontal Interactive Sparkline Card) */}
      {role === 'admin' && ornateSalesSummary && (
        <TouchableOpacity
          activeOpacity={0.88}
          onPress={() => onNavigate && onNavigate('sales')}
          style={{
            backgroundColor: Theme.colors.surface,
            borderWidth: 1,
            borderColor: Theme.colors.border,
            borderRadius: 14,
            padding: 14,
            marginBottom: 12,
          }}
        >
          {/* Top Bar: Title, Badges & Click Hint */}
          <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 10 }}>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
              <TrendingUp size={15} color={Theme.colors.text.primary} />
              <Text style={{ fontSize: 13, fontWeight: '800', color: Theme.colors.text.primary, letterSpacing: -0.2 }}>
                Invoiced Sales & Performance
              </Text>
              <Badge variant="outline" className="border-border bg-muted/40 px-1.5 py-0">
                <Text style={{ fontSize: 8, fontWeight: '800', color: Theme.colors.text.primary }}>ADMIN ONLY</Text>
              </Badge>
              <Badge variant="outline" className="border-emerald-500/30 bg-emerald-500/10 px-1.5 py-0">
                <Text style={{ fontSize: 8, fontWeight: '900', color: Theme.colors.status.success }}>FY 2026-27</Text>
              </Badge>
            </View>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 4 }}>
              <Text style={{ fontSize: 10, fontWeight: '700', color: Theme.colors.text.secondary }}>
                Click to open Sales Screen
              </Text>
              <ArrowUpRight size={13} color={Theme.colors.text.secondary} />
            </View>
          </View>

          {/* Horizontal Layout: KPIs on Left, Sparkline on Right */}
          <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 16 }}>
            {/* Left KPIs in Horizontal Flow */}
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 18, flexWrap: 'wrap' }}>
              <View>
                <Text style={{ fontSize: 9, fontWeight: '700', color: Theme.colors.text.secondary, textTransform: 'uppercase' }}>
                  Total Sales (FY)
                </Text>
                <Text style={{ fontSize: 20, fontWeight: '900', color: Theme.colors.text.primary, marginTop: 1 }}>
                  ₹{(ornateSalesSummary.totalRevenue / 10000000).toFixed(2)} Cr
                </Text>
                <Text style={{ fontSize: 9, color: Theme.colors.text.muted }}>
                  {ornateSalesSummary.totalPieces} pcs invoiced
                </Text>
              </View>

              <Separator orientation="vertical" style={{ height: 32 }} />

              <View>
                <Text style={{ fontSize: 9, fontWeight: '700', color: Theme.colors.text.secondary, textTransform: 'uppercase' }}>
                  Pure Gold Sold
                </Text>
                <Text style={{ fontSize: 16, fontWeight: '900', color: Theme.colors.text.primary, marginTop: 1 }}>
                  {(ornateSalesSummary.totalNetWt / 1000).toFixed(2)} kg
                </Text>
                <Text style={{ fontSize: 9, color: Theme.colors.text.muted }}>
                  Gross: {(ornateSalesSummary.totalGrossWt / 1000).toFixed(2)} kg
                </Text>
              </View>

              <Separator orientation="vertical" style={{ height: 32 }} />

              <View>
                <Text style={{ fontSize: 9, fontWeight: '700', color: Theme.colors.text.secondary, textTransform: 'uppercase' }}>
                  Making / Labour
                </Text>
                <Text style={{ fontSize: 16, fontWeight: '900', color: Theme.colors.status.success, marginTop: 1 }}>
                  ₹{(ornateSalesSummary.totalLabourRevenue / 100000).toFixed(1)} L
                </Text>
                <Text style={{ fontSize: 9, color: Theme.colors.text.muted }}>
                  Craftsmanship
                </Text>
              </View>
            </View>

            {/* Right: Horizontal Sparkline Graph */}
            <View style={{ flex: 1, minWidth: 200, maxWidth: 420, alignItems: 'flex-end' }}>
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6, marginBottom: 2 }}>
                <Text style={{ fontSize: 9, fontWeight: '700', color: Theme.colors.text.secondary }}>Monthly Trend</Text>
                <Badge variant="outline" className="border-border bg-muted/40 px-1 py-0">
                  <Text style={{ fontSize: 8, fontWeight: '800', color: Theme.colors.text.primary }}>Peak: Jul (₹2.10 Cr)</Text>
                </Badge>
              </View>
              <SparkLineChart
                data={ornateSalesSummary.monthly.map(m => m.revenue)}
                labels={ornateSalesSummary.monthly.map(m => m.label.split(' ')[0])}
                plotType="line"
                area={true}
                curve="natural"
                height={40}
                showHighlight={true}
                showTooltip={false}
                color={Theme.colors.text.primary}
              />
              <View style={{ flexDirection: 'row', justifyContent: 'space-between', width: '100%', marginTop: 2, paddingHorizontal: 4 }}>
                {ornateSalesSummary.monthly.map(m => (
                  <Text key={m.month} style={{ fontSize: 8, fontWeight: '600', color: Theme.colors.text.muted }}>
                    {m.label.split(' ')[0]}
                  </Text>
                ))}
              </View>
            </View>
          </View>
        </TouchableOpacity>
      )}

      {/* Admin Only: Bank Book & Accounts (Horizontal Interactive Sparkline Card) */}
      {role === 'admin' && bankBookSummary && (
        <TouchableOpacity
          activeOpacity={0.88}
          onPress={() => onNavigate && onNavigate('accounts')}
          style={{
            backgroundColor: Theme.colors.surface,
            borderWidth: 1,
            borderColor: Theme.colors.border,
            borderRadius: 14,
            padding: 14,
            marginBottom: 14,
          }}
        >
          {/* Top Bar */}
          <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 10 }}>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
              <Wallet size={15} color={Theme.colors.text.primary} />
              <Text style={{ fontSize: 13, fontWeight: '800', color: Theme.colors.text.primary, letterSpacing: -0.2 }}>
                Bank Book &amp; Accounts
              </Text>
              <Badge variant="outline" className="border-border bg-muted/40 px-1.5 py-0">
                <Text style={{ fontSize: 8, fontWeight: '800', color: Theme.colors.text.primary }}>ADMIN ONLY</Text>
              </Badge>
              <Badge variant="outline" className="border-blue-500/30 bg-blue-500/10 px-1.5 py-0">
                <Text style={{ fontSize: 8, fontWeight: '900', color: Theme.colors.status.info }}>ORNATE NX</Text>
              </Badge>
            </View>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 4 }}>
              <Text style={{ fontSize: 10, fontWeight: '700', color: Theme.colors.text.secondary }}>
                Click to open Accounts Screen
              </Text>
              <ArrowUpRight size={13} color={Theme.colors.text.secondary} />
            </View>
          </View>

          {/* Horizontal Layout: Bank/Cash KPIs on Left, Sparkline on Right */}
          <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 16 }}>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 18, flexWrap: 'wrap' }}>
              <View>
                <Text style={{ fontSize: 9, fontWeight: '700', color: Theme.colors.text.secondary, textTransform: 'uppercase' }}>
                  {bankBookSummary.hdfcName}
                </Text>
                <Text style={{ fontSize: 18, fontWeight: '900', color: Theme.colors.text.primary, marginTop: 1 }}>
                  ₹{formatDrCr(bankBookSummary.hdfcClosing)}
                </Text>
                <Text style={{ fontSize: 9, color: Theme.colors.text.muted }}>
                  In: ₹{(bankBookSummary.totalDr / 10000000).toFixed(2)}Cr • Out: ₹{(bankBookSummary.totalCr / 10000000).toFixed(2)}Cr
                </Text>
              </View>

              <Separator orientation="vertical" style={{ height: 32 }} />

              <View>
                <Text style={{ fontSize: 9, fontWeight: '700', color: Theme.colors.text.secondary, textTransform: 'uppercase' }}>
                  Cash Book
                </Text>
                <Text style={{ fontSize: 16, fontWeight: '900', color: Theme.colors.status.success, marginTop: 1 }}>
                  ₹{formatDrCr(bankBookSummary.cashClosing)}
                </Text>
                <Text style={{ fontSize: 9, color: Theme.colors.text.muted }}>
                  FY 2026-27 Closing
                </Text>
              </View>

              <Separator orientation="vertical" style={{ height: 32 }} />

              <View>
                <Text style={{ fontSize: 9, fontWeight: '700', color: Theme.colors.text.secondary, textTransform: 'uppercase' }}>
                  HDFC Card Recv.
                </Text>
                <Text style={{ fontSize: 16, fontWeight: '900', color: bankBookSummary.cardBalance >= 0 ? Theme.colors.text.primary : Theme.colors.status.error, marginTop: 1 }}>
                  ₹{formatIndianCurrency(Math.abs(bankBookSummary.cardBalance))}
                </Text>
                <Text style={{ fontSize: 9, color: Theme.colors.text.muted }}>
                  {bankBookSummary.txCount} FY entries
                </Text>
              </View>
            </View>

            {/* Right: Horizontal Bank Balance Sparkline */}
            <View style={{ flex: 1, minWidth: 200, maxWidth: 420, alignItems: 'flex-end' }}>
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6, marginBottom: 2 }}>
                <Text style={{ fontSize: 9, fontWeight: '700', color: Theme.colors.text.secondary }}>Bank Balance Trend</Text>
                <Badge variant="outline" className="border-border bg-muted/40 px-1 py-0">
                  <Text style={{ fontSize: 8, fontWeight: '800', color: Theme.colors.status.info }}>Monthly</Text>
                </Badge>
              </View>
              <SparkLineChart
                data={bankBookSummary.monthlySeries.map((m) => m.clBal)}
                labels={bankBookSummary.monthlySeries.map((m) => m.label)}
                plotType="line"
                area={true}
                curve="natural"
                height={40}
                showHighlight={true}
                showTooltip={false}
                color={Theme.colors.status.info}
              />
              <View style={{ flexDirection: 'row', justifyContent: 'space-between', width: '100%', marginTop: 2, paddingHorizontal: 4 }}>
                {bankBookSummary.monthlySeries.map((m) => (
                  <Text key={m.label} style={{ fontSize: 8, fontWeight: '600', color: Theme.colors.text.muted }}>
                    {m.label}
                  </Text>
                ))}
              </View>
            </View>
          </View>
        </TouchableOpacity>
      )}

      {/* Admin Only: Payment Collections & Receivables/Payables 2-Column Row */}
      {role === 'admin' && (invoiceSummary || receivablesSummary) && (
        <View style={{ flexDirection: 'row', gap: 12, flexWrap: 'wrap', marginBottom: 12 }}>
          {invoiceSummary && (
            <TouchableOpacity
              activeOpacity={0.88}
              onPress={() => onNavigate && onNavigate('sales')}
              style={{
                flex: 1,
                minWidth: 280,
                backgroundColor: Theme.colors.surface,
                borderWidth: 1,
                borderColor: Theme.colors.border,
                borderRadius: 14,
                padding: 14,
              }}
            >
              <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 10 }}>
                <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
                  <ShoppingBag size={14} color={Theme.colors.text.primary} />
                  <Text style={{ fontSize: 12, fontWeight: '800', color: Theme.colors.text.primary }}>
                    Payment Collections
                  </Text>
                  <Badge variant="outline" className="border-border bg-muted/40 px-1.5 py-0">
                    <Text style={{ fontSize: 8, fontWeight: '800', color: Theme.colors.text.secondary }}>
                      {invoiceSummary.count} INVOICES
                    </Text>
                  </Badge>
                </View>
                <ArrowUpRight size={13} color={Theme.colors.text.secondary} />
              </View>

              {/* Stacked Payment Proportion Bar */}
              {(() => {
                const denom = invoiceSummary.totalBill || 1;
                const cashPct = Math.round((invoiceSummary.cashTotal / denom) * 100);
                const bankPct = Math.round((invoiceSummary.bankTotal / denom) * 100);
                const cardPct = Math.round((invoiceSummary.cardTotal / denom) * 100);
                const creditPct = Math.max(0, 100 - cashPct - bankPct - cardPct);
                return (
                  <View style={{ height: 6, borderRadius: 3, backgroundColor: Theme.colors.background, flexDirection: 'row', overflow: 'hidden', marginBottom: 10 }}>
                    {cashPct > 0 && <View style={{ width: `${cashPct}%`, backgroundColor: '#10B981' }} />}
                    {bankPct > 0 && <View style={{ width: `${bankPct}%`, backgroundColor: '#3B82F6' }} />}
                    {cardPct > 0 && <View style={{ width: `${cardPct}%`, backgroundColor: '#F59E0B' }} />}
                    {creditPct > 0 && <View style={{ width: `${creditPct}%`, backgroundColor: '#71717A' }} />}
                  </View>
                );
              })()}

              <View style={{ flexDirection: 'row', justifyContent: 'space-between', flexWrap: 'wrap', gap: 8 }}>
                <View>
                  <Text style={{ fontSize: 9, fontWeight: '700', color: '#10B981' }}>CASH</Text>
                  <Text style={{ fontSize: 12, fontWeight: '900', color: Theme.colors.text.primary }}>
                    ₹{(invoiceSummary.cashTotal / 100000).toFixed(1)}L
                  </Text>
                </View>
                <View>
                  <Text style={{ fontSize: 9, fontWeight: '700', color: '#3B82F6' }}>BANK</Text>
                  <Text style={{ fontSize: 12, fontWeight: '900', color: Theme.colors.text.primary }}>
                    ₹{(invoiceSummary.bankTotal / 100000).toFixed(1)}L
                  </Text>
                </View>
                <View>
                  <Text style={{ fontSize: 9, fontWeight: '700', color: '#F59E0B' }}>CARD</Text>
                  <Text style={{ fontSize: 12, fontWeight: '900', color: Theme.colors.text.primary }}>
                    ₹{(invoiceSummary.cardTotal / 100000).toFixed(1)}L
                  </Text>
                </View>
                <View>
                  <Text style={{ fontSize: 9, fontWeight: '700', color: Theme.colors.text.muted }}>CREDIT / OTHER</Text>
                  <Text style={{ fontSize: 12, fontWeight: '900', color: Theme.colors.text.secondary }}>
                    ₹{(invoiceSummary.creditTotal / 100000).toFixed(1)}L
                  </Text>
                </View>
              </View>
            </TouchableOpacity>
          )}

          {receivablesSummary && (
            <TouchableOpacity
              activeOpacity={0.88}
              onPress={() => onNavigate && onNavigate('accounts')}
              style={{
                flex: 1,
                minWidth: 280,
                backgroundColor: Theme.colors.surface,
                borderWidth: 1,
                borderColor: Theme.colors.border,
                borderRadius: 14,
                padding: 14,
              }}
            >
              <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 10 }}>
                <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
                  <Wallet size={14} color={Theme.colors.text.primary} />
                  <Text style={{ fontSize: 12, fontWeight: '800', color: Theme.colors.text.primary }}>
                    Receivables &amp; Payables
                  </Text>
                  <Badge variant="outline" className="border-border bg-muted/40 px-1.5 py-0">
                    <Text style={{ fontSize: 8, fontWeight: '800', color: Theme.colors.text.secondary }}>LEDGERS</Text>
                  </Badge>
                </View>
                <ArrowUpRight size={13} color={Theme.colors.text.secondary} />
              </View>

              <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 14 }}>
                <View style={{ flex: 1 }}>
                  <Text style={{ fontSize: 9, fontWeight: '700', color: Theme.colors.text.secondary, textTransform: 'uppercase' }}>
                    Customer Dues (Debtors)
                  </Text>
                  <Text style={{ fontSize: 17, fontWeight: '900', color: Theme.colors.status.success, marginTop: 2 }}>
                    ₹{formatDrCr(receivablesSummary.debtors)}
                  </Text>
                </View>
                <Separator orientation="vertical" style={{ height: 30 }} />
                <View style={{ flex: 1 }}>
                  <Text style={{ fontSize: 9, fontWeight: '700', color: Theme.colors.text.secondary, textTransform: 'uppercase' }}>
                    Karigar &amp; Suppliers
                  </Text>
                  <Text style={{ fontSize: 17, fontWeight: '900', color: Theme.colors.status.error, marginTop: 2 }}>
                    ₹{formatDrCr(receivablesSummary.creditors)}
                  </Text>
                </View>
              </View>
            </TouchableOpacity>
          )}
        </View>
      )}

      {/* Admin Only: Stock Mix, Exhibition & Inventory Health */}
      {role === 'admin' && inventoryHealth && (
        <TouchableOpacity
          activeOpacity={0.88}
          onPress={() => onNavigate && onNavigate('inventory')}
          style={{
            backgroundColor: Theme.colors.surface,
            borderWidth: 1,
            borderColor: Theme.colors.border,
            borderRadius: 14,
            padding: 14,
            marginBottom: 14,
          }}
        >
          <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 10 }}>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6, flexWrap: 'wrap' }}>
              <Package size={14} color={Theme.colors.text.primary} />
              <Text style={{ fontSize: 12, fontWeight: '800', color: Theme.colors.text.primary }}>
                Stock Purity Mix &amp; Health
              </Text>
              <Badge variant="outline" className="border-blue-500/30 bg-blue-500/10 px-1.5 py-0">
                <Text style={{ fontSize: 8, fontWeight: '800', color: Theme.colors.status.info }}>
                  EXHIBITION: {inventoryHealth.exhibitionCount}
                </Text>
              </Badge>
              {inventoryHealth.missingPhotoCount > 0 && (
                <Badge variant="outline" className="border-amber-500/30 bg-amber-500/10 px-1.5 py-0">
                  <Text style={{ fontSize: 8, fontWeight: '800', color: '#F59E0B' }}>
                    {inventoryHealth.missingPhotoCount} NO PHOTO
                  </Text>
                </Badge>
              )}
              {inventoryHealth.missingLocationCount > 0 && (
                <Badge variant="outline" className="border-red-500/30 bg-red-500/10 px-1.5 py-0">
                  <Text style={{ fontSize: 8, fontWeight: '800', color: Theme.colors.status.error }}>
                    {inventoryHealth.missingLocationCount} NO LOCATION
                  </Text>
                </Badge>
              )}
            </View>
            <ArrowUpRight size={13} color={Theme.colors.text.secondary} />
          </View>

          <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
            {inventoryHealth.purityMix.map((p) => (
              <View
                key={p.purity}
                style={{
                  backgroundColor: Theme.colors.background,
                  borderWidth: 1,
                  borderColor: Theme.colors.border,
                  borderRadius: 8,
                  paddingHorizontal: 10,
                  paddingVertical: 6,
                  flexDirection: 'row',
                  alignItems: 'center',
                  gap: 6,
                }}
              >
                <Text style={{ fontSize: 11, fontWeight: '800', color: Theme.colors.text.primary }}>{p.purity}</Text>
                <Text style={{ fontSize: 10, color: Theme.colors.text.muted }}>{p.count} pcs</Text>
                <Text style={{ fontSize: 10, fontWeight: '700', color: Theme.colors.text.secondary }}>
                  {p.netWt >= 1000 ? `${(p.netWt / 1000).toFixed(2)}kg` : `${p.netWt.toFixed(1)}g`}
                </Text>
              </View>
            ))}
          </View>
        </TouchableOpacity>
      )}

      {/* Live Recent Movements Activity (Hidden on Admin Dashboard) */}
      {role !== 'admin' && (
        <Card className="border-border bg-card shadow-sm rounded-2xl overflow-hidden mb-6">
        <CardHeader className="flex-row items-center justify-between pb-3 pt-4 px-5">
          <View>
            <CardTitle className="text-base font-bold text-foreground">Recent Movements</CardTitle>
            <CardDescription className="text-xs text-muted-foreground">Live transaction and scan log</CardDescription>
          </View>
          <Badge variant="outline" className="border-border bg-muted/40">
            <Text className="text-[10px] font-bold text-muted-foreground">{recentActivity.length} events</Text>
          </Badge>
        </CardHeader>

        <CardContent className="px-5 pb-4 pt-0">
          {recentActivity.length > 0 ? (
            recentActivity.map((item, index) => {
              const isLast = index === recentActivity.length - 1;
              const isIncoming = item.type === 'IN';
              return (
                <TouchableOpacity 
                  key={item.id} 
                  onPress={() => onEstimation && onEstimation(item.items)}
                  style={{ 
                    flexDirection: 'row', 
                    alignItems: 'center', 
                    paddingVertical: 12,
                    borderBottomWidth: isLast ? 0 : 1,
                    borderBottomColor: Theme.colors.border 
                  }}
                  activeOpacity={0.7}
                >
                  <View 
                    style={{ 
                      width: 36, 
                      height: 36, 
                      borderRadius: 10, 
                      backgroundColor: isIncoming ? 'rgba(34, 197, 94, 0.15)' : 'rgba(239, 68, 68, 0.15)',
                      alignItems: 'center', 
                      justifyContent: 'center',
                      marginRight: 12 
                    }}
                  >
                    {isIncoming ? (
                      <ArrowDownLeft size={18} color="#16a34a" />
                    ) : (
                      <ArrowUpRight size={18} color="#dc2626" />
                    )}
                  </View>
                  <View style={{ flex: 1 }}>
                    <Text style={{ fontSize: 14, fontWeight: '700', color: Theme.colors.text.primary }} numberOfLines={1}>
                      {item.items?.name || 'Stock Item'}
                    </Text>
                    <Text style={{ fontSize: 11, color: Theme.colors.text.muted, marginTop: 2 }}>
                      {new Date(item.created_at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })} • {new Date(item.created_at).toLocaleDateString()}
                    </Text>
                  </View>
                  <Badge 
                    variant={isIncoming ? "default" : "destructive"}
                    className={cn("px-2.5 py-0.5", isIncoming ? "bg-green-600" : "bg-red-600")}
                  >
                    <Text style={{ fontSize: 12, fontWeight: '900', color: '#ffffff' }}>
                      {isIncoming ? '+' : '-'}{item.quantity_changed}
                    </Text>
                  </Badge>
                </TouchableOpacity>
              );
            })
          ) : (
            <View style={{ paddingVertical: 30, alignItems: 'center', justifyContent: 'center' }}>
              <Clock size={32} color={Theme.colors.border} />
              <Text style={{ color: Theme.colors.text.muted, marginTop: 8, fontSize: 13, fontWeight: '600' }}>
                No recent movements recorded
              </Text>
            </View>
          )}
        </CardContent>
        </Card>
      )}

      <MasterRatesModal isVisible={showRatesModal} onClose={() => setShowRatesModal(false)} />
      <EmployeeManagementModal isVisible={showEmployeesModal} onClose={() => setShowEmployeesModal(false)} />
      <UserManagementModal isVisible={showUsersModal} onClose={() => setShowUsersModal(false)} />
      <RoleControlsModal isVisible={showRoleControlsModal} onClose={() => setShowRoleControlsModal(false)} />
    </ScrollView>
  );
}
