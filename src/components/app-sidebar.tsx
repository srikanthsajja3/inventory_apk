import React, { useState, useEffect } from 'react';
import { View, Text, Image, TouchableOpacity } from 'react-native';
import { 
  LayoutDashboard, 
  Package, 
  Scan, 
  History, 
  Users, 
  Coins, 
  Diamond, 
  ShoppingBag,
  Wallet,
  Sun, 
  Moon, 
  ShieldCheck,
  ChevronRight,
  ChevronDown,
  Plus,
  Folder,
  QrCode,
  X
} from 'lucide-react-native';
import {
  Sidebar,
  SidebarContent,
  SidebarFooter,
  SidebarGroup,
  SidebarGroupLabel,
  SidebarGroupAction,
  SidebarGroupContent,
  SidebarHeader,
  SidebarMenu,
  SidebarMenuItem,
  SidebarMenuButton,
  SidebarMenuAction,
  SidebarMenuBadge,
  SidebarMenuSub,
  SidebarMenuSubItem,
  SidebarMenuSubButton,
  SidebarRail,
  SidebarTrigger,
  useSidebar,
} from './ui/sidebar';
import { Badge } from './ui/badge';
import { Theme, toggleTheme } from '../theme';
import { useRootCategories } from '../services/categoryStore';

export interface AppSidebarProps {
  activeTab: string;
  onNavigate: (tab: string) => void;
  selectedFolder?: any;
  onSelectFolder?: (folder: any) => void;
  role: string | null;
  user: any;
  onOpenGoldRate?: () => void;
  onOpenStoneMaster?: () => void;
}

