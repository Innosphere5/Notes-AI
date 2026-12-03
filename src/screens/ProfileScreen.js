import React, { useState } from 'react';
import {
  Alert,
  Image,
  ScrollView,
  StyleSheet,
  Switch,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { MaterialIcons } from '@expo/vector-icons';
import AppHeader from '../components/AppHeader';
import { useNotes } from '../context/NotesContext';
import { ASSETS } from '../data/mockNotes';
import { COLORS, FONTS, RADII, SHADOWS, SPACING, TYPOGRAPHY } from '../theme/tokens';

export default function ProfileScreen({ navigation }) {
  const {
    savedNotes,
    convertForm,
    quotaInfo,
    backendConnected,
    clearDeviceData,
  } = useNotes();
  const [autoSnapDefault, setAutoSnapDefault] = useState(true);
  const [printMarginGuides, setPrintMarginGuides] = useState(true);

  const handleEraseDeviceData = () => {
    Alert.alert(
      'Erase Device Data',
      'Delete all uploaded photos, notes, and topics stored for this device?',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Erase Everything',
          style: 'destructive',
          onPress: () => void clearDeviceData(),
        },
      ]
    );
  };

  return (
    <View style={styles.screen}>
      <AppHeader
        variant="tab"
        title="Profile"
        onProfilePress={() => {}}
      />

      <ScrollView
        style={styles.scroll}
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
      >
        {/* Teacher Identity Card */}
        <View style={[styles.profileCard, SHADOWS.card]}>
          <Image
            source={ASSETS.logoSource}
            style={styles.avatarLarge}
            resizeMode="contain"
          />
          <View style={styles.profileInfo}>
            <Text style={styles.teacherName}>{convertForm.teacher || 'Educator'}</Text>
            <Text style={styles.teacherRole}>
              Notes AI · {convertForm.classSemester || 'Notebook Register'}
            </Text>
            <View style={styles.verifiedBadge}>
              <MaterialIcons
                name="verified"
                size={14}
                color={COLORS.primaryContainer}
              />
              <Text style={styles.verifiedText}>Official Notes AI App</Text>
            </View>
          </View>
        </View>

        {/* Quick Stats */}
        <View style={styles.statsGrid}>
          <View style={[styles.statBox, SHADOWS.card]}>
            <Text style={styles.statValue}>{savedNotes.length}</Text>
            <Text style={styles.statLabel}>Registers Created</Text>
          </View>
          <View style={[styles.statBox, SHADOWS.card]}>
            <Text style={styles.statValue}>
              {quotaInfo
                ? `${quotaInfo.used ?? quotaInfo.conversions ?? 0}/${quotaInfo.limit ?? quotaInfo.max_conversions ?? 10}`
                : backendConnected
                ? '0/10'
                : 'Offline'}
            </Text>
            <Text style={styles.statLabel}>
              {quotaInfo
                ? `${quotaInfo.remaining ?? Math.max(0, (quotaInfo.limit ?? 10) - (quotaInfo.used ?? 0))} left · Max ${quotaInfo.max_photos_per_note ?? 10} pics/run`
                : backendConnected
                ? 'Conversions (10 max)'
                : 'Backend Status'}
            </Text>
          </View>
        </View>

        {/* Classroom Preferences */}
        <View style={[styles.prefsCard, SHADOWS.card]}>
          <Text style={styles.prefsTitle}>Scanner &amp; Sheet Defaults</Text>

          <View style={styles.prefRow}>
            <View style={styles.prefMeta}>
              <Text style={styles.prefLabel}>Auto-snap document edges</Text>
              <Text style={styles.prefSub}>
                Captures automatically when desk lighting is optimal
              </Text>
            </View>
            <Switch
              value={autoSnapDefault}
              onValueChange={setAutoSnapDefault}
              trackColor={{
                false: COLORS.outlineVariant,
                true: COLORS.primaryContainer,
              }}
              thumbColor={COLORS.surfaceContainerLowest}
            />
          </View>

          <View style={styles.divider} />

          <View style={styles.prefRow}>
            <View style={styles.prefMeta}>
              <Text style={styles.prefLabel}>Red register margin line</Text>
              <Text style={styles.prefSub}>
                Keep archival vertical margin on ruled A4 sheets
              </Text>
            </View>
            <Switch
              value={printMarginGuides}
              onValueChange={setPrintMarginGuides}
              trackColor={{
                false: COLORS.outlineVariant,
                true: COLORS.primaryContainer,
              }}
              thumbColor={COLORS.surfaceContainerLowest}
            />
          </View>
        </View>

        {/* Shortcut to Editor */}
        <TouchableOpacity
          activeOpacity={0.85}
          onPress={() => navigation.navigate('ConvertOptions')}
          style={[styles.shortcutCard, SHADOWS.card]}
        >
          <View style={styles.shortcutLeft}>
            <MaterialIcons
              name="tune"
              size={22}
              color={COLORS.primaryContainer}
            />
            <View>
              <Text style={styles.shortcutTitle}>
                Default Handwriting &amp; Ink Preset
              </Text>
              <Text style={styles.shortcutSub}>
                Kalam Script · Blue-black ink · Ruled Register
              </Text>
            </View>
          </View>
          <MaterialIcons
            name="chevron-right"
            size={22}
            color={COLORS.outline}
          />
        </TouchableOpacity>

        {/* Erase Device Data */}
        <TouchableOpacity
          activeOpacity={0.85}
          onPress={handleEraseDeviceData}
          style={[styles.shortcutCard, SHADOWS.card]}
        >
          <View style={styles.shortcutLeft}>
            <MaterialIcons
              name="delete-forever"
              size={22}
              color={COLORS.error}
            />
            <View>
              <Text style={[styles.shortcutTitle, { color: COLORS.error }]}>
                Erase Device Data
              </Text>
              <Text style={styles.shortcutSub}>
                Remove all stored notes, topics, and photos from Notes AI
              </Text>
            </View>
          </View>
          <MaterialIcons
            name="chevron-right"
            size={22}
            color={COLORS.error}
          />
        </TouchableOpacity>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: COLORS.canvasBg,
  },
  scroll: {
    flex: 1,
    backgroundColor: COLORS.surfaceTintOverlay,
  },
  scrollContent: {
    paddingHorizontal: SPACING.marginMobile,
    paddingTop: SPACING.md,
    paddingBottom: 32,
    gap: SPACING.md,
  },
  profileCard: {
    backgroundColor: COLORS.surfaceContainerLowest,
    borderRadius: RADII.lg,
    padding: SPACING.md,
    flexDirection: 'row',
    alignItems: 'center',
    gap: SPACING.md,
  },
  avatarLarge: {
    width: 64,
    height: 64,
    borderRadius: 32,
  },
  profileInfo: {
    flex: 1,
    minWidth: 0,
  },
  teacherName: {
    ...TYPOGRAPHY.headlineMd,
    color: COLORS.onSurface,
  },
  teacherRole: {
    ...TYPOGRAPHY.bodySm,
    color: COLORS.secondary,
    marginTop: 2,
  },
  verifiedBadge: {
    marginTop: 6,
    alignSelf: 'flex-start',
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    backgroundColor: COLORS.secondaryContainer,
    paddingHorizontal: 10,
    paddingVertical: 3,
    borderRadius: RADII.full,
  },
  verifiedText: {
    ...TYPOGRAPHY.caption,
    fontSize: 12,
    fontFamily: FONTS.semiBold,
    color: COLORS.primaryContainer,
  },
  statsGrid: {
    flexDirection: 'row',
    gap: SPACING.sm,
  },
  statBox: {
    flex: 1,
    backgroundColor: COLORS.surfaceContainerLowest,
    borderRadius: RADII.lg,
    padding: SPACING.md,
  },
  statValue: {
    ...TYPOGRAPHY.headlineMd,
    color: COLORS.primaryContainer,
  },
  statLabel: {
    ...TYPOGRAPHY.caption,
    fontSize: 13,
    color: COLORS.secondary,
    marginTop: 2,
  },
  prefsCard: {
    backgroundColor: COLORS.surfaceContainerLowest,
    borderRadius: RADII.lg,
    padding: SPACING.md,
  },
  prefsTitle: {
    ...TYPOGRAPHY.headlineSm,
    color: COLORS.onSurface,
    marginBottom: SPACING.sm,
  },
  prefRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 12,
    paddingVertical: 8,
  },
  prefMeta: {
    flex: 1,
  },
  prefLabel: {
    ...TYPOGRAPHY.labelMd,
    color: COLORS.onSurface,
  },
  prefSub: {
    ...TYPOGRAPHY.caption,
    fontSize: 13,
    color: COLORS.secondary,
    marginTop: 2,
  },
  divider: {
    height: StyleSheet.hairlineWidth,
    backgroundColor: COLORS.outlineVariant,
    marginVertical: 6,
  },
  shortcutCard: {
    backgroundColor: COLORS.surfaceContainerLowest,
    borderRadius: RADII.lg,
    padding: SPACING.md,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 12,
  },
  shortcutLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    flex: 1,
  },
  shortcutTitle: {
    ...TYPOGRAPHY.labelMd,
    color: COLORS.onSurface,
  },
  shortcutSub: {
    ...TYPOGRAPHY.caption,
    fontSize: 13,
    color: COLORS.secondary,
    marginTop: 2,
  },
});
