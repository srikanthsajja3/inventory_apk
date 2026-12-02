import * as React from 'react';
import { 
  View, 
  Text, 
  TouchableOpacity, 
  ScrollView, 
  Modal, 
  Pressable, 
  useWindowDimensions,
  Platform,
  type ViewProps,
  type TextProps as RNTextProps,
  type TouchableOpacityProps
} from 'react-native';
import Animated, { 
  useSharedValue, 
  useAnimatedStyle, 
  withTiming, 
  Easing,
  runOnJS 
} from 'react-native-reanimated';
import { PanelLeft, PanelLeftClose, PanelLeftOpen } from 'lucide-react-native';
import { cn } from '../../lib/utils';
import { Theme } from '../../theme';

const SIDEBAR_WIDTH = 256;
const SIDEBAR_WIDTH_MOBILE = 280;

const TIMING_CONFIG = {
  duration: 240,
  easing: Easing.bezier(0.25, 0.1, 0.25, 1),
};

type SidebarContextType = {
  state: 'expanded' | 'collapsed';
  open: boolean;
  setOpen: (open: boolean) => void;
  openMobile: boolean;
  setOpenMobile: (open: boolean) => void;
  isMobile: boolean;
  toggleSidebar: () => void;
};

const SidebarContext = React.createContext<SidebarContextType | null>(null);

export function useSidebar() {
  const context = React.useContext(SidebarContext);
  if (!context) {
    throw new Error('useSidebar must be used within a SidebarProvider.');
  }
  return context;
}

export interface SidebarProviderProps extends ViewProps {
  defaultOpen?: boolean;
  open?: boolean;
  onOpenChange?: (open: boolean) => void;
  children: React.ReactNode;
}

export function SidebarProvider({
  defaultOpen = true,
  open: controlledOpen,
  onOpenChange,
  className,
  style,
  children,
  ...props
}: SidebarProviderProps) {
  const { width } = useWindowDimensions();
  const isMobile = width < 768;

  const [_open, _setOpen] = React.useState(defaultOpen);
  const [openMobile, setOpenMobile] = React.useState(false);

  const open = controlledOpen ?? _open;
  const setOpen = React.useCallback(
    (value: boolean) => {
      if (onOpenChange) {
        onOpenChange(value);
      } else {
        _setOpen(value);
      }
    },
    [onOpenChange]
  );

  React.useEffect(() => {
    if (!isMobile) {
      setOpen(true);
    } else {
      setOpenMobile(false);
    }
  }, [isMobile, setOpen]);

  const toggleSidebar = React.useCallback(() => {
    if (isMobile) {
      setOpenMobile((prev) => !prev);
    } else {
      setOpen(!open);
    }
  }, [isMobile, open, setOpen]);

  React.useEffect(() => {
    if (Platform.OS === 'web' && typeof window !== 'undefined') {
      const handleKeyDown = (event: KeyboardEvent) => {
        if (
          event.key.toLowerCase() === 'b' &&
          (event.metaKey || event.ctrlKey)
        ) {
          event.preventDefault();
          toggleSidebar();
        }
      };
      window.addEventListener('keydown', handleKeyDown);
      return () => window.removeEventListener('keydown', handleKeyDown);
    }
  }, [toggleSidebar]);

  const state = open ? 'expanded' : 'collapsed';

  const contextValue = React.useMemo<SidebarContextType>(
    () => ({
      state,
      open,
      setOpen,
      isMobile,
      openMobile,
      setOpenMobile,
      toggleSidebar,
    }),
    [state, open, setOpen, isMobile, openMobile, setOpenMobile, toggleSidebar]
  );

  return (
    <SidebarContext.Provider value={contextValue}>
      <View
        className={cn('flex-1 flex-row w-full bg-background', className)}
        style={[
          {
            flex: 1,
            flexDirection: 'row',
            width: '100%',
            height: '100%',
            ...Platform.select({
              web: {
                height: '100vh' as any,
                minHeight: '100vh' as any,
              }
            })
          },
          style
        ]}
        {...props}
      >
        {children}
      </View>
    </SidebarContext.Provider>
  );
}

