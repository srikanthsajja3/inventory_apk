import React, { useEffect, useState } from 'react';
import {
  Modal,
  View,
  Text,
  TouchableOpacity,
  ScrollView,
  Switch,
  ActivityIndicator,
  Alert,
  StyleSheet,
} from 'react-native';
import { X, Shield, RotateCcw, Save } from 'lucide-react-native';
import { Theme } from '../theme';
import {
  ControlledRole,
  DEFAULT_ROLE_PERMISSIONS,
  PERMISSION_SECTIONS,
  RolePermissions,
  RolePermissionsMap,
  fetchRolePermissions,
  saveRolePermissions,
} from '../utils/rolePermissions';

interface RoleControlsModalProps {
  isVisible: boolean;
  onClose: () => void;
}

const ROLE_TABS: Array<{ key: ControlledRole; label: string }> = [
  { key: 'staff', label: 'Staff' },
  { key: 'inventory', label: 'Inventory' },
  { key: 'cashier', label: 'Cash Counter' },
];

export const RoleControlsModal: React.FC<RoleControlsModalProps> = ({ isVisible, onClose }) => {
  const [selectedRole, setSelectedRole] = useState<ControlledRole>('staff');
  const [map, setMap] = useState<RolePermissionsMap>(DEFAULT_ROLE_PERMISSIONS);
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!isVisible) return;
    setLoading(true);
    fetchRolePermissions()
      .then((loaded) => setMap(loaded))
      .finally(() => setLoading(false));
  }, [isVisible]);

  const togglePermission = (key: keyof RolePermissions) => {
    setMap((prev) => ({
      ...prev,
      [selectedRole]: {
        ...prev[selectedRole],
        [key]: !prev[selectedRole][key],
      },
    }));
  };

  const handleResetRole = () => {
    setMap((prev) => ({
      ...prev,
      [selectedRole]: { ...DEFAULT_ROLE_PERMISSIONS[selectedRole] },
    }));
  };

  const handleSave = async () => {
    setSaving(true);
    try {
      await saveRolePermissions(map);
      Alert.alert('Saved', 'Role controls updated successfully');
      onClose();
    } catch (e: any) {
      Alert.alert('Error', e?.message || 'Failed to save role controls');
    } finally {
      setSaving(false);
    }
  };

  const currentPerms = map[selectedRole];

  return (
    <Modal visible={isVisible} animationType="slide" transparent>
      <View style={styles.overlay}>
        <View style={styles.content}>
          <View style={styles.header}>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
              <Shield size={20} color={Theme.colors.text.primary} />
              <Text style={styles.title}>Role Access Controls</Text>
            </View>
            <TouchableOpacity onPress={onClose}>
              <X size={22} color={Theme.colors.text.secondary} />
            </TouchableOpacity>
          </View>

          {/* Role Selector Tabs */}
          <View style={styles.roleTabs}>
            {ROLE_TABS.map((tab) => {
              const active = selectedRole === tab.key;
              return (
                <TouchableOpacity
                  key={tab.key}
                  onPress={() => setSelectedRole(tab.key)}
                  style={[styles.roleTab, active && styles.roleTabActive]}
                >
                  <Text style={[styles.roleTabText, active && styles.roleTabTextActive]}>
                    {tab.label}
                  </Text>
                </TouchableOpacity>
              );
            })}
          </View>

          {loading ? (
            <View style={{ paddingVertical: 40, alignItems: 'center' }}>
              <ActivityIndicator size="large" color={Theme.colors.primary} />
            </View>
          ) : (
            <ScrollView style={{ maxHeight: 420 }} showsVerticalScrollIndicator={false}>
              {PERMISSION_SECTIONS.map((section) => (
                <View key={section.title} style={styles.section}>
                  <Text style={styles.sectionTitle}>{section.title}</Text>
                  <View style={styles.sectionCard}>
                    {section.items.map((item, idx) => {
                      const enabled = currentPerms[item.key];
                      return (
                        <View
                          key={item.key}
                          style={[
                            styles.permRow,
                            idx < section.items.length - 1 && styles.permRowBorder,
                          ]}
                        >
                          <View style={{ flex: 1, paddingRight: 12 }}>
                            <Text style={styles.permLabel}>{item.label}</Text>
                            <Text style={styles.permDesc}>{item.description}</Text>
                          </View>
                          <Switch
                            value={enabled}
                            onValueChange={() => togglePermission(item.key)}
                            trackColor={{ false: Theme.colors.border, true: Theme.colors.status.success }}
                            thumbColor="#FFFFFF"
                          />
                        </View>
                      );
                    })}
                  </View>
                </View>
              ))}
            </ScrollView>
          )}

          <View style={styles.footer}>
            <TouchableOpacity style={styles.resetBtn} onPress={handleResetRole} disabled={saving}>
              <RotateCcw size={14} color={Theme.colors.text.secondary} />
              <Text style={styles.resetBtnText}>Reset Default</Text>
            </TouchableOpacity>

            <TouchableOpacity style={styles.saveBtn} onPress={handleSave} disabled={saving || loading}>
              {saving ? (
                <ActivityIndicator size="small" color={Theme.colors.text.black} />
              ) : (
                <>
                  <Save size={15} color={Theme.colors.text.black} />
                  <Text style={styles.saveBtnText}>Save Controls</Text>
                </>
              )}
            </TouchableOpacity>
          </View>
        </View>
      </View>
    </Modal>
  );
};

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.6)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: 16,
  },
  content: {
    width: '100%',
    maxWidth: 520,
    backgroundColor: Theme.colors.surface,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: Theme.colors.border,
    padding: 18,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 14,
  },
  title: {
    fontSize: 17,
    fontWeight: '800',
    color: Theme.colors.text.primary,
  },
  roleTabs: {
    flexDirection: 'row',
    gap: 8,
    marginBottom: 14,
  },
  roleTab: {
    flex: 1,
    paddingVertical: 9,
    borderRadius: 10,
    backgroundColor: Theme.colors.background,
    borderWidth: 1,
    borderColor: Theme.colors.border,
    alignItems: 'center',
  },
  roleTabActive: {
    backgroundColor: Theme.colors.primary,
    borderColor: Theme.colors.primary,
  },
  roleTabText: {
    fontSize: 12,
    fontWeight: '700',
    color: Theme.colors.text.secondary,
  },
  roleTabTextActive: {
    color: Theme.colors.text.black,
    fontWeight: '800',
  },
  section: {
    marginBottom: 14,
  },
  sectionTitle: {
    fontSize: 10,
    fontWeight: '800',
    color: Theme.colors.text.muted,
    textTransform: 'uppercase',
    letterSpacing: 0.8,
    marginBottom: 6,
  },
  sectionCard: {
    backgroundColor: Theme.colors.background,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: Theme.colors.border,
  },
  permRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 12,
    paddingVertical: 10,
  },
  permRowBorder: {
    borderBottomWidth: 1,
    borderBottomColor: Theme.colors.border,
  },
  permLabel: {
    fontSize: 13,
    fontWeight: '700',
    color: Theme.colors.text.primary,
  },
  permDesc: {
    fontSize: 11,
    color: Theme.colors.text.muted,
    marginTop: 2,
  },
  footer: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginTop: 14,
    paddingTop: 12,
    borderTopWidth: 1,
    borderTopColor: Theme.colors.border,
  },
  resetBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 12,
    paddingVertical: 9,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: Theme.colors.border,
    backgroundColor: Theme.colors.background,
  },
  resetBtnText: {
    fontSize: 12,
    fontWeight: '700',
    color: Theme.colors.text.secondary,
  },
  saveBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 16,
    paddingVertical: 9,
    borderRadius: 10,
    backgroundColor: Theme.colors.primary,
  },
  saveBtnText: {
    fontSize: 13,
    fontWeight: '800',
    color: Theme.colors.text.black,
  },
});
