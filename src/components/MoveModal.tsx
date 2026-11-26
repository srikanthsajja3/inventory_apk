import React, { useState, useEffect, useMemo } from 'react';
import { StyleSheet, View, Text, Modal, TouchableOpacity, FlatList, ActivityIndicator, Alert, Platform, TextInput } from 'react-native';
import { X, Folder, ChevronRight, ArrowLeft, Check, Move, Search } from 'lucide-react-native';
import { supabase } from '../../supabase';
import { Theme } from '../theme';
import { CacheService } from '../services/cacheService';

interface MoveModalProps {
  isVisible: boolean;
  onClose: () => void;
  onMove: () => void;
  itemsToMove: { id: string; name: string, type: 'item' | 'folder' }[];
}

export default function MoveModal({ isVisible, onClose, onMove, itemsToMove }: MoveModalProps) {
  const [currentFolder, setCurrentFolder] = useState<any>(null);
  const [folders, setFolders] = useState<any[]>([]);
  const [allCategories, setAllCategories] = useState<any[]>([]);
  const [searchQuery, setSearchQuery] = useState('');
  const [loading, setLoading] = useState(false);
  const [moving, setMoving] = useState(false);
  const [history, setHistory] = useState<any[]>([]);

  useEffect(() => {
    if (isVisible) {
      setSearchQuery('');
      setHistory([]);
      setCurrentFolder(null);
      fetchFolders(null);
      fetchAllCategories();
    }
  }, [isVisible]);

  const fetchAllCategories = async () => {
    try {
      const { data, error } = await supabase
        .from('categories')
        .select('id, name, parent_id')
        .order('name');
      if (error) throw error;
      setAllCategories(data || []);
    } catch (e) {
      console.warn('Error fetching all categories:', e);
    }
  };

  const fetchFolders = async (parentId: string | null) => {
    try {
      setLoading(true);
      let query = supabase.from('categories').select('id, name, parent_id');
      
      if (parentId) {
        query = query.eq('parent_id', parentId);
      } else {
        query = query.is('parent_id', null);
      }

      // Exclude the folders being moved
      const folderIdsToMove = (itemsToMove || []).filter(i => i.type === 'folder').map(i => i.id);
      if (folderIdsToMove.length > 0) {
        query = query.not('id', 'in', `(${folderIdsToMove.join(',')})`);
      }

      const { data, error } = await query.order('name');
      if (error) throw error;
      setFolders(data || []);
    } catch (error: any) {
      console.error('Fetch folders error:', error);
      if (Platform.OS === 'web') alert(error.message);
      else Alert.alert('Error', error.message);
    } finally {
      setLoading(false);
    }
  };

  const getCategoryPath = (catId: string): string => {
    const path: string[] = [];
    let curr: string | null = catId;
    while (curr) {
      const cat = allCategories.find(c => c.id === curr);
      if (cat) {
        path.unshift(cat.name);
        curr = cat.parent_id;
      } else {
        curr = null;
      }
    }
    return path.join(' > ');
  };

  const filteredSearchResults = useMemo(() => {
    if (!searchQuery.trim()) return [];
    const q = searchQuery.toLowerCase().trim();
    const folderIdsToMove = new Set((itemsToMove || []).filter(i => i.type === 'folder').map(i => i.id));
    
    return allCategories
      .filter(c => !folderIdsToMove.has(c.id) && c.name?.toLowerCase().includes(q))
      .map(c => ({
        ...c,
        fullPath: getCategoryPath(c.id)
      }));
  }, [searchQuery, allCategories, itemsToMove]);

  const navigateTo = (folder: any) => {
    setHistory([...history, currentFolder]);
    setCurrentFolder(folder);
    fetchFolders(folder.id);
  };

  const navigateBack = () => {
    const newHistory = [...history];
    const prev = newHistory.pop();
    setHistory(newHistory);
    setCurrentFolder(prev || null);
    fetchFolders(prev ? prev.id : null);
  };

  const selectFolderDirectly = (folder: any) => {
    setCurrentFolder(folder);
    setSearchQuery('');
  };

  const handleMove = async () => {
    if (!itemsToMove || itemsToMove.length === 0) {
      if (Platform.OS === 'web') alert('No items selected to move.');
      else Alert.alert('Notice', 'No items selected to move.');
      return;
    }

    try {
      setMoving(true);
      const destinationId = currentFolder ? currentFolder.id : null;
      const destinationName = currentFolder ? currentFolder.name : 'Root / Home';

      for (const item of itemsToMove) {
        const table = item.type === 'folder' ? 'categories' : 'items';
        const column = item.type === 'folder' ? 'parent_id' : 'category_id';
        
        const { error } = await (supabase.from(table) as any)
          .update({ [column]: destinationId })
          .eq('id', item.id);
        
        if (error) throw error;
      }

      // Invalidate cache immediately so new folder items render right away
      await CacheService.clearInventoryCache();

      const successMsg = `Successfully moved ${itemsToMove.length} item(s) to "${destinationName}"`;
      if (Platform.OS === 'web') {
        alert(successMsg);
      } else {
        Alert.alert('Success', successMsg);
      }

      onMove();
      onClose();
    } catch (error: any) {
      console.error('Move error:', error);
      if (Platform.OS === 'web') alert('Move Failed: ' + (error.message || error));
      else Alert.alert('Move Failed', error.message || String(error));
    } finally {
      setMoving(false);
    }
  };

  return (
    <Modal visible={isVisible} animationType="slide" transparent={true}>
      <View style={styles.overlay}>
        <View style={styles.content}>
          {/* Header */}
          <View style={styles.header}>
            <View>
              <Text style={styles.title}>Move to Folder</Text>
              <Text style={styles.subtitle}>
                {itemsToMove.length === 1 ? `Moving "${itemsToMove[0]?.name || 'Item'}"` : `Moving ${itemsToMove.length} items`}
              </Text>
            </View>
            <TouchableOpacity onPress={onClose} style={styles.closeBtn}>
              <X size={24} color={Theme.colors.text.secondary} />
            </TouchableOpacity>
          </View>

          {/* Quick Search */}
          <View style={styles.searchContainer}>
            <Search size={16} color={Theme.colors.text.muted} />
            <TextInput
              style={styles.searchInput}
              placeholder="Search destination folder..."
              placeholderTextColor={Theme.colors.text.muted}
              value={searchQuery}
              onChangeText={setSearchQuery}
            />
            {searchQuery ? (
              <TouchableOpacity onPress={() => setSearchQuery('')}>
                <X size={16} color={Theme.colors.text.muted} />
              </TouchableOpacity>
            ) : null}
          </View>

          {/* Breadcrumb Navigation when not searching */}
          {!searchQuery && (
            <View style={styles.breadcrumb}>
              <TouchableOpacity onPress={() => { setCurrentFolder(null); setHistory([]); fetchFolders(null); }}>
                <Text style={[styles.breadcrumbText, !currentFolder && styles.activeCrumb]}>Root (Home)</Text>
              </TouchableOpacity>
              {history.map((h, idx) => (
                <React.Fragment key={h?.id || idx}>
                  <ChevronRight size={14} color={Theme.colors.text.muted} />
                  <TouchableOpacity onPress={() => {
                    const newHist = history.slice(0, idx);
                    setHistory(newHist);
                    setCurrentFolder(h);
                    fetchFolders(h ? h.id : null);
                  }}>
                    <Text style={styles.breadcrumbText}>{h?.name}</Text>
                  </TouchableOpacity>
                </React.Fragment>
              ))}
              {currentFolder && (
                <>
                  <ChevronRight size={14} color={Theme.colors.text.muted} />
                  <Text style={[styles.breadcrumbText, styles.activeCrumb]}>{currentFolder.name}</Text>
                </>
              )}
            </View>
          )}

          {/* List Area */}
          <View style={styles.listContainer}>
            {searchQuery ? (
              // Search Results List
              <FlatList
                data={filteredSearchResults}
                keyExtractor={item => item.id}
                renderItem={({ item }) => {
                  const isSelected = currentFolder?.id === item.id;
                  return (
                    <TouchableOpacity 
                      style={[styles.folderItem, isSelected && styles.selectedFolderItem]} 
                      onPress={() => selectFolderDirectly(item)}
                    >
                      <Folder size={20} color={isSelected ? Theme.colors.primary : Theme.colors.text.secondary} />
                      <View style={{ flex: 1 }}>
                        <Text style={[styles.folderName, isSelected && { color: Theme.colors.primary, fontWeight: '800' }]}>
                          {item.name}
                        </Text>
                        <Text style={styles.folderPathText}>{item.fullPath}</Text>
                      </View>
                      {isSelected ? (
                        <Check size={18} color={Theme.colors.primary} />
                      ) : (
                        <ChevronRight size={16} color={Theme.colors.text.muted} />
                      )}
                    </TouchableOpacity>
                  );
                }}
                ListEmptyComponent={
                  <Text style={styles.emptyText}>No matching folders found</Text>
                }
              />
            ) : (
              // Tree Navigation List
              <>
                {currentFolder && (
                  <TouchableOpacity style={styles.backItem} onPress={navigateBack}>
                    <ArrowLeft size={18} color={Theme.colors.primary} />
                    <Text style={styles.backText}>Go Up to Previous Folder</Text>
                  </TouchableOpacity>
                )}

                {loading ? (
                  <ActivityIndicator style={styles.loader} color={Theme.colors.primary} />
                ) : (
                  <FlatList
                    data={folders}
                    keyExtractor={item => item.id}
                    renderItem={({ item }) => (
                      <TouchableOpacity style={styles.folderItem} onPress={() => navigateTo(item)}>
                        <Folder size={20} color={Theme.colors.primary} fill={Theme.colors.surface} />
                        <Text style={styles.folderName}>{item.name}</Text>
                        <View style={styles.openPill}>
                          <Text style={styles.openPillText}>Open</Text>
                          <ChevronRight size={14} color={Theme.colors.text.muted} />
                        </View>
                      </TouchableOpacity>
                    )}
                    ListEmptyComponent={
                      <View style={{ paddingVertical: 30, alignItems: 'center' }}>
                        <Folder size={36} color={Theme.colors.border} />
                        <Text style={styles.emptyText}>No sub-folders here</Text>
                        <Text style={{ fontSize: 12, color: Theme.colors.text.muted, marginTop: 4 }}>
                          You can move items directly into "{currentFolder ? currentFolder.name : 'Root'}" below.
                        </Text>
                      </View>
                    }
                  />
                )}
              </>
            )}
          </View>

          {/* Footer Action */}
          <View style={styles.footer}>
            <View style={styles.destinationBar}>
              <Text style={styles.destinationLabel}>DESTINATION FOLDER:</Text>
              <Text style={styles.destinationName}>
                {currentFolder ? (allCategories.length > 0 ? getCategoryPath(currentFolder.id) : currentFolder.name) : 'Root / Home (Top Level)'}
              </Text>
            </View>

            <TouchableOpacity 
              style={[styles.moveBtn, moving && { opacity: 0.7 }]} 
              onPress={handleMove}
              disabled={moving}
            >
              {moving ? <ActivityIndicator color={Theme.colors.text.black} /> : <Check size={20} color={Theme.colors.text.black} />}
              <Text style={styles.moveBtnText}>
                Confirm Move ({itemsToMove.length} {itemsToMove.length === 1 ? 'item' : 'items'})
              </Text>
            </TouchableOpacity>
          </View>
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.7)',
    justifyContent: Platform.OS === 'web' ? 'center' : 'flex-end',
    alignItems: 'center',
  },
  content: {
    backgroundColor: Theme.colors.background,
    borderTopLeftRadius: 28,
    borderTopRightRadius: 28,
    height: '85%',
    width: '100%',
    padding: 20,
    ...Platform.select({
      web: {
        maxWidth: 520,
        height: '80%',
        borderRadius: 24,
        borderWidth: 1,
        borderColor: Theme.colors.border,
      }
    })
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 14,
  },
  title: {
    fontSize: 20,
    fontWeight: '800',
    color: Theme.colors.text.primary,
  },
  subtitle: {
    fontSize: 12,
    color: Theme.colors.text.muted,
    fontWeight: '600',
    marginTop: 2,
  },
  closeBtn: {
    padding: 6,
    borderRadius: 8,
    backgroundColor: Theme.colors.surface,
  },
  searchContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: Theme.colors.surface,
    borderRadius: 12,
    paddingHorizontal: 12,
    paddingVertical: 8,
    gap: 8,
    marginBottom: 12,
    borderWidth: 1,
    borderColor: Theme.colors.border,
  },
  searchInput: {
    flex: 1,
    color: Theme.colors.text.primary,
    fontSize: 14,
    padding: 0,
  },
  breadcrumb: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: Theme.colors.surface,
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 10,
    marginBottom: 12,
    gap: 6,
    flexWrap: 'wrap',
  },
  breadcrumbText: {
    fontSize: 12,
    color: Theme.colors.text.secondary,
    fontWeight: '600',
  },
  activeCrumb: {
    color: Theme.colors.primary,
    fontWeight: '800',
  },
  listContainer: {
    flex: 1,
  },
  backItem: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 10,
    gap: 8,
    borderBottomWidth: 1,
    borderBottomColor: Theme.colors.border,
    marginBottom: 4,
  },
  backText: {
    fontSize: 13,
    fontWeight: '700',
    color: Theme.colors.primary,
  },
  folderItem: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 12,
    paddingHorizontal: 8,
    gap: 12,
    borderBottomWidth: 1,
    borderBottomColor: Theme.colors.border,
    borderRadius: 8,
  },
  selectedFolderItem: {
    backgroundColor: Theme.colors.surface,
    borderColor: Theme.colors.primary,
    borderWidth: 1,
  },
  folderName: {
    flex: 1,
    fontSize: 14,
    fontWeight: '700',
    color: Theme.colors.text.primary,
  },
  folderPathText: {
    fontSize: 11,
    color: Theme.colors.text.muted,
    marginTop: 2,
  },
  openPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 2,
    backgroundColor: Theme.colors.surface,
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 6,
    borderWidth: 1,
    borderColor: Theme.colors.border,
  },
  openPillText: {
    fontSize: 10,
    fontWeight: '700',
    color: Theme.colors.text.muted,
  },
  emptyText: {
    textAlign: 'center',
    color: Theme.colors.text.muted,
    marginTop: 10,
    fontSize: 14,
    fontWeight: '600',
  },
  loader: {
    marginTop: 40,
  },
  footer: {
    paddingTop: 12,
    borderTopWidth: 1,
    borderTopColor: Theme.colors.border,
  },
  destinationBar: {
    backgroundColor: Theme.colors.surface,
    padding: 10,
    borderRadius: 10,
    marginBottom: 10,
    borderWidth: 1,
    borderColor: Theme.colors.primary + '40',
  },
  destinationLabel: {
    fontSize: 9,
    fontWeight: '800',
    color: Theme.colors.text.muted,
    letterSpacing: 0.5,
  },
  destinationName: {
    fontSize: 13,
    fontWeight: '800',
    color: Theme.colors.primary,
    marginTop: 2,
  },
  moveBtn: {
    backgroundColor: Theme.colors.primary,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 14,
    borderRadius: 14,
    gap: 8,
  },
  moveBtnText: {
    color: Theme.colors.text.black,
    fontSize: 15,
    fontWeight: '800',
  },
});