export interface SidebarProps extends ViewProps {
  side?: 'left' | 'right';
  variant?: 'sidebar' | 'floating' | 'inset';
  collapsible?: 'offcanvas' | 'icon' | 'none';
  children?: React.ReactNode;
}

export function Sidebar({
  side = 'left',
  variant = 'sidebar',
  collapsible = 'offcanvas',
  className,
  style,
  children,
  ...props
}: SidebarProps) {
  const { isMobile, open, openMobile, setOpenMobile } = useSidebar();

  // Desktop smooth width animation
  const desktopWidth = useSharedValue(open ? SIDEBAR_WIDTH : 0);
  const desktopOpacity = useSharedValue(open ? 1 : 0);

  React.useEffect(() => {
    if (!isMobile) {
      desktopWidth.value = withTiming(open ? SIDEBAR_WIDTH : 0, TIMING_CONFIG);
      desktopOpacity.value = withTiming(open ? 1 : 0, { duration: 180 });
    }
  }, [open, isMobile]);

  const desktopAnimatedStyle = useAnimatedStyle(() => ({
    width: desktopWidth.value,
    opacity: desktopOpacity.value,
  }));

  // Mobile smooth drawer slide & backdrop animation
  const [modalVisible, setModalVisible] = React.useState(openMobile);
  const mobileTranslateX = useSharedValue(-SIDEBAR_WIDTH_MOBILE);
  const backdropOpacity = useSharedValue(0);

  const hideModal = React.useCallback(() => {
    setModalVisible(false);
  }, []);

  React.useEffect(() => {
    if (isMobile) {
      if (openMobile) {
        setModalVisible(true);
        mobileTranslateX.value = withTiming(0, TIMING_CONFIG);
        backdropOpacity.value = withTiming(1, { duration: 220 });
      } else {
        backdropOpacity.value = withTiming(0, { duration: 200 });
        mobileTranslateX.value = withTiming(-SIDEBAR_WIDTH_MOBILE, TIMING_CONFIG, (finished) => {
          if (finished) {
            runOnJS(hideModal)();
          }
        });
      }
    }
  }, [openMobile, isMobile]);

  const drawerAnimatedStyle = useAnimatedStyle(() => ({
    transform: [{ translateX: mobileTranslateX.value }],
  }));

  const backdropAnimatedStyle = useAnimatedStyle(() => ({
    opacity: backdropOpacity.value,
  }));

  const innerSidebar = (
    <View
      style={{
        position: 'relative',
        width: isMobile ? SIDEBAR_WIDTH_MOBILE : SIDEBAR_WIDTH,
        height: '100%',
        backgroundColor: Theme.colors.surface,
        borderRightWidth: 1,
        borderColor: Theme.colors.border,
        flexDirection: 'column',
        display: 'flex',
        flex: 1,
        ...Platform.select({
          web: {
            height: '100vh' as any,
          }
        })
      }}
    >
      {children}
    </View>
  );

  // Mobile View: Animated slide drawer + fading backdrop
  if (isMobile) {
    return (
      <Modal
        visible={modalVisible}
        transparent={true}
        animationType="none"
        onRequestClose={() => setOpenMobile(false)}
      >
        <View style={{ flex: 1, flexDirection: 'row' }}>
          {/* Fading Backdrop */}
          <Animated.View
            style={[
              {
                position: 'absolute',
                top: 0,
                left: 0,
                right: 0,
                bottom: 0,
                backgroundColor: 'rgba(0, 0, 0, 0.6)',
              },
              backdropAnimatedStyle,
            ]}
          >
            <Pressable style={{ flex: 1 }} onPress={() => setOpenMobile(false)} />
          </Animated.View>

          {/* Sliding Drawer */}
          <Animated.View
            style={[
              {
                width: SIDEBAR_WIDTH_MOBILE,
                height: '100%',
                zIndex: 10,
                shadowColor: '#000',
                shadowOffset: { width: 4, height: 0 },
                shadowOpacity: 0.3,
                shadowRadius: 16,
                elevation: 16,
              },
              drawerAnimatedStyle,
            ]}
          >
            {innerSidebar}
          </Animated.View>
        </View>
      </Modal>
    );
  }

  // Desktop View: Smooth width animation
  return (
    <Animated.View
      style={[
        {
          overflow: 'hidden',
          height: '100%',
          ...Platform.select({
            web: {
              height: '100vh' as any,
            }
          })
        },
        desktopAnimatedStyle,
      ]}
    >
      {innerSidebar}
    </Animated.View>
  );
}

