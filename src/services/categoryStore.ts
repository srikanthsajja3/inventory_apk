import { useSyncExternalStore } from 'react';
import { supabase } from '../../supabase';
import { CacheService } from './cacheService';

export interface Category {
  id: string;
  name: string;
  parent_id: string | null;
  sort_order?: number;
  icon?: string;
  is_pinned?: boolean;
  item_count?: number;
  total_gross_wt?: number;
  total_net_wt?: number;
  created_at?: string;
  isVirtual?: boolean;
}

export interface NormalizedCategoriesState {
  byId: Record<string, Category>;
  rootIds: string[];
  childrenByParentId: Record<string, string[]>;
  isLoaded: boolean;
}

let currentState: NormalizedCategoriesState = {
  byId: {},
  rootIds: [],
  childrenByParentId: {},
  isLoaded: false,
};

const listeners = new Set<() => void>();

function notify() {
  listeners.forEach(fn => fn());
}

function normalize(list: Category[]): NormalizedCategoriesState {
  const byId: Record<string, Category> = {};
  const rootIds: string[] = [];
  const childrenByParentId: Record<string, string[]> = {};

  // Sort: pinned first, then sort_order, then alphabetical
  const sorted = [...list].sort((a, b) => {
    if (a.is_pinned && !b.is_pinned) return -1;
    if (!a.is_pinned && b.is_pinned) return 1;
    const orderA = a.sort_order ?? 0;
    const orderB = b.sort_order ?? 0;
    if (orderA !== orderB) return orderA - orderB;
    return (a.name || '').localeCompare(b.name || '');
  });

  sorted.forEach(cat => {
    byId[cat.id] = cat;
    if (!cat.parent_id) {
      rootIds.push(cat.id);
    } else {
      if (!childrenByParentId[cat.parent_id]) {
        childrenByParentId[cat.parent_id] = [];
      }
      childrenByParentId[cat.parent_id].push(cat.id);
    }
  });

  return {
    byId,
    rootIds,
    childrenByParentId,
    isLoaded: true,
  };
}

let realtimeChannel: any = null;
let isInitializing = false;

export const categoryStore = {
  getSnapshot(): NormalizedCategoriesState {
    return currentState;
  },

  subscribe(listener: () => void): () => void {
    listeners.add(listener);
    return () => {
      listeners.delete(listener);
    };
  },

  async init(): Promise<void> {
    if (isInitializing) return;
    isInitializing = true;

    try {
      // 1. Instant Cache Load for 0ms Startup
      const cached = await CacheService.getCategories();
      if (cached && cached.length > 0) {
        currentState = normalize(cached);
        notify();
      }

      // 2. Fetch Fresh from Supabase (try stock summary view first, fallback to categories)
      let data: any[] | null = null;
      try {
        const summaryRes = await (supabase as any)
          .from('category_stock_summary')
          .select('*');

        if (!summaryRes.error && summaryRes.data && summaryRes.data.length > 0) {
          data = summaryRes.data.map((row: any) => ({
            id: row.category_id,
            name: row.name,
            parent_id: row.parent_id,
            sort_order: row.sort_order,
            icon: row.icon,
            is_pinned: row.is_pinned,
            item_count: row.item_count,
            total_gross_wt: row.total_gross_wt,
            total_net_wt: row.total_net_wt,
          }));
        }
      } catch {
        // View not applied yet
      }

      if (!data) {
        const { data: catData, error } = await supabase
          .from('categories')
          .select('*')
          .order('name');

        if (!error && catData) {
          data = catData;
        }
      }

      if (data) {
        currentState = normalize(data);
        CacheService.setCategories(data);
        notify();
      }

      // 3. Connect Supabase Realtime channel
      this.subscribeRealtime();
    } catch (err) {
      console.warn('[categoryStore] Error initializing:', err);
    } finally {
      isInitializing = false;
    }
  },

  subscribeRealtime() {
    if (realtimeChannel) return;

    realtimeChannel = supabase
      .channel('categories-realtime-channel')
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'categories' },
        (payload: any) => {
          this.handleRealtimeEvent(payload);
        }
      )
      .subscribe((status: string) => {
        if (status === 'SUBSCRIBED') {
          // Connected cleanly to Realtime
        }
      });
  },

  handleRealtimeEvent(payload: any) {
    const { eventType, new: newRecord, old: oldRecord } = payload;
    const currentList = Object.values(currentState.byId);

    let updatedList: Category[];
    if (eventType === 'INSERT') {
      updatedList = [...currentList.filter(c => c.id !== newRecord.id), newRecord];
    } else if (eventType === 'UPDATE') {
      updatedList = currentList.map(c => (c.id === newRecord.id ? { ...c, ...newRecord } : c));
    } else if (eventType === 'DELETE') {
      updatedList = currentList.filter(c => c.id !== oldRecord.id);
    } else {
      return;
    }

    currentState = normalize(updatedList);
    CacheService.setCategories(updatedList);
    notify();
  },

  getCategory(id: string | null): Category | null {
    if (!id) return null;
    return currentState.byId[id] || null;
  },

  getChildren(parentId: string | null): Category[] {
    const ids = parentId ? currentState.childrenByParentId[parentId] : currentState.rootIds;
    if (!ids) return [];
    return ids.map(id => currentState.byId[id]).filter(Boolean);
  },

  getRootCategories(): Category[] {
    return currentState.rootIds.map(id => currentState.byId[id]).filter(Boolean);
  },

  getCategoryPath(categoryId: string | null): string {
    if (!categoryId) return 'Root';
    const path: string[] = [];
    let currentId: string | null = categoryId;
    let guard = 0;

    while (currentId && guard < 20) {
      guard++;
      const cat = currentState.byId[currentId];
      if (cat) {
        path.unshift(cat.name);
        currentId = cat.parent_id;
      } else {
        break;
      }
    }

    return path.join(' > ') || 'Root';
  },

  destroy() {
    if (realtimeChannel) {
      supabase.removeChannel(realtimeChannel);
      realtimeChannel = null;
    }
    listeners.clear();
  }
};

// Auto-initialize on import
categoryStore.init();

// React Hooks
export function useCategories(): NormalizedCategoriesState {
  return useSyncExternalStore(categoryStore.subscribe, categoryStore.getSnapshot);
}

export function useRootCategories(): Category[] {
  const { rootIds, byId } = useCategories();
  return rootIds.map(id => byId[id]).filter(Boolean);
}

export function useCategoryChildren(parentId: string | null): Category[] {
  const { childrenByParentId, byId, rootIds } = useCategories();
  const ids = parentId ? (childrenByParentId[parentId] || []) : rootIds;
  return ids.map(id => byId[id]).filter(Boolean);
}

export function useCategoryPath(categoryId: string | null): string {
  useCategories(); // Subscribe to updates
  return categoryStore.getCategoryPath(categoryId);
}
