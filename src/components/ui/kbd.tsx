import * as React from 'react';
import { View, Text, type ViewProps, Platform } from 'react-native';
import { cn } from '../../lib/utils';
import { Theme } from '../../theme';

export interface KbdProps extends ViewProps {
  children?: React.ReactNode;
  textClassName?: string;
}

export function Kbd({ className, textClassName, style, children, ...props }: KbdProps) {
  return (
    <View
      accessibilityRole="text"
      className={cn(
        'bg-muted border border-border rounded items-center justify-center px-1.5 py-0.5',
        className
      )}
      style={[
        {
          backgroundColor: Theme.colors.muted,
          borderColor: Theme.colors.border,
          borderWidth: 1,
          borderRadius: 5,
          paddingHorizontal: 5,
          paddingVertical: 1.5,
          minHeight: 18,
          alignItems: 'center',
          justifyContent: 'center',
          ...Platform.select({
            web: {
              userSelect: 'none' as any,
              display: 'inline-flex' as any,
              boxShadow: '0 1px 1px rgba(0,0,0,0.06)' as any,
            }
          })
        },
        style
      ]}
      {...props}
    >
      {typeof children === 'string' ? (
        <Text
          className={cn(
            'text-[10px] font-mono font-medium text-muted-foreground',
            textClassName
          )}
          style={{
            fontSize: 10,
            fontWeight: '600',
            fontFamily: Platform.OS === 'ios' ? 'Menlo' : Platform.OS === 'android' ? 'monospace' : 'monospace',
            color: Theme.colors.text.secondary,
            letterSpacing: -0.2,
          }}
        >
          {children}
        </Text>
      ) : (
        children
      )}
    </View>
  );
}

export interface KbdGroupProps extends ViewProps {
  children?: React.ReactNode;
}

export function KbdGroup({ className, style, children, ...props }: KbdGroupProps) {
  return (
    <View
      className={cn('flex-row items-center gap-1', className)}
      style={[{ flexDirection: 'row', alignItems: 'center', gap: 3 }, style]}
      {...props}
    >
      {children}
    </View>
  );
}
