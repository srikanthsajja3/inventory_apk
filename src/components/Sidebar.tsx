import React from 'react';
import { View, Text, TouchableOpacity, Image, Platform, ScrollView, Modal, Pressable } from 'react-native';
import { 
  LayoutDashboard, 
  Package, 
  Scan, 
  History, 
  Users, 
  Coins, 
  Diamond, 
  Sun, 
  Moon, 
  LogOut,
  X,
  PanelLeftClose,
  ChevronRight,
  ShieldCheck
} from 'lucide-react-native';
import { Theme, toggleTheme } from '../theme';
import { Badge } from './ui/badge';
import { useRole } from '../hooks/useRole';

export interface SidebarProps {
  isOpen: boolean;
  onClose: () => void;
  activeTab: string;
  onNavigate: (tab: string) => void;
  role: string | null;
  user: any;
  isMobile?: boolean;
  onLogout?: () => void;
  onOpenGoldRate?: () => void;
  onOpenStoneMaster?: () => void;
}

export default function Sidebar({
  isOpen,
  onClose,
  activeTab,
  onNavigate,
  role,
  user,
  isMobile = false,
  onLogout,
  onOpenGoldRate,
  onOpenStoneMaster,
}: SidebarProps) {
  const { permissions } = useRole();
  if (!isOpen) return null;

  const mainNav = [
    { id: 'dashboard', label: 'Dashboard', icon: LayoutDashboard },
    ...(permissions.canViewInventory 
      ? [{ id: 'inventory', label: 'Inventory', icon: Package }] 
      : []),
    ...(permissions.canViewScan && !(Platform.OS === 'web' && !isMobile)
      ? [{ id: 'scan', label: 'Scan & Audit', icon: Scan }] 
      : []),
    ...(role === 'admin' 
      ? [{ id: 'vendor', label: 'Vendors', icon: Users }] 
      : []),
    { id: 'history', label: 'History & Logs', icon: History },
  ];

  const adminNav = [
    { id: 'rates', label: 'Gold Rates', icon: Coins, action: onOpenGoldRate },
    ...(role === 'admin' 
      ? [{ id: 'stones', label: 'Stone Master', icon: Diamond, action: onOpenStoneMaster }] 
      : []),
  ];

  const handleItemClick = (id: string) => {
    onNavigate(id);
    if (isMobile) {
      onClose();
    }
  };

  const handleActionClick = (action?: () => void) => {
    if (action) {
      action();
      if (isMobile) {
        onClose();
      }
    }
  };

  const content = (
    <View style={{
      width: isMobile ? 280 : 250,
      backgroundColor: Theme.colors.surface,
      borderRightWidth: 1,
      borderRightColor: Theme.colors.border,
      flexDirection: 'column',
      height: '100%',
      justifyContent: 'space-between',
    }}>
      {/* 1. Header with Close Button */}
      <View style={{
        paddingHorizontal: 16,
        paddingVertical: 14,
        borderBottomWidth: 1,
        borderBottomColor: Theme.colors.border,
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
      }}>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
          <Image 
            source={require('../../assets/logo.png')} 
            style={{ width: 32, height: 32, borderRadius: 8 }} 
            resizeMode="contain" 
          />
          <View>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
              <Text style={{ 
                fontSize: 14, 
                fontWeight: '900', 
                color: Theme.colors.text.primary,
                letterSpacing: -0.3,
              }}>
                MOKSHA
              </Text>
              <Badge variant="outline" className="border-border bg-muted/40 px-1.5 py-0">
                <Text className="text-foreground text-[9px] font-bold">ERP</Text>
              </Badge>
            </View>
            <Text style={{ fontSize: 10, color: Theme.colors.text.muted, fontWeight: '500' }}>
              Jewelry Manager
            </Text>
          </View>
        </View>

        {/* Sidebar Close Button */}
        <TouchableOpacity 
          onPress={onClose}
          accessibilityLabel="Close Sidebar"
          style={{
            padding: 6,
            borderRadius: 8,
            backgroundColor: Theme.colors.background,
            borderWidth: 1,
            borderColor: Theme.colors.border,
          }}
        >
          <X size={16} color={Theme.colors.text.secondary} />
        </TouchableOpacity>
      </View>

      {/* 2. Scrollable Navigation List */}
      <ScrollView style={{ flex: 1, paddingVertical: 12 }}>
        {/* Main Section */}
        <View style={{ paddingHorizontal: 12, marginBottom: 18 }}>
          <Text style={{
            fontSize: 10,
            fontWeight: '800',
            color: Theme.colors.text.muted,
            letterSpacing: 1,
            textTransform: 'uppercase',
            paddingHorizontal: 10,
            marginBottom: 6,
          }}>
            Main Menu
          </Text>

          {mainNav.map((item) => {
            const isActive = activeTab === item.id;
            const Icon = item.icon;
            return (
              <TouchableOpacity
                key={item.id}
                onPress={() => handleItemClick(item.id)}
                activeOpacity={0.7}
                style={{
                  flexDirection: 'row',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  paddingHorizontal: 12,
                  paddingVertical: 9,
                  borderRadius: 8,
                  marginBottom: 2,
                  backgroundColor: isActive ? Theme.colors.muted : 'transparent',
                }}
              >
                <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
                  <Icon 
                    size={16} 
                    color={isActive ? Theme.colors.text.primary : Theme.colors.text.secondary} 
                  />
                  <Text style={{
                    fontSize: 13,
                    fontWeight: isActive ? '700' : '500',
                    color: isActive ? Theme.colors.text.primary : Theme.colors.text.secondary,
                  }}>
                    {item.label}
                  </Text>
                </View>
                {isActive && (
                  <View style={{
                    width: 5,
                    height: 5,
                    borderRadius: 3,
                    backgroundColor: Theme.colors.text.primary,
                  }} />
                )}
              </TouchableOpacity>
            );
          })}
        </View>

        {/* Tools & Management Section */}
        <View style={{ paddingHorizontal: 12, marginBottom: 18 }}>
          <Text style={{
            fontSize: 10,
            fontWeight: '800',
            color: Theme.colors.text.muted,
            letterSpacing: 1,
            textTransform: 'uppercase',
            paddingHorizontal: 10,
            marginBottom: 6,
          }}>
            Management
          </Text>

          {adminNav.map((item) => {
            const Icon = item.icon;
            return (
              <TouchableOpacity
                key={item.id}
                onPress={() => handleActionClick(item.action)}
                activeOpacity={0.7}
                style={{
                  flexDirection: 'row',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  paddingHorizontal: 12,
                  paddingVertical: 9,
                  borderRadius: 8,
                  marginBottom: 2,
                  backgroundColor: 'transparent',
                }}
              >
                <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
                  <Icon size={16} color={Theme.colors.text.secondary} />
                  <Text style={{
                    fontSize: 13,
                    fontWeight: '500',
                    color: Theme.colors.text.secondary,
                  }}>
                    {item.label}
                  </Text>
                </View>
                <ChevronRight size={13} color={Theme.colors.text.muted} />
              </TouchableOpacity>
            );
          })}
        </View>
      </ScrollView>

      {/* 3. Footer / User & Theme */}
      <View style={{
        padding: 12,
        borderTopWidth: 1,
        borderTopColor: Theme.colors.border,
        backgroundColor: Theme.colors.surface,
        gap: 8,
      }}>
        {/* User Card */}
        <View style={{
          flexDirection: 'row',
          alignItems: 'center',
          backgroundColor: Theme.colors.background,
          padding: 8,
          borderRadius: 10,
          borderWidth: 1,
          borderColor: Theme.colors.border,
          gap: 8,
        }}>
          <View style={{
            width: 30,
            height: 30,
            borderRadius: 15,
            backgroundColor: Theme.colors.muted,
            alignItems: 'center',
            justifyContent: 'center',
          }}>
            <Text style={{
              fontSize: 12,
              fontWeight: '800',
              color: Theme.colors.text.primary,
            }}>
              {(user?.id || 'U')[0].toUpperCase()}
            </Text>
          </View>
          <View style={{ flex: 1 }}>
            <Text style={{
              fontSize: 12,
              fontWeight: '700',
              color: Theme.colors.text.primary,
            }} numberOfLines={1}>
              {user?.id || 'User'}
            </Text>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 4, marginTop: 1 }}>
              <ShieldCheck size={10} color={Theme.colors.text.secondary} />
              <Text style={{
                fontSize: 9,
                fontWeight: '700',
                color: Theme.colors.text.secondary,
                textTransform: 'uppercase',
              }}>
                {role || 'STAFF'}
              </Text>
            </View>
          </View>
        </View>

        {/* Controls Row */}
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
          <TouchableOpacity
            onPress={toggleTheme}
            activeOpacity={0.7}
            style={{
              flex: 1,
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

          {onLogout && (
            <TouchableOpacity
              onPress={onLogout}
              activeOpacity={0.7}
              style={{
                paddingVertical: 7,
                paddingHorizontal: 10,
                borderRadius: 8,
                backgroundColor: Theme.colors.background,
                borderWidth: 1,
                borderColor: Theme.colors.border,
                alignItems: 'center',
                justifyContent: 'center',
              }}
            >
              <LogOut size={13} color="#dc2626" />
            </TouchableOpacity>
          )}
        </View>
      </View>
    </View>
  );

  // If Mobile: Render inside a slide-over modal backdrop
  if (isMobile) {
    return (
      <Modal
        visible={isOpen}
        animationType="fade"
        transparent={true}
        onRequestClose={onClose}
      >
        <View style={{
          flex: 1,
          flexDirection: 'row',
          backgroundColor: 'rgba(0, 0, 0, 0.65)',
        }}>
          {content}
          <Pressable style={{ flex: 1 }} onPress={onClose} />
        </View>
      </Modal>
    );
  }

  // If Desktop: Normal docked layout
  return content;
}
