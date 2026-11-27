import * as Haptics from 'expo-haptics';
import { Check, Cpu, Trash2 } from 'lucide-react-native';
import React, { useMemo } from 'react';
import { Alert, Pressable, ScrollView, StyleSheet, Switch, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { useApp } from '@/context/AppContext';
import { AppTheme, THEME_LIST } from '@/theme/colors';
import { GPU_TIERS, GpuTier, PC_PRESETS } from '@/utils/pcCompatibility';

const RAM_OPTIONS = [4, 8, 12, 16, 32];

export default function SettingsScreen() {
  const {
    themeId,
    colors,
    setThemeId,
    currency,
    setCurrency,
    usdToBrl,
    wishlist,
    clearWishlist,
    pcProfile,
    updatePcProfile,
  } = useApp();

  const styles = useMemo(() => createStyles(colors), [colors]);

  const handleClearAlerts = () => {
    Alert.alert(
      'Limpar alertas',
      `Remover todos os ${wishlist.length} jogo(s) da sua lista de monitoramento?`,
      [
        { text: 'Cancelar', style: 'cancel' },
        {
          text: 'Limpar',
          style: 'destructive',
          onPress: () => {
            Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(() => {});
            clearWishlist();
          },
        },
      ]
    );
  };

  const selectPreset = (preset: (typeof PC_PRESETS)[number]) => {
    Haptics.selectionAsync().catch(() => {});
    updatePcProfile({
      enabled: true,
      presetName: preset.name,
      ramGB: preset.ramGB,
      gpuTier: preset.gpuTier,
    });
  };

  const selectRam = (ramGB: number) => {
    Haptics.selectionAsync().catch(() => {});
    updatePcProfile({
      ...pcProfile,
      enabled: true,
      presetName: 'Personalizado',
      ramGB,
    });
  };

  const selectGpuTier = (gpuTier: GpuTier) => {
    Haptics.selectionAsync().catch(() => {});
    updatePcProfile({
      ...pcProfile,
      enabled: true,
      presetName: 'Personalizado',
      gpuTier,
    });
  };

  return (
    <SafeAreaView style={styles.safeArea} edges={['top']}>
      <ScrollView
        contentContainerStyle={styles.content}
        showsVerticalScrollIndicator={false}
      >
        <View style={styles.header}>
          <Text style={styles.title}>Ajustes</Text>
          <Text style={styles.subtitle}>Personalize a aparência, seu PC e as preferências do app</Text>
        </View>

        {/* My PC Compatibility Profile */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Verificador &ldquo;Roda no meu PC?&rdquo;</Text>
          <View style={styles.card}>
            <View style={styles.switchRow}>
              <View style={styles.switchLeft}>
                <Cpu size={18} color={colors.textPrimary} />
                <View style={{ flex: 1 }}>
                  <Text style={styles.cardTitle}>Ativar comparação automática</Text>
                  <Text style={styles.cardSub}>
                    Compara os requisitos de cada jogo com o seu PC
                  </Text>
                </View>
              </View>
              <Switch
                value={pcProfile.enabled}
                onValueChange={(val) => {
                  Haptics.selectionAsync().catch(() => {});
                  updatePcProfile({ ...pcProfile, enabled: val });
                }}
                trackColor={{ false: colors.borderStrong, true: colors.green }}
                thumbColor="#FFFFFF"
              />
            </View>

            {pcProfile.enabled && (
              <View style={styles.pcConfigBody}>
                {/* Quick Presets */}
                <Text style={styles.subLabel}>Perfis rápidos</Text>
                <View style={styles.presetsGrid}>
                  {PC_PRESETS.map((preset) => {
                    const active =
                      pcProfile.ramGB === preset.ramGB &&
                      pcProfile.gpuTier === preset.gpuTier;
                    return (
                      <Pressable
                        key={preset.id}
                        onPress={() => selectPreset(preset)}
                        style={[styles.presetBtn, active && styles.presetBtnActive]}
                      >
                        <Text
                          style={[styles.presetTitle, active && styles.presetTitleActive]}
                        >
                          {preset.name}
                        </Text>
                        <Text
                          style={[styles.presetSub, active && styles.presetSubActive]}
                        >
                          {preset.summary}
                        </Text>
                      </Pressable>
                    );
                  })}
                </View>

                {/* RAM Selector */}
                <Text style={[styles.subLabel, { marginTop: 4 }]}>Memória RAM</Text>
                <View style={styles.ramRow}>
                  {RAM_OPTIONS.map((ram) => {
                    const active = pcProfile.ramGB === ram;
                    return (
                      <Pressable
                        key={ram}
                        onPress={() => selectRam(ram)}
                        style={[styles.ramChip, active && styles.ramChipActive]}
                      >
                        <Text style={[styles.ramText, active && styles.ramTextActive]}>
                          {ram} GB
                        </Text>
                      </Pressable>
                    );
                  })}
                </View>

                {/* GPU Tier Selector */}
                <Text style={[styles.subLabel, { marginTop: 4 }]}>Nível da placa de vídeo</Text>
                <View style={styles.gpuList}>
                  {GPU_TIERS.map((item) => {
                    const active = pcProfile.gpuTier === item.tier;
                    return (
                      <Pressable
                        key={item.tier}
                        onPress={() => selectGpuTier(item.tier)}
                        style={[
                          styles.gpuRow,
                          active && { borderColor: colors.actionPrimaryBg },
                        ]}
                      >
                        <View style={{ flex: 1 }}>
                          <Text style={styles.gpuLabel}>{item.label}</Text>
                          <Text style={styles.gpuExamples}>{item.examples}</Text>
                        </View>
                        <View
                          style={[
                            styles.checkCircleSmall,
                            active
                              ? {
                                  backgroundColor: colors.actionPrimaryBg,
                                  borderColor: colors.actionPrimaryBg,
                                }
                              : { borderColor: colors.borderStrong },
                          ]}
                        >
                          {active && (
                            <Check
                              size={11}
                              color={colors.actionPrimaryText}
                              strokeWidth={2.8}
                            />
                          )}
                        </View>
                      </Pressable>
                    );
                  })}
                </View>
              </View>
            )}
          </View>
        </View>

        {/* Appearance / Themes */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Tema do aplicativo</Text>
          <View style={styles.themesList}>
            {THEME_LIST.map((theme) => {
              const selected = theme.id === themeId;
              return (
                <Pressable
                  key={theme.id}
                  onPress={() => {
                    Haptics.selectionAsync().catch(() => {});
                    setThemeId(theme.id);
                  }}
                  style={[
                    styles.themeCard,
                    selected && { borderColor: colors.actionPrimaryBg },
                  ]}
                >
                  <View
                    style={[
                      styles.previewBox,
                      {
                        backgroundColor: theme.bg,
                        borderColor: theme.borderStrong,
                      },
                    ]}
                  >
                    <View
                      style={[
                        styles.previewInner,
                        {
                          backgroundColor: theme.surface,
                          borderColor: theme.border,
                        },
                      ]}
                    >
                      <View
                        style={[
                          styles.previewBarPrimary,
                          { backgroundColor: theme.actionPrimaryBg },
                        ]}
                      />
                      <View style={styles.previewBottomRow}>
                        <View
                          style={[
                            styles.previewBarMuted,
                            { backgroundColor: theme.textMuted },
                          ]}
                        />
                        <View
                          style={[
                            styles.previewDotGreen,
                            { backgroundColor: theme.green },
                          ]}
                        />
                      </View>
                    </View>
                  </View>

                  <View style={styles.themeMeta}>
                    <Text style={styles.themeName}>{theme.name}</Text>
                    <Text style={styles.themeDesc}>{theme.description}</Text>
                  </View>

                  <View
                    style={[
                      styles.checkCircle,
                      selected
                        ? {
                            backgroundColor: colors.actionPrimaryBg,
                            borderColor: colors.actionPrimaryBg,
                          }
                        : { borderColor: colors.borderStrong },
                    ]}
                  >
                    {selected && (
                      <Check size={13} color={colors.actionPrimaryText} strokeWidth={2.8} />
                    )}
                  </View>
                </Pressable>
              );
            })}
          </View>
        </View>

        {/* Currency Preference */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Moeda de exibição</Text>
          <View style={styles.card}>
            <View style={styles.segmented}>
              <Pressable
                onPress={() => {
                  Haptics.selectionAsync().catch(() => {});
                  setCurrency('BRL');
                }}
                style={[styles.segBtn, currency === 'BRL' && styles.segBtnActive]}
              >
                <Text style={[styles.segText, currency === 'BRL' && styles.segTextActive]}>
                  Real (BRL)
                </Text>
              </Pressable>
              <Pressable
                onPress={() => {
                  Haptics.selectionAsync().catch(() => {});
                  setCurrency('USD');
                }}
                style={[styles.segBtn, currency === 'USD' && styles.segBtnActive]}
              >
                <Text style={[styles.segText, currency === 'USD' && styles.segTextActive]}>
                  Dólar (USD)
                </Text>
              </Pressable>
            </View>
            <Text style={styles.rateNote}>
              Cotação atual usada na conversão: 1 USD = R$ {usdToBrl.toFixed(2).replace('.', ',')}
            </Text>
          </View>
        </View>

        {/* Data Management */}
        {wishlist.length > 0 && (
          <View style={styles.section}>
            <Text style={styles.sectionTitle}>Dados salvos</Text>
            <Pressable onPress={handleClearAlerts} style={styles.dangerRow}>
              <View style={styles.dangerLeft}>
                <Trash2 size={16} color={colors.red} />
                <View>
                  <Text style={[styles.dangerTitle, { color: colors.red }]}>
                    Limpar alertas salvos
                  </Text>
                  <Text style={styles.dangerSub}>
                    {wishlist.length} jogo(s) monitorado(s) no aparelho
                  </Text>
                </View>
              </View>
            </Pressable>
          </View>
        )}

        {/* About */}
        <View style={styles.aboutBlock}>
          <Text style={styles.aboutTitle}>LootDeal 1.0</Text>
          <Text style={styles.aboutSub}>
            Dados de preços e jogos fornecidos por CheapShark API, Steam Store API e AwesomeAPI.
          </Text>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

const createStyles = (c: AppTheme) =>
  StyleSheet.create({
    safeArea: {
      flex: 1,
      backgroundColor: c.bg,
    },
    content: {
      paddingHorizontal: 16,
      paddingTop: 8,
      paddingBottom: 36,
      gap: 22,
    },
    header: {
      gap: 2,
    },
    title: {
      fontSize: 22,
      fontWeight: '700',
      color: c.textPrimary,
      letterSpacing: -0.4,
    },
    subtitle: {
      fontSize: 12,
      color: c.textMuted,
    },
    section: {
      gap: 10,
    },
    sectionTitle: {
      fontSize: 11,
      fontWeight: '600',
      textTransform: 'uppercase',
      letterSpacing: 0.8,
      color: c.textMuted,
    },
    card: {
      backgroundColor: c.surface,
      borderRadius: 16,
      borderWidth: 1,
      borderColor: c.border,
      padding: 14,
      gap: 12,
    },
    switchRow: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
      gap: 12,
    },
    switchLeft: {
      flex: 1,
      flexDirection: 'row',
      alignItems: 'center',
      gap: 12,
    },
    cardTitle: {
      fontSize: 14,
      fontWeight: '600',
      color: c.textPrimary,
    },
    cardSub: {
      fontSize: 11,
      color: c.textMuted,
      marginTop: 2,
    },
    pcConfigBody: {
      paddingTop: 12,
      borderTopWidth: 1,
      borderTopColor: c.borderSubtle,
      gap: 10,
    },
    subLabel: {
      fontSize: 11,
      fontWeight: '600',
      color: c.textSecondary,
    },
    presetsGrid: {
      gap: 8,
    },
    presetBtn: {
      paddingHorizontal: 12,
      paddingVertical: 10,
      borderRadius: 12,
      backgroundColor: c.bg,
      borderWidth: 1,
      borderColor: c.border,
    },
    presetBtnActive: {
      backgroundColor: c.actionPrimaryBg,
      borderColor: c.actionPrimaryBg,
    },
    presetTitle: {
      fontSize: 13,
      fontWeight: '600',
      color: c.textPrimary,
    },
    presetTitleActive: {
      color: c.actionPrimaryText,
    },
    presetSub: {
      fontSize: 11,
      color: c.textMuted,
      marginTop: 2,
    },
    presetSubActive: {
      color: c.actionPrimaryText,
      opacity: 0.78,
    },
    ramRow: {
      flexDirection: 'row',
      gap: 6,
    },
    ramChip: {
      flex: 1,
      paddingVertical: 8,
      borderRadius: 10,
      backgroundColor: c.bg,
      borderWidth: 1,
      borderColor: c.border,
      alignItems: 'center',
    },
    ramChipActive: {
      backgroundColor: c.actionPrimaryBg,
      borderColor: c.actionPrimaryBg,
    },
    ramText: {
      fontSize: 11,
      fontWeight: '600',
      color: c.textSecondary,
    },
    ramTextActive: {
      color: c.actionPrimaryText,
    },
    gpuList: {
      gap: 6,
    },
    gpuRow: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 10,
      paddingHorizontal: 12,
      paddingVertical: 9,
      borderRadius: 10,
      backgroundColor: c.bg,
      borderWidth: 1,
      borderColor: c.border,
    },
    gpuLabel: {
      fontSize: 12,
      fontWeight: '600',
      color: c.textPrimary,
    },
    gpuExamples: {
      fontSize: 11,
      color: c.textMuted,
      marginTop: 1,
    },
    checkCircleSmall: {
      width: 18,
      height: 18,
      borderRadius: 9,
      borderWidth: 1.5,
      alignItems: 'center',
      justifyContent: 'center',
    },
    themesList: {
      gap: 10,
    },
    themeCard: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 12,
      padding: 12,
      borderRadius: 16,
      backgroundColor: c.surface,
      borderWidth: 1.5,
      borderColor: c.border,
    },
    previewBox: {
      width: 54,
      height: 44,
      borderRadius: 10,
      borderWidth: 1,
      padding: 5,
      justifyContent: 'center',
    },
    previewInner: {
      flex: 1,
      borderRadius: 6,
      borderWidth: 1,
      padding: 5,
      justifyContent: 'space-between',
    },
    previewBarPrimary: {
      width: 24,
      height: 4,
      borderRadius: 2,
    },
    previewBottomRow: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
    },
    previewBarMuted: {
      width: 16,
      height: 3,
      borderRadius: 2,
      opacity: 0.7,
    },
    previewDotGreen: {
      width: 7,
      height: 7,
      borderRadius: 4,
    },
    themeMeta: {
      flex: 1,
      minWidth: 0,
    },
    themeName: {
      fontSize: 14,
      fontWeight: '600',
      color: c.textPrimary,
    },
    themeDesc: {
      fontSize: 12,
      color: c.textMuted,
      marginTop: 2,
    },
    checkCircle: {
      width: 22,
      height: 22,
      borderRadius: 11,
      borderWidth: 1.5,
      alignItems: 'center',
      justifyContent: 'center',
    },
    segmented: {
      flexDirection: 'row',
      backgroundColor: c.bg,
      borderRadius: 10,
      padding: 3,
      borderWidth: 1,
      borderColor: c.borderSubtle,
    },
    segBtn: {
      flex: 1,
      paddingVertical: 9,
      borderRadius: 8,
      alignItems: 'center',
    },
    segBtnActive: {
      backgroundColor: c.surfaceElevated,
    },
    segText: {
      fontSize: 12,
      fontWeight: '500',
      color: c.textMuted,
    },
    segTextActive: {
      color: c.textPrimary,
      fontWeight: '600',
    },
    rateNote: {
      fontSize: 11,
      color: c.textMuted,
    },
    dangerRow: {
      backgroundColor: c.surface,
      borderRadius: 16,
      borderWidth: 1,
      borderColor: c.border,
      padding: 14,
    },
    dangerLeft: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 12,
    },
    dangerTitle: {
      fontSize: 14,
      fontWeight: '600',
    },
    dangerSub: {
      fontSize: 12,
      color: c.textMuted,
      marginTop: 2,
    },
    aboutBlock: {
      paddingTop: 6,
      alignItems: 'center',
      gap: 4,
    },
    aboutTitle: {
      fontSize: 12,
      fontWeight: '600',
      color: c.textSecondary,
    },
    aboutSub: {
      fontSize: 11,
      color: c.textMuted,
      textAlign: 'center',
      lineHeight: 16,
      paddingHorizontal: 16,
    },
  });
