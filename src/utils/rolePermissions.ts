import { Platform } from 'react-native';
import * as SecureStore from 'expo-secure-store';
import { supabase } from '../../supabase';

export type ControlledRole = 'staff' | 'inventory' | 'cashier';
export type AppRole = 'admin' | ControlledRole | null;

export interface RolePermissions {
  canViewInventory: boolean;
  canViewScan: boolean;
  canViewEstimation: boolean;
  canAddItems: boolean;
  canEditItems: boolean;
  canUploadPhotos: boolean;
  canDeleteItems: boolean;
  canSellItems: boolean;
  canViewValuation: boolean;
  canViewPurchaseCost: boolean;
}

export type RolePermissionsMap = Record<ControlledRole, RolePermissions>;

export const ADMIN_FULL_PERMISSIONS: RolePermissions = {
  canViewInventory: true,
  canViewScan: true,
  canViewEstimation: true,
  canAddItems: true,
  canEditItems: true,
  canUploadPhotos: true,
  canDeleteItems: true,
  canSellItems: true,
  canViewValuation: true,
  canViewPurchaseCost: true,
};

export const DEFAULT_ROLE_PERMISSIONS: RolePermissionsMap = {
  staff: {
    canViewInventory: true,
    canViewScan: true,
    canViewEstimation: true,
    canAddItems: false,
    canEditItems: false,
    canUploadPhotos: true,
    canDeleteItems: false,
    canSellItems: true,
    canViewValuation: false,
    canViewPurchaseCost: false,
  },
  inventory: {
    canViewInventory: true,
    canViewScan: true,
    canViewEstimation: true,
    canAddItems: true,
    canEditItems: true,
    canUploadPhotos: true,
    canDeleteItems: false,
    canSellItems: true,
    canViewValuation: false,
    canViewPurchaseCost: true,
  },
  cashier: {
    canViewInventory: false,
    canViewScan: true,
    canViewEstimation: true,
    canAddItems: false,
    canEditItems: false,
    canUploadPhotos: false,
    canDeleteItems: false,
    canSellItems: true,
    canViewValuation: false,
    canViewPurchaseCost: false,
  },
};

export const PERMISSION_SECTIONS: Array<{
  title: string;
  items: Array<{ key: keyof RolePermissions; label: string; description: string }>;
}> = [
  {
    title: 'Screen & Tab Access',
    items: [
      { key: 'canViewInventory', label: 'Inventory Tab', description: 'Browse folders, stock items, and locations' },
      { key: 'canViewScan', label: 'Scan & Audit Tab', description: 'Scan QR/barcodes and audit items' },
      { key: 'canViewEstimation', label: 'Bill Estimator', description: 'Open price calculator & print estimates' },
    ],
  },
  {
    title: 'Inventory Actions',
    items: [
      { key: 'canAddItems', label: 'Add Items & Folders', description: 'Create new items or category folders' },
      { key: 'canEditItems', label: 'Edit Item Details', description: 'Edit weights, purity, wastage & SKU fields' },
      { key: 'canUploadPhotos', label: 'Upload Product Photos', description: 'Capture or update item images' },
      { key: 'canDeleteItems', label: 'Delete Items & Folders', description: 'Remove items or folders from inventory' },
    ],
  },
  {
    title: 'Sales & Sensitive Data',
    items: [
      { key: 'canSellItems', label: 'Mark Items Sold', description: 'Complete sales and assign salesperson' },
      { key: 'canViewValuation', label: 'View Stock Valuation', description: 'See total folder & item estimated values' },
      { key: 'canViewPurchaseCost', label: 'View Cost & Labour', description: 'See purchase cost, labour & stone cost' },
    ],
  },
];

const CACHE_KEY = 'cached_role_permissions_v1';
const DB_KEY = 'role_permissions_v1';
const DB_CATEGORY = 'role_permissions';

let inMemoryMap: RolePermissionsMap = cloneDefaults();
const listeners = new Set<(map: RolePermissionsMap) => void>();