export function SidebarHeader({ className, style, ...props }: ViewProps) {
  return (
    <View
      className={cn('p-3 border-b border-border', className)}
      style={[{ borderBottomWidth: 1, borderColor: Theme.colors.border }, style]}
      {...props}
    />
  );
}

export function SidebarContent({ className, style, children, ...props }: ViewProps) {
  return (
    <ScrollView
      className={cn('flex-1', className)}
      style={[
        {
          flex: 1,
          flexGrow: 1,
          flexShrink: 1,
          minHeight: 0,
        },
        Platform.select({
          web: {
            overflowY: 'auto',
          }
        }) as any,
        style,
      ]}
      contentContainerStyle={{ flexGrow: 1, paddingVertical: 10 }}
      showsVerticalScrollIndicator={false}
      {...props}
    >
      {children}
    </ScrollView>
  );
}

export function SidebarFooter({ className, style, ...props }: ViewProps) {
  return (
    <View
      className={cn('p-3 border-t border-border bg-card', className)}
      style={[{ borderTopWidth: 1, borderColor: Theme.colors.border, backgroundColor: Theme.colors.surface, width: '100%' }, style]}
      {...props}
    />
  );
}

export function SidebarGroup({ className, style, ...props }: ViewProps) {
  return <View style={[{ paddingHorizontal: 12, marginBottom: 16, width: '100%' }, style]} {...props} />;
}

export function SidebarGroupLabel({ className, style, ...props }: RNTextProps) {
  return (
    <Text
      className={cn(
        'text-[10px] font-bold text-muted-foreground uppercase tracking-wider px-3 py-1.5',
        className
      )}
      style={[{ fontSize: 10, fontWeight: '800', color: Theme.colors.text.muted, letterSpacing: 0.8, textTransform: 'uppercase', paddingHorizontal: 10, marginBottom: 6 }, style]}
      {...props}
    />
  );
}

export function SidebarGroupAction({ className, style, ...props }: TouchableOpacityProps) {
  return (
    <TouchableOpacity
      activeOpacity={0.7}
      className={cn(
        'absolute right-3 top-1.5 p-1 rounded-md text-muted-foreground hover:bg-muted hover:text-foreground',
        className
      )}
      style={[{ position: 'absolute', right: 12, top: 4, padding: 4, borderRadius: 6 }, style]}
      {...props}
    />
  );
}

export function SidebarGroupContent({ className, style, ...props }: ViewProps) {
  return <View style={[{ width: '100%' }, style]} {...props} />;
}

export function SidebarMenu({ className, style, ...props }: ViewProps) {
  return <View style={[{ width: '100%', gap: 3 }, style]} {...props} />;
}

export function SidebarMenuItem({ className, style, ...props }: ViewProps) {
  return <View style={[{ width: '100%', marginBottom: 2 }, style]} {...props} />;
}

export interface SidebarMenuButtonProps extends TouchableOpacityProps {
  isActive?: boolean;
}

export function SidebarMenuButton({
  isActive,
  className,
  style,
  children,
  ...props
}: SidebarMenuButtonProps) {
  return (
    <TouchableOpacity
      activeOpacity={0.7}
      style={[
        {
          flexDirection: 'row',
          alignItems: 'center',
          justifyContent: 'space-between',
          paddingHorizontal: 12,
          paddingVertical: 9,
          borderRadius: 8,
          width: '100%',
          backgroundColor: isActive ? Theme.colors.muted : 'transparent',
        },
        style,
      ]}
      {...props}
    >
      {children}
    </TouchableOpacity>
  );
}

export function SidebarMenuBadge({ className, ...props }: ViewProps) {
  return (
    <View
      className={cn('px-1.5 py-0.5 rounded-md border border-border bg-muted/60', className)}
      {...props}
    />
  );
}

export function SidebarMenuAction({ className, style, ...props }: TouchableOpacityProps) {
  return (
    <TouchableOpacity
      activeOpacity={0.7}
      className={cn(
        'p-1 rounded-md text-muted-foreground hover:bg-muted hover:text-foreground',
        className
      )}
      style={[{ padding: 4, borderRadius: 6 }, style]}
      {...props}
    />
  );
}

