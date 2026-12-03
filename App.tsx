import './global.css';
import React, { useState, useEffect, useCallback } from 'react';
import { StyleSheet, View, Text, TouchableOpacity, StatusBar, ActivityIndicator, BackHandler, Platform, TextInput, Alert, Image, Modal, useWindowDimensions } from 'react-native';
import { SafeAreaView, SafeAreaProvider } from 'react-native-safe-area-context';
import { PortalHost } from '@rn-primitives/portal';
import { 
  Button as ShadcnButton, 
  Card, 
  CardHeader, 
  CardTitle, 
  CardDescription, 
  CardContent, 
  Badge,
  Separator,
  Breadcrumb,
  BreadcrumbList,
  BreadcrumbItem,
  BreadcrumbLink,
  BreadcrumbPage,
  BreadcrumbSeparator,
  Kbd,
  KbdGroup,
} from './src/components/ui';
import { LayoutDashboard, Package, Folder, Scan, History, Users, Settings, Lock, Eye, EyeOff, User as UserIcon, RefreshCw, ShoppingBag, Wallet, Receipt, PenTool, Sun, Moon, Coins, Menu, PanelLeftOpen, PanelLeftClose } from 'lucide-react-native';
import { useRole } from './src/hooks/useRole';
import Ferrofluid from './src/components/Ferrofluid';
import { Theme, toggleTheme, initTheme } from './src/theme';
import { cn } from './src/lib/utils';

// Screens
import DashboardScreen from './src/screens/DashboardScreen';
import InventoryScreen from './src/screens/InventoryScreen';
import ScanScreen from './src/screens/ScanScreen';
import HistoryScreen from './src/screens/HistoryScreen';
import VendorScreen from './src/screens/VendorScreen';
import GoldRateScreen from './src/screens/GoldRateScreen';
import StoneMasterScreen from './src/screens/StoneMasterScreen';
import EstimationScreen from './src/screens/EstimationScreen';
import SalesScreen from './src/screens/SalesScreen';
import AccountsScreen from './src/screens/AccountsScreen';
import DigitalSignScreen from './src/screens/DigitalSignScreen';
import ErrorBoundary from './src/components/ErrorBoundary';
import { SidebarProvider, SidebarTrigger, SidebarInset } from './src/components/ui/sidebar';
import { AppSidebar } from './src/components/app-sidebar';

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: Theme.colors.background,
    ...Platform.select({
      web: {
        height: '100vh' as any,
        width: '100vw' as any,
        overflow: 'hidden',
      }
    })
  },
  mainWrapper: {
    flex: 1,
    backgroundColor: Theme.colors.background,
    ...Platform.select({
      web: {
        width: '100%',
        alignSelf: 'stretch',
      }
    })
  },
  header: {
    paddingHorizontal: Theme.spacing.md,
    paddingVertical: Theme.spacing.sm,
    borderBottomWidth: 1,
    borderBottomColor: Theme.colors.border,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    backgroundColor: Theme.colors.background,
  },
  logo: {
    fontSize: Theme.typography.size.lg,
    fontWeight: '900',
    color: Theme.colors.primary,
    letterSpacing: -0.5,
  },
  roleBadgeContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: 2,
    gap: 8,
  },
  roleBadge: {
    fontSize: Theme.typography.size.xs,
    fontWeight: '800',
    color: Theme.colors.primary,
    letterSpacing: 0.5,
    opacity: 0.8,
  },
  userEmail: {
    fontSize: Theme.typography.size.xs,
    color: Theme.colors.text.secondary,
    fontWeight: '500',
  },
  themeToggleBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: Theme.radius.sm,
    backgroundColor: Theme.colors.surface,
    borderWidth: 1,
    borderColor: Theme.colors.border,
  },
  themeToggleText: {
    fontSize: Theme.typography.size.xs,
    fontWeight: '700',
    color: Theme.colors.text.primary,
  },
  content: {
    flex: 1,
  },
  tabBar: {
    flexDirection: 'row',
    borderTopWidth: 1,
    borderTopColor: Theme.colors.border,
    paddingTop: Theme.spacing.sm,
    paddingBottom: Platform.OS === 'ios' ? 25 : Theme.spacing.sm,
    backgroundColor: Theme.colors.background,
  },
  navItem: {
    flex: 1,
    alignItems: 'center',
    gap: 4,
  },
  navLabel: {
    fontSize: Theme.typography.size.xs,
    fontWeight: '500',
  },
  centerContent: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: Theme.colors.background,
  },
  // Login Styles
  loginContainer: {
    flex: 1,
    backgroundColor: Theme.colors.background,
    justifyContent: 'center',
    padding: Theme.spacing.lg,
  },
  loginContent: {
    width: '100%',
    maxWidth: 400,
    alignSelf: 'center',
  },
  loginLogo: {
    width: 80,
    height: 80,
    borderRadius: Theme.radius.md,
    backgroundColor: Theme.colors.surface,
    alignItems: 'center',
    justifyContent: 'center',
    alignSelf: 'center',
    marginBottom: Theme.spacing.md,
  },
  loginTitle: {
    fontSize: Theme.typography.size.xl,
    fontWeight: '900',
    color: Theme.colors.primary,
    textAlign: 'center',
    marginBottom: 8,
  },
  loginSubtitle: {
    fontSize: Theme.typography.size.md,
    color: Theme.colors.text.secondary,
    textAlign: 'center',
    marginBottom: Theme.spacing.xl,
    fontWeight: '500',
  },
  inputContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: Theme.colors.surface,
    borderWidth: 1,
    borderColor: Theme.colors.border,
    borderRadius: Theme.radius.md,
    marginBottom: Theme.spacing.md,
    paddingHorizontal: Theme.spacing.md,
  },
  inputIcon: {
    marginRight: Theme.spacing.sm,
  },
  input: {
    flex: 1,
    paddingVertical: Theme.spacing.md,
    fontSize: Theme.typography.size.md,
    color: Theme.colors.text.primary,
    fontWeight: '600',
  },
  eyeIcon: {
    padding: 10,
  },
  loginBtn: {
    borderRadius: Theme.radius.md,
    paddingVertical: Theme.spacing.md,
    alignItems: 'center',
    marginTop: 10,
    ...Platform.select({
      ios: {
        shadowColor: Theme.colors.primary,
        shadowOffset: { width: 0, height: 4 },
        shadowOpacity: 0.2,
        shadowRadius: 8,
      },
      android: {
        elevation: 4,
      },
      web: {
        boxShadow: `0 4px 8px ${Theme.colors.primary}33`,
      }
    })
  },
  loginBtnText: {
    color: Theme.colors.text.black,
    fontSize: Theme.typography.size.md,
    fontWeight: '700',
  },
});