function cloneDefaults(): RolePermissionsMap {
  return {
    staff: { ...DEFAULT_ROLE_PERMISSIONS.staff },
    inventory: { ...DEFAULT_ROLE_PERMISSIONS.inventory },
    cashier: { ...DEFAULT_ROLE_PERMISSIONS.cashier },
  };
}

function mergeWithDefaults(raw: any): RolePermissionsMap {
  const base = cloneDefaults();
  if (!raw || typeof raw !== 'object') return base;
  (['staff', 'inventory', 'cashier'] as ControlledRole[]).forEach((r) => {
    if (raw[r] && typeof raw[r] === 'object') {
      base[r] = { ...base[r], ...raw[r] };
    }
  });
  return base;
}

export function getPermissionsForRole(role: AppRole, map: RolePermissionsMap = inMemoryMap): RolePermissions {
  if (role === 'admin') return ADMIN_FULL_PERMISSIONS;
  if (role === 'staff' || role === 'inventory' || role === 'cashier') {
    return map[role] || DEFAULT_ROLE_PERMISSIONS[role];
  }
  return DEFAULT_ROLE_PERMISSIONS.cashier;
}

export function subscribeRolePermissions(cb: (map: RolePermissionsMap) => void): () => void {
  listeners.add(cb);
  return () => {
    listeners.delete(cb);
  };
}

function notifyAll(next: RolePermissionsMap) {
  inMemoryMap = next;
  listeners.forEach((cb) => cb(next));
}

export async function loadCachedRolePermissions(): Promise<RolePermissionsMap> {
  try {
    const raw = Platform.OS === 'web'
      ? (typeof localStorage !== 'undefined' ? localStorage.getItem(CACHE_KEY) : null)
      : await SecureStore.getItemAsync(CACHE_KEY);
    if (raw) {
      const merged = mergeWithDefaults(JSON.parse(raw));
      notifyAll(merged);
      return merged;
    }
  } catch (err) {
    console.warn('[rolePermissions] cache read error:', err);
  }
  return inMemoryMap;
}

export async function fetchRolePermissions(): Promise<RolePermissionsMap> {
  try {
    const { data, error } = await supabase
      .from('master_rates')
      .select('id, label')
      .eq('key', DB_KEY)
      .limit(1);

    if (!error && data && data.length > 0 && data[0].label) {
      const parsed = JSON.parse(data[0].label);
      const merged = mergeWithDefaults(parsed);
      const serialized = JSON.stringify(merged);
      if (Platform.OS === 'web' && typeof localStorage !== 'undefined') {
        localStorage.setItem(CACHE_KEY, serialized);
      } else {
        await SecureStore.setItemAsync(CACHE_KEY, serialized);
      }
      notifyAll(merged);
      return merged;
    }
  } catch (err) {
    console.warn('[rolePermissions] fetch error:', err);
  }
  return inMemoryMap;
}

export async function saveRolePermissions(nextMap: RolePermissionsMap): Promise<void> {
  const merged = mergeWithDefaults(nextMap);
  const serialized = JSON.stringify(merged);

  const { data: existing, error: fetchErr } = await supabase
    .from('master_rates')
    .select('id')
    .eq('key', DB_KEY)
    .limit(1);

  if (fetchErr) throw fetchErr;

  if (existing && existing.length > 0) {
    const { error } = await supabase
      .from('master_rates')
      .update({ label: serialized, category: DB_CATEGORY, value: 1 })
      .eq('id', existing[0].id);
    if (error) throw error;
  } else {
    const { error } = await supabase
      .from('master_rates')
      .insert([{ key: DB_KEY, label: serialized, category: DB_CATEGORY, value: 1 }]);
    if (error) throw error;
  }

  if (Platform.OS === 'web' && typeof localStorage !== 'undefined') {
    localStorage.setItem(CACHE_KEY, serialized);
  } else {
    await SecureStore.setItemAsync(CACHE_KEY, serialized);
  }
  notifyAll(merged);
}