export function SidebarMenuSub({ className, style, ...props }: ViewProps) {
  return (
    <View
      className={cn('ml-4 pl-3 border-l border-border mt-1 gap-1', className)}
      style={[{ marginLeft: 16, paddingLeft: 10, borderLeftWidth: 1, borderColor: Theme.colors.border, marginTop: 4, gap: 2 }, style]}
      {...props}
    />
  );
}

export function SidebarMenuSubItem({ className, ...props }: ViewProps) {
  return <View className={cn('w-full', className)} {...props} />;
}

export interface SidebarMenuSubButtonProps extends TouchableOpacityProps {
  isActive?: boolean;
}

export function SidebarMenuSubButton({
  isActive,
  className,
  style,
  children,
  ...props
}: SidebarMenuSubButtonProps) {
  return (
    <TouchableOpacity
      activeOpacity={0.7}
      className={cn(
        'flex-row items-center justify-between px-2.5 py-1.5 rounded-md text-xs',
        isActive ? 'bg-muted text-foreground font-semibold' : 'text-muted-foreground hover:bg-muted/50',
        className
      )}
      style={[
        {
          flexDirection: 'row',
          alignItems: 'center',
          justifyContent: 'space-between',
          paddingHorizontal: 10,
          paddingVertical: 6,
          borderRadius: 6,
          backgroundColor: isActive ? Theme.colors.muted : 'transparent',
        },
        style,
      ]}
      {...props}
    >
      {children}
    </TouchableOpacity>
  );
}

export function SidebarInset({ className, style, ...props }: ViewProps) {
  return (
    <View
      className={cn('flex-1 flex-col min-w-0 bg-background', className)}
      style={[
        {
          flex: 1,
          flexDirection: 'column',
          minWidth: 0,
          backgroundColor: Theme.colors.background,
          height: '100%',
          ...Platform.select({
            web: {
              height: '100vh' as any,
              overflowY: 'auto' as any,
            }
          })
        },
        style
      ]}
      {...props}
    />
  );
}

export function SidebarTrigger({ className, style, ...props }: TouchableOpacityProps) {
  const { toggleSidebar, state, isMobile, setOpenMobile, openMobile } = useSidebar();
  const isOpen = isMobile ? openMobile : state === 'expanded';

  const handlePress = () => {
    if (isMobile) {
      setOpenMobile(!openMobile);
    } else {
      toggleSidebar();
    }
  };

  return (
    <TouchableOpacity
      onPress={handlePress}
      activeOpacity={0.7}
      accessibilityLabel={isOpen ? "Collapse Sidebar" : "Expand Sidebar"}
      className={cn(
        'p-1.5 rounded-lg border border-border bg-card items-center justify-center hover:bg-muted',
        className
      )}
      style={[
        {
          padding: 6,
          borderRadius: 7,
          borderWidth: 1,
          borderColor: Theme.colors.border,
          backgroundColor: Theme.colors.surface,
          alignItems: 'center',
          justifyContent: 'center',
        },
        style,
      ]}
      {...props}
    >
      {isOpen ? (
        <PanelLeftClose size={16} color={Theme.colors.text.primary} />
      ) : (
        <PanelLeftOpen size={16} color={Theme.colors.text.primary} />
      )}
    </TouchableOpacity>
  );
}

export function SidebarRail({ className, style, ...props }: TouchableOpacityProps) {
  const { toggleSidebar } = useSidebar();
  return (
    <TouchableOpacity
      onPress={toggleSidebar}
      activeOpacity={0.9}
      accessibilityLabel="Toggle Sidebar Rail"
      className={cn(
        'absolute right-0 top-0 bottom-0 w-1.5 hover:bg-border/60 z-20 cursor-col-resize',
        className
      )}
      style={[
        {
          position: 'absolute',
          right: 0,
          top: 0,
          bottom: 0,
          width: 4,
          zIndex: 20,
          backgroundColor: 'transparent',
          ...Platform.select({
            web: {
              cursor: 'col-resize' as any,
            }
          })
        },
        style,
      ]}
      {...props}
    />
  );
}
