import * as Haptics from 'expo-haptics';
import { Minus, Plus, X } from 'lucide-react-native';
import React, { useEffect, useMemo, useState } from 'react';
import {
  KeyboardAvoidingView,
  Modal,
  Platform,
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';

import { useApp } from '@/context/AppContext';
import { AppTheme } from '@/theme/colors';

interface TargetPriceModalProps {
  visible: boolean;
  title: string;
  currentUSD: number;
  lowUSD: number;
  initialTargetUSD?: number;
  onClose: () => void;
  onSave: (targetUSD: number) => void;
}

export function TargetPriceModal({
  visible,
  title,
  currentUSD,
  lowUSD,
  initialTargetUSD,
  onClose,
  onSave,
}: TargetPriceModalProps) {
  const { currency, usdToBrl, formatPrice, colors } = useApp();
  const styles = useMemo(() => createStyles(colors), [colors]);
  const mult = currency === 'BRL' ? usdToBrl : 1;

  const [displayValue, setDisplayValue] = useState('');

  useEffect(() => {
    if (!visible) return;
    const baseUSD =
      initialTargetUSD && initialTargetUSD > 0
        ? initialTargetUSD
        : Math.max(0.99, Number((lowUSD > 0 ? lowUSD : currentUSD * 0.85).toFixed(2)));
    setDisplayValue((baseUSD * mult).toFixed(2));
  }, [visible, initialTargetUSD, lowUSD, currentUSD, mult]);

  const parsedDisplay = () => {
    const clean = displayValue.replace(',', '.').replace(/[^0-9.]/g, '');
    const n = parseFloat(clean);
    return Number.isFinite(n) && n > 0 ? n : 1;
  };

  const stepAmount = currency === 'BRL' ? 5 : 1;

  const adjust = (delta: number) => {
    Haptics.selectionAsync().catch(() => {});
    const next = Math.max(1, parsedDisplay() + delta);
    setDisplayValue(next.toFixed(2));
  };

  const applyPresetUSD = (usd: number) => {
    Haptics.selectionAsync().catch(() => {});
    setDisplayValue(Math.max(1, usd * mult).toFixed(2));
  };

  const handleSave = () => {
    const targetUSD = Number((parsedDisplay() / mult).toFixed(2));
    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(() => {});
    onSave(Math.max(0.5, targetUSD));
  };

  return (
    <Modal visible={visible} transparent animationType="slide" onRequestClose={onClose}>
      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        style={styles.overlay}
      >
        <Pressable style={styles.backdrop} onPress={onClose} />
        <View style={styles.sheet}>
          <View style={styles.handle} />

          <View style={styles.header}>
            <View style={{ flex: 1 }}>
              <Text style={styles.label}>Definir alerta de preço</Text>
              <Text style={styles.title} numberOfLines={1}>
                {title}
              </Text>
            </View>
            <Pressable onPress={onClose} style={styles.closeBtn} hitSlop={8}>
              <X size={18} color={colors.textSecondary} />
            </Pressable>
          </View>

          <View style={styles.summaryBox}>
            <View style={styles.summaryRow}>
              <Text style={styles.summaryLabel}>Preço hoje</Text>
              <Text style={styles.summaryVal}>{formatPrice(currentUSD)}</Text>
            </View>
            {lowUSD > 0 && (
              <View style={styles.summaryRow}>
                <Text style={styles.summaryLabel}>Menor valor histórico</Text>
                <Text style={[styles.summaryVal, { color: colors.green }]}>
                  {formatPrice(lowUSD)}
                </Text>
              </View>
            )}
          </View>

          <Text style={styles.inputLabel}>
            Avisar quando baixar de ({currency === 'BRL' ? 'R$' : 'US$'})
          </Text>

          <View style={styles.stepperRow}>
            <Pressable onPress={() => adjust(-stepAmount)} style={styles.stepBtn}>
              <Minus size={18} color={colors.textPrimary} />
            </Pressable>

            <View style={styles.inputWrapper}>
              <Text style={styles.currencyPrefix}>{currency === 'BRL' ? 'R$' : '$'}</Text>
              <TextInput
                value={displayValue}
                onChangeText={setDisplayValue}
                keyboardType="decimal-pad"
                style={styles.input}
                placeholderTextColor={colors.textMuted}
                selectionColor={colors.textPrimary}
              />
            </View>

            <Pressable onPress={() => adjust(stepAmount)} style={styles.stepBtn}>
              <Plus size={18} color={colors.textPrimary} />
            </Pressable>
          </View>

          <View style={styles.presetsRow}>
            {lowUSD > 0 && (
              <Pressable onPress={() => applyPresetUSD(lowUSD)} style={styles.presetChip}>
                <Text style={styles.presetText}>Menor histórico ({formatPrice(lowUSD)})</Text>
              </Pressable>
            )}
            <Pressable
              onPress={() => applyPresetUSD(Math.max(0.99, currentUSD * 0.85))}
              style={styles.presetChip}
            >
              <Text style={styles.presetText}>-15% de hoje</Text>
            </Pressable>
          </View>

          <View style={styles.actionsRow}>
            <Pressable onPress={onClose} style={styles.cancelBtn}>
              <Text style={styles.cancelText}>Cancelar</Text>
            </Pressable>
            <Pressable onPress={handleSave} style={styles.saveBtn}>
              <Text style={styles.saveText}>Salvar alerta</Text>
            </Pressable>
          </View>
        </View>
      </KeyboardAvoidingView>
    </Modal>
  );
}

const createStyles = (c: AppTheme) =>
  StyleSheet.create({
    overlay: {
      flex: 1,
      justifyContent: 'flex-end',
    },
    backdrop: {
      position: 'absolute',
      top: 0,
      right: 0,
      bottom: 0,
      left: 0,
      backgroundColor: 'rgba(0,0,0,0.72)',
    },
    sheet: {
      backgroundColor: c.surface,
      borderTopLeftRadius: 24,
      borderTopRightRadius: 24,
      borderTopWidth: 1,
      borderColor: c.borderStrong,
      paddingHorizontal: 20,
      paddingTop: 12,
      paddingBottom: 32,
    },
    handle: {
      width: 38,
      height: 4,
      borderRadius: 99,
      backgroundColor: c.borderStrong,
      alignSelf: 'center',
      marginBottom: 16,
    },
    header: {
      flexDirection: 'row',
      alignItems: 'flex-start',
      gap: 12,
      marginBottom: 16,
    },
    label: {
      fontSize: 12,
      color: c.textMuted,
      fontWeight: '500',
    },
    title: {
      fontSize: 17,
      fontWeight: '600',
      color: c.textPrimary,
      marginTop: 2,
    },
    closeBtn: {
      padding: 4,
    },
    summaryBox: {
      backgroundColor: c.bg,
      borderRadius: 14,
      borderWidth: 1,
      borderColor: c.border,
      padding: 14,
      gap: 8,
      marginBottom: 16,
    },
    summaryRow: {
      flexDirection: 'row',
      justifyContent: 'space-between',
      alignItems: 'center',
    },
    summaryLabel: {
      fontSize: 13,
      color: c.textMuted,
    },
    summaryVal: {
      fontSize: 13,
      fontWeight: '600',
      color: c.textPrimary,
      fontVariant: ['tabular-nums'],
    },
    inputLabel: {
      fontSize: 12,
      color: c.textSecondary,
      marginBottom: 10,
    },
    stepperRow: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 10,
    },
    stepBtn: {
      width: 44,
      height: 46,
      borderRadius: 12,
      backgroundColor: c.surfaceElevated,
      borderWidth: 1,
      borderColor: c.border,
      alignItems: 'center',
      justifyContent: 'center',
    },
    inputWrapper: {
      flex: 1,
      height: 46,
      borderRadius: 12,
      backgroundColor: c.bg,
      borderWidth: 1,
      borderColor: c.borderStrong,
      flexDirection: 'row',
      alignItems: 'center',
      paddingHorizontal: 14,
      gap: 6,
    },
    currencyPrefix: {
      fontSize: 15,
      fontWeight: '600',
      color: c.textMuted,
    },
    input: {
      flex: 1,
      fontSize: 18,
      fontWeight: '600',
      color: c.textPrimary,
      fontVariant: ['tabular-nums'],
    },
    presetsRow: {
      flexDirection: 'row',
      flexWrap: 'wrap',
      gap: 8,
      marginTop: 12,
      marginBottom: 20,
    },
    presetChip: {
      paddingHorizontal: 10,
      paddingVertical: 6,
      borderRadius: 8,
      backgroundColor: c.bg,
      borderWidth: 1,
      borderColor: c.border,
    },
    presetText: {
      fontSize: 11,
      color: c.textSecondary,
      fontWeight: '500',
    },
    actionsRow: {
      flexDirection: 'row',
      gap: 10,
    },
    cancelBtn: {
      flex: 1,
      height: 46,
      borderRadius: 12,
      backgroundColor: c.surfaceElevated,
      alignItems: 'center',
      justifyContent: 'center',
    },
    cancelText: {
      fontSize: 14,
      fontWeight: '500',
      color: c.textSecondary,
    },
    saveBtn: {
      flex: 1,
      height: 46,
      borderRadius: 12,
      backgroundColor: c.actionPrimaryBg,
      alignItems: 'center',
      justifyContent: 'center',
    },
    saveText: {
      fontSize: 14,
      fontWeight: '600',
      color: c.actionPrimaryText,
    },
  });
