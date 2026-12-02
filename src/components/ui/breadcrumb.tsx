import * as React from 'react';
import { View, Text, TouchableOpacity, type ViewProps, type TextProps as RNTextProps, type TouchableOpacityProps } from 'react-native';
import { ChevronRight, MoreHorizontal } from 'lucide-react-native';
import { cn } from '../../lib/utils';
import { Theme } from '../../theme';

export function Breadcrumb({ className, ...props }: ViewProps) {
  return (
    <View
      accessibilityRole="header"
      accessibilityLabel="breadcrumb"
      className={cn('flex-row items-center', className)}
      {...props}
    />
  );
}

export function BreadcrumbList({ className, style, ...props }: ViewProps) {
  return (
    <View
      className={cn('flex-row flex-wrap items-center gap-1.5 break-words text-sm text-muted-foreground', className)}
      style={[{ flexDirection: 'row', alignItems: 'center', flexWrap: 'wrap', gap: 6 }, style]}
      {...props}
    />
  );
}

export function BreadcrumbItem({ className, style, ...props }: ViewProps) {
  return (
    <View
      className={cn('inline-flex flex-row items-center gap-1.5', className)}
      style={[{ flexDirection: 'row', alignItems: 'center', gap: 4 }, style]}
      {...props}
    />
  );
}

export interface BreadcrumbLinkProps extends TouchableOpacityProps {
  children?: React.ReactNode;
}

export function BreadcrumbLink({ className, style, children, ...props }: BreadcrumbLinkProps) {
  return (
    <TouchableOpacity
      activeOpacity={0.7}
      className={cn('transition-colors hover:text-foreground', className)}
      style={[{ paddingVertical: 2 }, style]}
      {...props}
    >
      {typeof children === 'string' ? (
        <Text style={{ fontSize: 13, fontWeight: '500', color: Theme.colors.text.secondary }}>
          {children}
        </Text>
      ) : (
        children
      )}
    </TouchableOpacity>
  );
}

export function BreadcrumbPage({ className, style, children, ...props }: RNTextProps) {
  return (
    <Text
      accessibilityRole="text"
      aria-current="page"
      className={cn('font-bold text-foreground text-sm', className)}
      style={[{ fontSize: 13, fontWeight: '700', color: Theme.colors.text.primary }, style]}
      {...props}
    >
      {children}
    </Text>
  );
}

export interface BreadcrumbSeparatorProps extends ViewProps {
  children?: React.ReactNode;
}

export function BreadcrumbSeparator({ className, style, children, ...props }: BreadcrumbSeparatorProps) {
  return (
    <View
      accessibilityElementsHidden={true}
      importantForAccessibility="no-hide-descendants"
      className={cn('opacity-60', className)}
      style={[{ paddingHorizontal: 2 }, style]}
      {...props}
    >
      {children ?? <ChevronRight size={13} color={Theme.colors.text.muted} />}
    </View>
  );
}

export function BreadcrumbEllipsis({ className, style, ...props }: ViewProps) {
  return (
    <View
      accessibilityLabel="More links"
      className={cn('flex-row h-6 w-6 items-center justify-center', className)}
      style={[{ width: 20, height: 20, alignItems: 'center', justifyContent: 'center' }, style]}
      {...props}
    >
      <MoreHorizontal size={14} color={Theme.colors.text.muted} />
    </View>
  );
}