export function AppSidebar({
  activeTab,
  onNavigate,
  selectedFolder,
  onSelectFolder,
  role,
  user,
  onOpenGoldRate,
  onOpenStoneMaster,
}: AppSidebarProps) {
  const { isMobile, setOpenMobile } = useSidebar();
  const [inventorySubOpen, setInventorySubOpen] = useState(true);
  const folders = useRootCategories();

  const handleSelectTab = (tab: string) => {
    onNavigate(tab);
    if (isMobile) {
      setOpenMobile(false);
    }
  };

  const handleSelectFolder = (folder: any) => {
    onSelectFolder?.(folder);
    if (isMobile) {
      setOpenMobile(false);
    }
  };

  const handleAction = (action?: () => void) => {
    if (action) {
      action();
      if (isMobile) {
        setOpenMobile(false);
      }
    }
  };

  return (
    <Sidebar>
      {/* 1. SidebarHeader */}
      <SidebarHeader>
        <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', width: '100%' }}>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10, flex: 1 }}>
            <Image
              source={require('../../assets/logo.png')}
              style={{ width: 32, height: 32, borderRadius: 8 }}
              resizeMode="contain"
            />
            <View style={{ flex: 1 }}>
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
                <Text style={{ fontSize: 14, fontWeight: '900', color: Theme.colors.text.primary, letterSpacing: -0.3 }}>
                  MOKSHA JEWELS
                </Text>
                <Badge variant="outline" className="border-border bg-muted/40 px-1 py-0">
                  <Text className="text-foreground text-[9px] font-bold">ERP</Text>
                </Badge>
              </View>
              <Text style={{ fontSize: 10, color: Theme.colors.text.muted, fontWeight: '500' }}>
                Jewelry Management
              </Text>
            </View>
          </View>
          {/* Mobile drawer close button; desktop toggle lives in the top bar */}
          {isMobile && (
            <TouchableOpacity
              onPress={() => setOpenMobile(false)}
              accessibilityLabel="Close Sidebar"
              style={{
                padding: 6,
                borderRadius: 8,
                backgroundColor: Theme.colors.muted,
                borderWidth: 1,
                borderColor: Theme.colors.border,
              }}
            >
              <X size={16} color={Theme.colors.text.secondary} />
            </TouchableOpacity>
          )}
        </View>
      </SidebarHeader>

      {/* 2. SidebarContent */}
      <SidebarContent>
        {/* Main Menu Group */}
        <SidebarGroup>
          <SidebarGroupLabel>Main Menu</SidebarGroupLabel>
          <SidebarGroupAction onPress={() => handleSelectTab('scan')}>
            <QrCode size={14} color={Theme.colors.text.secondary} />
          </SidebarGroupAction>

          <SidebarGroupContent>
            <SidebarMenu>
              {/* Dashboard */}
              <SidebarMenuItem>
                <SidebarMenuButton
                  isActive={activeTab === 'dashboard'}
                  onPress={() => handleSelectTab('dashboard')}
                >
                  <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
                    <LayoutDashboard size={16} color={activeTab === 'dashboard' ? Theme.colors.text.primary : Theme.colors.text.secondary} />
                    <Text style={{
                      fontSize: 13,
                      fontWeight: activeTab === 'dashboard' ? '700' : '500',
                      color: activeTab === 'dashboard' ? Theme.colors.text.primary : Theme.colors.text.secondary,
                    }}>
                      Dashboard
                    </Text>
                  </View>
                  <SidebarMenuBadge>
                    <Text style={{ fontSize: 9, fontWeight: '700', color: Theme.colors.text.secondary }}>KPI</Text>
                  </SidebarMenuBadge>
                </SidebarMenuButton>
              </SidebarMenuItem>

              {/* Inventory (with Dynamic Folders in SidebarMenuSub) */}
              {(role === 'admin' || role === 'inventory' || role === 'staff') && (
                <SidebarMenuItem>
                  <SidebarMenuButton
                    isActive={activeTab === 'inventory' && !selectedFolder}
                    onPress={() => handleSelectFolder(null)}
                  >
                    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
                      <Package size={16} color={activeTab === 'inventory' ? Theme.colors.text.primary : Theme.colors.text.secondary} />
                      <Text style={{
                        fontSize: 13,
                        fontWeight: activeTab === 'inventory' ? '700' : '500',
                        color: activeTab === 'inventory' ? Theme.colors.text.primary : Theme.colors.text.secondary,
                      }}>
                        Inventory
                      </Text>
                    </View>
                    <TouchableOpacity 
                      onPress={(e) => {
                        e.stopPropagation?.();
                        setInventorySubOpen(!inventorySubOpen);
                      }}
                      style={{ padding: 4 }}
                    >
                      {inventorySubOpen ? (
                        <ChevronDown size={14} color={Theme.colors.text.muted} />
                      ) : (
                        <ChevronRight size={14} color={Theme.colors.text.muted} />
                      )}
                    </TouchableOpacity>
                  </SidebarMenuButton>

                  {/* Nested Folders & Trays SidebarMenuSub */}
                  {inventorySubOpen && (
                    <SidebarMenuSub>
                      {/* All Stock Items (Root) */}
                      <SidebarMenuSubItem>
                        <SidebarMenuSubButton 
                          isActive={activeTab === 'inventory' && !selectedFolder}
                          onPress={() => handleSelectFolder(null)}
                        >
                          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
                            <Package size={13} color={activeTab === 'inventory' && !selectedFolder ? Theme.colors.text.primary : Theme.colors.text.secondary} />
                            <Text style={{ 
                              fontSize: 12, 
                              fontWeight: activeTab === 'inventory' && !selectedFolder ? '700' : '500', 
                              color: activeTab === 'inventory' && !selectedFolder ? Theme.colors.text.primary : Theme.colors.text.secondary 
                            }}>
                              All Stock Items
                            </Text>
                          </View>
                        </SidebarMenuSubButton>
                      </SidebarMenuSubItem>

                      {/* Exhibition Virtual Tray */}
                      <SidebarMenuSubItem>
                        <SidebarMenuSubButton 
                          isActive={activeTab === 'inventory' && selectedFolder?.id === 'virtual-exhibition'}
                          onPress={() => handleSelectFolder({ id: 'virtual-exhibition', name: 'Exhibition', isVirtual: true })}
                        >
                          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
                            <QrCode size={13} color={activeTab === 'inventory' && selectedFolder?.id === 'virtual-exhibition' ? Theme.colors.text.primary : Theme.colors.text.secondary} />
                            <Text style={{ 
                              fontSize: 12, 
                              fontWeight: activeTab === 'inventory' && selectedFolder?.id === 'virtual-exhibition' ? '700' : '500', 
                              color: activeTab === 'inventory' && selectedFolder?.id === 'virtual-exhibition' ? Theme.colors.text.primary : Theme.colors.text.secondary 
                            }}>
                              Exhibition Tray
                            </Text>
                          </View>
                        </SidebarMenuSubButton>
                      </SidebarMenuSubItem>

                      {/* Store Category Folders */}
                      {folders.map((folder) => {
                        const isFolderActive = activeTab === 'inventory' && selectedFolder?.id === folder.id;
                        return (
                          <SidebarMenuSubItem key={folder.id}>
                            <SidebarMenuSubButton 
                              isActive={isFolderActive}
                              onPress={() => handleSelectFolder(folder)}
                            >
                              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8, flex: 1 }}>
                                <Folder 
                                  size={13} 
                                  color={isFolderActive ? Theme.colors.text.primary : Theme.colors.text.secondary} 
                                />
                                <Text 
                                  numberOfLines={1} 
                                  style={{ 
                                    fontSize: 12, 
                                    fontWeight: isFolderActive ? '700' : '500', 
                                    color: isFolderActive ? Theme.colors.text.primary : Theme.colors.text.secondary,
                                    flex: 1 
                                  }}
                                >
                                  {folder.name}
                                </Text>
                              </View>
                              {folder.item_count !== undefined && folder.item_count > 0 && (
                                <SidebarMenuBadge>
                                  <Text style={{ fontSize: 9, fontWeight: '700', color: Theme.colors.text.secondary }}>
                                    {folder.item_count}
                                  </Text>
                                </SidebarMenuBadge>
                              )}
                            </SidebarMenuSubButton>
                          </SidebarMenuSubItem>
                        );
                      })}
                    </SidebarMenuSub>
                  )}
                </SidebarMenuItem>
              )}

              {/* Scan & Audit */}
              <SidebarMenuItem>
                <SidebarMenuButton
                  isActive={activeTab === 'scan'}
                  onPress={() => handleSelectTab('scan')}
                >
                  <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
                    <Scan size={16} color={activeTab === 'scan' ? Theme.colors.text.primary : Theme.colors.text.secondary} />
                    <Text style={{
                      fontSize: 13,
                      fontWeight: activeTab === 'scan' ? '700' : '500',
                      color: activeTab === 'scan' ? Theme.colors.text.primary : Theme.colors.text.secondary,
                    }}>
                      Scan & Audit
                    </Text>
                  </View>
                  <SidebarMenuAction onPress={() => handleSelectTab('scan')}>
                    <ChevronRight size={14} color={Theme.colors.text.muted} />
                  </SidebarMenuAction>
                </SidebarMenuButton>
              </SidebarMenuItem>

              {/* Sales Intelligence (Admin Only) */}
              {role === 'admin' && (
                <SidebarMenuItem>
                  <SidebarMenuButton
                    isActive={activeTab === 'sales'}
                    onPress={() => handleSelectTab('sales')}
                  >
                    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
                      <ShoppingBag size={16} color={activeTab === 'sales' ? Theme.colors.text.primary : Theme.colors.text.secondary} />
                      <Text style={{
                        fontSize: 13,
                        fontWeight: activeTab === 'sales' ? '700' : '500',
                        color: activeTab === 'sales' ? Theme.colors.text.primary : Theme.colors.text.secondary,
                      }}>
                        Sales Intelligence
                      </Text>
                    </View>
                    <SidebarMenuBadge>
                      <Text style={{ fontSize: 9, fontWeight: '700', color: Theme.colors.status.success }}>ERP</Text>
                    </SidebarMenuBadge>
                  </SidebarMenuButton>
                </SidebarMenuItem>
              )}

              {/* Accounts & Ledgers (Admin Only) */}
              {role === 'admin' && (
                <SidebarMenuItem>
                  <SidebarMenuButton
                    isActive={activeTab === 'accounts'}
                    onPress={() => handleSelectTab('accounts')}
                  >
                    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
                      <Wallet size={16} color={activeTab === 'accounts' ? Theme.colors.text.primary : Theme.colors.text.secondary} />
                      <Text style={{
                        fontSize: 13,
                        fontWeight: activeTab === 'accounts' ? '700' : '500',
                        color: activeTab === 'accounts' ? Theme.colors.text.primary : Theme.colors.text.secondary,
                      }}>
                        Accounts & Ledgers
                      </Text>
                    </View>
                    <SidebarMenuBadge>
                      <Text style={{ fontSize: 9, fontWeight: '700', color: Theme.colors.text.secondary }}>BANK</Text>
                    </SidebarMenuBadge>
                  </SidebarMenuButton>
                </SidebarMenuItem>
              )}

              {/* Vendors */}
              {role === 'admin' && (
                <SidebarMenuItem>
                  <SidebarMenuButton
                    isActive={activeTab === 'vendor'}
                    onPress={() => handleSelectTab('vendor')}
                  >
                    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
                      <Users size={16} color={activeTab === 'vendor' ? Theme.colors.text.primary : Theme.colors.text.secondary} />
                      <Text style={{
                        fontSize: 13,
                        fontWeight: activeTab === 'vendor' ? '700' : '500',
                        color: activeTab === 'vendor' ? Theme.colors.text.primary : Theme.colors.text.secondary,
                      }}>
                        Vendors
                      </Text>
                    </View>
                  </SidebarMenuButton>
                </SidebarMenuItem>
              )}

              {/* History & Logs */}
              <SidebarMenuItem>
                <SidebarMenuButton
                  isActive={activeTab === 'history'}
                  onPress={() => handleSelectTab('history')}
                >
                  <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
                    <History size={16} color={activeTab === 'history' ? Theme.colors.text.primary : Theme.colors.text.secondary} />
                    <Text style={{
                      fontSize: 13,
                      fontWeight: activeTab === 'history' ? '700' : '500',
                      color: activeTab === 'history' ? Theme.colors.text.primary : Theme.colors.text.secondary,
                    }}>
                      History & Logs
                    </Text>
                  </View>
                </SidebarMenuButton>
              </SidebarMenuItem>
            </SidebarMenu>
          </SidebarGroupContent>
        </SidebarGroup>

        {/* Management Group */}
        <SidebarGroup>
          <SidebarGroupLabel>Management</SidebarGroupLabel>
          <SidebarGroupContent>
            <SidebarMenu>
              <SidebarMenuItem>
                <SidebarMenuButton onPress={() => handleAction(onOpenGoldRate)}>
                  <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
                    <Coins size={16} color={Theme.colors.text.secondary} />
                    <Text style={{ fontSize: 13, fontWeight: '500', color: Theme.colors.text.secondary }}>
                      Daily Gold Rates
                    </Text>
                  </View>
                  <ChevronRight size={13} color={Theme.colors.text.muted} />
                </SidebarMenuButton>
              </SidebarMenuItem>

              {role === 'admin' && (
                <SidebarMenuItem>
                  <SidebarMenuButton onPress={() => handleAction(onOpenStoneMaster)}>
                    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
                      <Diamond size={16} color={Theme.colors.text.secondary} />
                      <Text style={{ fontSize: 13, fontWeight: '500', color: Theme.colors.text.secondary }}>
                        Stone Master
                      </Text>
                    </View>
                    <ChevronRight size={13} color={Theme.colors.text.muted} />
                  </SidebarMenuButton>
                </SidebarMenuItem>
              )}
            </SidebarMenu>
          </SidebarGroupContent>
        </SidebarGroup>
      </SidebarContent>

      {/* 3. SidebarFooter */}
      <SidebarFooter>
        <View style={{ gap: 8 }}>
          <View style={{
            flexDirection: 'row',
            alignItems: 'center',
            backgroundColor: Theme.colors.background,
            padding: 8,
            borderRadius: 8,
            borderWidth: 1,
            borderColor: Theme.colors.border,
            gap: 8,
          }}>
            <View style={{
              width: 28,
              height: 28,
              borderRadius: 14,
              backgroundColor: Theme.colors.muted,
              alignItems: 'center',
              justifyContent: 'center',
            }}>
              <Text style={{ fontSize: 11, fontWeight: '800', color: Theme.colors.text.primary }}>
                {(user?.id || 'U')[0].toUpperCase()}
              </Text>
            </View>
            <View style={{ flex: 1 }}>
              <Text style={{ fontSize: 11, fontWeight: '700', color: Theme.colors.text.primary }} numberOfLines={1}>
                {user?.id || 'User'}
              </Text>
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 4 }}>
                <ShieldCheck size={10} color={Theme.colors.text.secondary} />
                <Text style={{ fontSize: 9, fontWeight: '700', color: Theme.colors.text.secondary, textTransform: 'uppercase' }}>
                  {role || 'STAFF'}
                </Text>
              </View>
            </View>
          </View>

          <TouchableOpacity
            onPress={toggleTheme}
            activeOpacity={0.7}
            style={{
              flexDirection: 'row',
              alignItems: 'center',
              justifyContent: 'center',
              gap: 6,
              paddingVertical: 7,
              borderRadius: 8,
              backgroundColor: Theme.colors.background,
              borderWidth: 1,
              borderColor: Theme.colors.border,
            }}
          >
            {Theme.mode === 'light' ? (
              <>
                <Moon size={13} color={Theme.colors.text.primary} />
                <Text style={{ fontSize: 11, fontWeight: '600', color: Theme.colors.text.primary }}>Dark Mode</Text>
              </>
            ) : (
              <>
                <Sun size={13} color={Theme.colors.text.primary} />
                <Text style={{ fontSize: 11, fontWeight: '600', color: Theme.colors.text.primary }}>Light Mode</Text>
              </>
            )}
          </TouchableOpacity>
        </View>
      </SidebarFooter>

      {/* 4. SidebarRail */}
      <SidebarRail />
    </Sidebar>
  );
}
