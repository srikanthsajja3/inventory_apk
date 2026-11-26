import AsyncStorage from '@react-native-async-storage/async-storage';

const CACHE_KEYS = {
  CATEGORIES: '@inventory_categories_v1',
  ALL_ITEMS: '@inventory_all_items_v1',
  ITEMS_BY_FOLDER_PREFIX: '@inventory_folder_items_v1_',
  FOLDER_STATS_PREFIX: '@inventory_folder_stats_v1_',
  LOCATIONS: '@inventory_locations_v1',
  LAST_SYNC: '@inventory_last_sync_timestamp_v1',
};

export const CacheService = {
  // 1. Categories / Folders Cache
  async getCategories(): Promise<any[] | null> {
    try {
      const data = await AsyncStorage.getItem(CACHE_KEYS.CATEGORIES);
      return data ? JSON.parse(data) : null;
    } catch (e) {
      console.warn('Cache getCategories error:', e);
      return null;
    }
  },

  async setCategories(categories: any[]): Promise<void> {
    try {
      await AsyncStorage.setItem(CACHE_KEYS.CATEGORIES, JSON.stringify(categories));
    } catch (e) {
      console.warn('Cache setCategories error:', e);
    }
  },

  // 2. Items by Folder Cache
  async getFolderItems(folderId: string | null): Promise<any[] | null> {
    try {
      const key = `${CACHE_KEYS.ITEMS_BY_FOLDER_PREFIX}${folderId || 'root'}`;
      const data = await AsyncStorage.getItem(key);
      return data ? JSON.parse(data) : null;
    } catch (e) {
      console.warn('Cache getFolderItems error:', e);
      return null;
    }
  },

  async setFolderItems(folderId: string | null, items: any[]): Promise<void> {
    try {
      const key = `${CACHE_KEYS.ITEMS_BY_FOLDER_PREFIX}${folderId || 'root'}`;
      await AsyncStorage.setItem(key, JSON.stringify(items));
    } catch (e) {
      console.warn('Cache setFolderItems error:', e);
    }
  },

  // 3. Folder Stats Cache (for quick weights & totals)
  async getFolderStats(folderId: string | null): Promise<any[] | null> {
    try {
      const key = `${CACHE_KEYS.FOLDER_STATS_PREFIX}${folderId || 'root'}`;
      const data = await AsyncStorage.getItem(key);
      return data ? JSON.parse(data) : null;
    } catch (e) {
      return null;
    }
  },

  async setFolderStats(folderId: string | null, statsItems: any[]): Promise<void> {
    try {
      const key = `${CACHE_KEYS.FOLDER_STATS_PREFIX}${folderId || 'root'}`;
      await AsyncStorage.setItem(key, JSON.stringify(statsItems));
    } catch (e) {
      console.warn('Cache setFolderStats error:', e);
    }
  },

  // 4. Locations Cache
  async getLocations(): Promise<string[] | null> {
    try {
      const data = await AsyncStorage.getItem(CACHE_KEYS.LOCATIONS);
      return data ? JSON.parse(data) : null;
    } catch (e) {
      return null;
    }
  },

  async setLocations(locations: string[]): Promise<void> {
    try {
      await AsyncStorage.setItem(CACHE_KEYS.LOCATIONS, JSON.stringify(locations));
    } catch (e) {
      console.warn('Cache setLocations error:', e);
    }
  },

  // 5. Update a single item in cache
  async updateItemInCache(folderId: string | null, updatedItem: any): Promise<void> {
    try {
      const items = await this.getFolderItems(folderId);
      if (items) {
        const nextItems = items.map(it => (it.id === updatedItem.id ? { ...it, ...updatedItem } : it));
        await this.setFolderItems(folderId, nextItems);
      }
    } catch (e) {
      console.warn('Cache updateItem error:', e);
    }
  },

  // 6. Remove item from cache (e.g. when Saled or deleted)
  async removeItemFromCache(folderId: string | null, itemId: string): Promise<void> {
    try {
      const items = await this.getFolderItems(folderId);
      if (items) {
        const nextItems = items.filter(it => it.id !== itemId);
        await this.setFolderItems(folderId, nextItems);
      }
    } catch (e) {
      console.warn('Cache removeItem error:', e);
    }
  },

  // 7. Clear all cached inventory data
  async clearInventoryCache(): Promise<void> {
    try {
      const allKeys = await AsyncStorage.getAllKeys();
      const inventoryKeys = allKeys.filter(k => k.startsWith('@inventory_'));
      if (inventoryKeys.length > 0) {
        await AsyncStorage.multiRemove(inventoryKeys);
      }
    } catch (e) {
      console.warn('Cache clear error:', e);
    }
  }
};