const NavItem = React.memo(({ name, icon: Icon, label, isActive, onPress }: any) => (
  <TouchableOpacity 
    style={styles.navItem} 
    onPress={() => onPress(name)}
  >
    <Icon size={24} color={isActive ? Theme.colors.primary : Theme.colors.text.secondary} />
    <Text style={[styles.navLabel, { color: isActive ? Theme.colors.primary : Theme.colors.text.secondary }]}>
      {label}
    </Text>
  </TouchableOpacity>
));

const getInitialTab = () => {
  if (Platform.OS === 'web' && typeof window !== 'undefined') {
    const params = new URLSearchParams(window.location.search);
    const tab = params.get('tab');
    const folderId = params.get('folderId');
    const itemId = params.get('itemId');
    if (tab) return tab;
    if (folderId || itemId) return 'inventory';
  }
  return 'dashboard';
};

export default function App() {
  const { width: windowWidth } = useWindowDimensions();
  const isDesktop = windowWidth >= 768;
  const [sidebarOpen, setSidebarOpen] = useState(isDesktop);
  const [activeTab, setActiveTab] = useState(getInitialTab);
  const [selectedFolder, setSelectedFolder] = useState<any>(null);
  const [inventoryStats, setInventoryStats] = useState<{ folders: number; items: number; totalValue: number } | null>(null);
  const [estimationItem, setEstimationItem] = useState<any>(null);
  const [showGoldRate, setShowGoldRate] = useState(false);
  const [showStoneMaster, setShowStoneMaster] = useState(false);
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [isLoggingIn, setIsLoggingIn] = useState(false);
  const passwordInputRef = React.useRef<TextInput>(null);
  const { role, user, loading, login, logout, permissions } = useRole();

  useEffect(() => {
    initTheme();
  }, []);

  useEffect(() => {
    setSidebarOpen(isDesktop);
  }, [isDesktop]);

  useEffect(() => {
    // Redirect users if activeTab is disabled by role permissions or desktop web
    const scanDisabled = !permissions.canViewScan || (Platform.OS === 'web' && isDesktop);
    if (role && activeTab === 'inventory' && !permissions.canViewInventory) {
      setActiveTab('dashboard');
    } else if (role && activeTab === 'scan' && scanDisabled) {
      setActiveTab('dashboard');
    } else if (role && activeTab === 'estimation' && !permissions.canViewEstimation) {
      setActiveTab('dashboard');
    }
  }, [role, activeTab, permissions, isDesktop]);

  useEffect(() => {
    // Web specific history handling and URL sync
    if (Platform.OS === 'web') {
      const syncTabFromUrl = () => {
        const params = new URLSearchParams(window.location.search);
        const tab = params.get('tab');
        const folderId = params.get('folderId');
        const itemId = params.get('itemId');
        const targetTab = tab || ((folderId || itemId) ? 'inventory' : null);
        
        if (targetTab && targetTab !== activeTab) {
          if (targetTab === 'inventory' && role === 'cashier') {
            setActiveTab('dashboard');
          } else {
            setActiveTab(targetTab);
          }
        }
      };

      const handlePopState = (event: PopStateEvent) => {
        if (event.state) {
          if (event.state.tab && event.state.tab !== activeTab) {
            setActiveTab(event.state.tab);
          } else if ((event.state.type === 'folder' || event.state.type === 'item') && role !== 'cashier') {
            setActiveTab('inventory');
          }
        } else {
          syncTabFromUrl();
        }
      };

      // Sync on mount or when role updates
      syncTabFromUrl();

      window.addEventListener('popstate', handlePopState);
      return () => window.removeEventListener('popstate', handlePopState);
    }
  }, [activeTab, role]);

  const changeTab = useCallback((tab: string) => {
    if (tab === activeTab) return;
    
    setActiveTab(tab);
    setEstimationItem(null);
    setShowGoldRate(false);
    setShowStoneMaster(false);
    
    if (Platform.OS === 'web') {
      const url = new URL(window.location.href);
      const currentTab = url.searchParams.get('tab');
      if (currentTab !== tab) {
        url.searchParams.set('tab', tab);
        url.searchParams.delete('folderId'); // Clear folderId when changing tabs
        url.searchParams.delete('itemId'); // Clear itemId when changing tabs
        window.history.pushState({ tab }, '', url.search);
      }
    }
  }, [activeTab]);

  // Global web keyboard shortcuts for quick tab switching (Alt+1..5)
  useEffect(() => {
    if (Platform.OS !== 'web' || !user || typeof window === 'undefined') return;
    const handleGlobalKeyDown = (e: KeyboardEvent) => {
      if (!e.altKey || e.ctrlKey || e.metaKey) return;
      const isInput = document.activeElement?.tagName === 'INPUT' || document.activeElement?.tagName === 'TEXTAREA';
      if (isInput) return;

      if (e.key === '1') {
        e.preventDefault();
        changeTab('dashboard');
      } else if (e.key === '2' && permissions.canViewInventory) {
        e.preventDefault();
        changeTab('inventory');
      } else if (e.key === '3' && permissions.canViewScan && !(Platform.OS === 'web' && isDesktop)) {
        e.preventDefault();
        changeTab('scan');
      } else if (e.key === '4' && role === 'admin') {
        e.preventDefault();
        changeTab('sales');
      } else if (e.key === '5') {
        e.preventDefault();
        changeTab('history');
      }
    };
    window.addEventListener('keydown', handleGlobalKeyDown);
    return () => window.removeEventListener('keydown', handleGlobalKeyDown);
  }, [user, role, permissions, changeTab]);

  const handleLogin = async () => {
    if (!username || !password) {
      Alert.alert('Error', 'Please enter Username and Password');
      return;
    }

    setIsLoggingIn(true);
    try {
      const { error } = await login(username, password);
      if (error) {
        Alert.alert('Login Failed', error.message);
      }
    } catch (err: any) {
      console.error('Login Error:', err);
      Alert.alert('Error', 'An unexpected error occurred during login.');
    } finally {
      setIsLoggingIn(false);
    }
  };

  const renderLogin = () => (
    <View style={styles.container} className={Theme.mode === 'dark' ? 'dark' : ''}>
      <View style={styles.mainWrapper}>
        <SafeAreaView style={[styles.loginContainer, { position: 'relative', overflow: 'hidden' }]}>
          <Ferrofluid
            colors={['#ffffff', '#ffffff', '#ffffff']}
            spikeHeight={1}
            sharpness={2.5}
            tilt={48}
            mouseInteraction
            clickPulse
            lightMode={Theme.mode === 'light'}
            transparent={false}
            color={Theme.colors.background}
          />
          <StatusBar barStyle={Theme.mode === 'light' ? 'dark-content' : 'light-content'} />
          <TouchableOpacity 
            style={[styles.themeToggleBtn, { position: 'absolute', top: 20, right: 20, zIndex: 10 }]} 
            onPress={toggleTheme}
            accessibilityLabel="Toggle Theme"
          >
            {Theme.mode === 'light' ? (
              <>
                <Moon size={16} color={Theme.colors.text.primary} />
                <Text style={styles.themeToggleText}>Dark Theme</Text>
              </>
            ) : (
              <>
                <Sun size={16} color={Theme.colors.primary} />
                <Text style={styles.themeToggleText}>White Theme</Text>
              </>
            )}
          </TouchableOpacity>
          <View style={[styles.loginContent, { maxWidth: 420, width: '100%', alignSelf: 'center', zIndex: 10 }]}>
            <Card className="w-full border-border bg-card shadow-2xl rounded-2xl p-6">
              <CardHeader className="items-center pb-4 pt-0">
                <View style={styles.loginLogo}>
                  <Image source={require('./assets/logo.png')} style={{ width: 72, height: 72, borderRadius: 16 }} resizeMode="contain" />
                </View>
                <CardTitle className="text-2xl font-black text-center text-foreground mt-2">Moksha Jewels</CardTitle>
                <CardDescription className="text-center text-muted-foreground text-sm font-semibold">
                  VJA Inventory Manager ERP
                </CardDescription>
                <Badge variant="outline" className="mt-2 border-primary/40 bg-primary/10">
                  <Text className="text-primary font-bold text-xs">v1.0.0 • Secure Login</Text>
                </Badge>
              </CardHeader>
              
              <CardContent className="p-0 space-y-4">
                <View style={[styles.inputContainer, { backgroundColor: Theme.colors.background }]}>
                  <UserIcon size={20} color={Theme.colors.text.secondary} style={styles.inputIcon} />
                  <TextInput
                    style={styles.input}
                    placeholder="Username (e.g. C1)"
                    placeholderTextColor={Theme.colors.text.muted}
                    value={username}
                    onChangeText={setUsername}
                    autoCapitalize="characters"
                    returnKeyType="next"
                    blurOnSubmit={false}
                    onSubmitEditing={() => passwordInputRef.current?.focus()}
                  />
                </View>

                <View style={[styles.inputContainer, { backgroundColor: Theme.colors.background }]}>
                  <Lock size={20} color={Theme.colors.text.secondary} style={styles.inputIcon} />
                  <TextInput
                    ref={passwordInputRef}
                    style={styles.input}
                    placeholder="Password"
                    placeholderTextColor={Theme.colors.text.muted}
                    secureTextEntry={!showPassword}
                    value={password}
                    onChangeText={setPassword}
                    returnKeyType="go"
                    onSubmitEditing={() => {
                      if (!isLoggingIn) handleLogin();
                    }}
                  />
                  <TouchableOpacity onPress={() => setShowPassword(!showPassword)} style={styles.eyeIcon}>
                    {showPassword ? <EyeOff size={20} color={Theme.colors.text.secondary} /> : <Eye size={20} color={Theme.colors.text.secondary} />}
                  </TouchableOpacity>
                </View>

                <ShadcnButton 
                  variant="default"
                  className="w-full h-12 rounded-xl mt-2 bg-primary shadow-lg shadow-primary/20"
                  onPress={handleLogin}
                  disabled={isLoggingIn}
                >
                  {isLoggingIn ? (
                    <ActivityIndicator color={Theme.colors.text.black} />
                  ) : (
                    <Text className="text-primary-foreground font-black text-base">Sign In to Dashboard</Text>
                  )}
                </ShadcnButton>
              </CardContent>
            </Card>
          </View>
        </SafeAreaView>
      </View>
    </View>
  );

  const handleEstimation = useCallback((item: any) => {
    setEstimationItem(item);
  }, []);
  const handleUpdateGoldRate = useCallback(() => setShowGoldRate(true), []);
  const handleManageStones = useCallback(() => setShowStoneMaster(true), []);
  const handleSalesBack = useCallback(() => changeTab('dashboard'), [changeTab]);

  const renderContent = () => {
    if (showGoldRate) {
      return <GoldRateScreen onBack={() => setShowGoldRate(false)} />;
    }

    if (showStoneMaster) {
      return <StoneMasterScreen onBack={() => setShowStoneMaster(false)} />;
    }

    switch (activeTab) {
      case 'dashboard':
        return <DashboardScreen 
          onNavigate={changeTab} 
          onEstimation={handleEstimation}
          onUpdateGoldRate={handleUpdateGoldRate}
          onManageStones={handleManageStones}
        />;
      case 'inventory':
        return (
          <InventoryScreen 
            onEstimation={handleEstimation} 
            selectedFolder={selectedFolder}
            onSelectFolder={setSelectedFolder}
            onStatsChange={setInventoryStats}
          />
        );
      case 'scan':
        return <ScanScreen onEstimation={handleEstimation} />;
      case 'history':
        return <HistoryScreen />;
      case 'vendor':
        return <VendorScreen />;
      case 'sales':
        return <SalesScreen onBack={handleSalesBack} />;
      case 'accounts':
        return <AccountsScreen onBack={handleSalesBack} />;
      case 'sign':
        return <DigitalSignScreen />;
      default:
        return <DashboardScreen 
          onNavigate={changeTab} 
          onEstimation={handleEstimation} 
          onUpdateGoldRate={handleUpdateGoldRate} 
          onManageStones={handleManageStones} 
        />;
    }
  };

  const navTabs = [
    { name: 'dashboard', icon: LayoutDashboard, label: 'Dashboard' },
    ...(permissions.canViewInventory ? [{ name: 'inventory', icon: Package, label: 'Inventory' }] : []),
    ...(permissions.canViewScan && !(Platform.OS === 'web' && isDesktop) ? [{ name: 'scan', icon: Scan, label: 'Scan & Audit' }] : []),
    ...(role === 'admin' ? [{ name: 'vendor', icon: Users, label: 'Vendors' }] : []),
    { name: 'history', icon: History, label: 'History' },
  ];

  const renderApp = () => (
    <View style={styles.container} className={Theme.mode === 'dark' ? 'dark' : ''}>
      <StatusBar barStyle={Theme.mode === 'light' ? 'dark-content' : 'light-content'} />
      <SidebarProvider>
        <AppSidebar
          activeTab={activeTab}
          onNavigate={(tab) => {
            changeTab(tab);
            if (tab !== 'inventory') {
              setSelectedFolder(null);
            }
          }}
          selectedFolder={selectedFolder}
          onSelectFolder={(folder) => {
            setSelectedFolder(folder);
            changeTab('inventory');
          }}
          role={role}
          user={user}
          onOpenGoldRate={handleUpdateGoldRate}
          onOpenStoneMaster={handleManageStones}
          onLogout={logout}
        />
        <SidebarInset>
          {/* Header with SidebarTrigger */}
          <View style={{
            height: 52,
            borderBottomWidth: 1,
            borderBottomColor: Theme.colors.border,
            backgroundColor: Theme.colors.surface,
            flexDirection: 'row',
            alignItems: 'center',
            justifyContent: 'space-between',
            paddingHorizontal: 16,
          }}>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
              <SidebarTrigger />
              {activeTab !== 'inventory' && (
                <>
                  <Separator orientation="vertical" style={{ height: 16 }} />
                  <Text style={{ fontSize: 13, fontWeight: '700', color: Theme.colors.text.primary }}>
                    {activeTab === 'dashboard' 
                      ? 'Overview' 
                      : activeTab === 'scan' 
                        ? 'Scan & Audit' 
                        : activeTab === 'sales'
                          ? 'Sales Intelligence'
                          : activeTab === 'accounts'
                            ? 'Accounts & Ledgers'
                            : activeTab.charAt(0).toUpperCase() + activeTab.slice(1)}
                  </Text>
                </>
              )}
            </View>

            {/* When on inventory, fit the summary stats cleanly right here */}
            {activeTab === 'inventory' && inventoryStats && (
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
                <View style={{
                  flexDirection: 'row',
                  alignItems: 'center',
                  gap: 8,
                  backgroundColor: Theme.colors.background,
                  borderWidth: 1,
                  borderColor: Theme.colors.border,
                  borderRadius: 10,
                  paddingHorizontal: 10,
                  paddingVertical: 5,
                }}>
                  <View>
                    <Text style={{ fontSize: 9, fontWeight: '700', color: Theme.colors.text.secondary, textTransform: 'uppercase' }}>Folders</Text>
                    <Text style={{ fontSize: 13, fontWeight: '900', color: Theme.colors.text.primary }}>{inventoryStats.folders}</Text>
                  </View>
                  <Folder size={15} color={Theme.colors.text.primary} />
                </View>

                <View style={{
                  flexDirection: 'row',
                  alignItems: 'center',
                  gap: 8,
                  backgroundColor: Theme.colors.background,
                  borderWidth: 1,
                  borderColor: Theme.colors.border,
                  borderRadius: 10,
                  paddingHorizontal: 10,
                  paddingVertical: 5,
                }}>
                  <View>
                    <Text style={{ fontSize: 9, fontWeight: '700', color: Theme.colors.text.secondary, textTransform: 'uppercase' }}>Items</Text>
                    <Text style={{ fontSize: 13, fontWeight: '900', color: Theme.colors.text.primary }}>{inventoryStats.items}</Text>
                  </View>
                  <Package size={15} color={Theme.colors.text.primary} />
                </View>

                {role === 'admin' && (
                  <View style={{
                    flexDirection: 'row',
                    alignItems: 'center',
                    gap: 8,
                    backgroundColor: Theme.colors.background,
                    borderWidth: 1,
                    borderColor: Theme.colors.border,
                    borderRadius: 10,
                    paddingHorizontal: 10,
                    paddingVertical: 5,
                  }}>
                    <View>
                      <Text style={{ fontSize: 9, fontWeight: '700', color: Theme.colors.text.secondary, textTransform: 'uppercase' }}>Total Value</Text>
                      <Text style={{ fontSize: 13, fontWeight: '900', color: Theme.colors.primary }}>₹{inventoryStats.totalValue.toLocaleString()}</Text>
                    </View>
                    <Coins size={15} color={Theme.colors.primary} />
                  </View>
                )}
              </View>
            )}
          </View>

          {/* Main content */}
          <View style={{ flex: 1, minWidth: 0 }}>
            {renderContent()}
          </View>
        </SidebarInset>
      </SidebarProvider>
      
      <Modal 
        visible={!!estimationItem} 
        animationType="slide" 
        onRequestClose={() => setEstimationItem(null)}
      >
        {estimationItem && (
          <EstimationScreen 
            route={{ params: { item: estimationItem } }} 
            navigation={{ goBack: () => setEstimationItem(null) }} 
          />
        )}
      </Modal>
    </View>
  );

  if (loading) {
    return (
      <View style={styles.centerContent}>
        <ActivityIndicator size="large" color={Theme.colors.primary} />
      </View>
    );
  }

  return (
    <SafeAreaProvider>
      <ErrorBoundary>
        {user ? renderApp() : renderLogin()}
        <PortalHost />
      </ErrorBoundary>
    </SafeAreaProvider>
  );
}
