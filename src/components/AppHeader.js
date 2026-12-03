import React from 'react';
import {
  Image,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { MaterialIcons } from '@expo/vector-icons';
import { ASSETS } from '../data/mockNotes';
import { COLORS, RADII, SHADOWS, SPACING, TYPOGRAPHY } from '../theme/tokens';

export default function AppHeader({
  title,
  variant = 'stack', // 'dashboard' | 'tab' | 'stack'
  onBack,
  onProfilePress,
}) {
  const insets = useSafeAreaInsets();
  const isDashboard = variant === 'dashboard';
  const isTab = variant === 'tab' || isDashboard;

  return (
    <View
      style={[
        styles.wrapper,
        { paddingTop: insets.top },
        SHADOWS.header,
      ]}
    >
      <View style={styles.inner}>
        <View style={styles.leftRow}>
          {!isTab && (
            <TouchableOpacity
              accessibilityLabel="Go back"
              activeOpacity={0.7}
              onPress={onBack}
              style={styles.backButton}
            >
              <MaterialIcons
                name="arrow-back"
                size={24}
                color={COLORS.onSurface}
              />
            </TouchableOpacity>
          )}

          {isDashboard ? (
            <Image
              source={ASSETS.headerBannerSource}
              style={styles.dashboardBanner}
              resizeMode="contain"
            />
          ) : (
            <>
              <Image
                source={ASSETS.logoSource}
                style={isTab ? styles.tabLogo : styles.stackLogo}
                resizeMode="contain"
              />

              {isTab ? (
                <View style={styles.tabTitleGroup}>
                  <Text style={styles.brandSubtitle}>Notes AI</Text>
                  <Text style={styles.screenTitleTab}>{title}</Text>
                </View>
              ) : (
                <Text style={styles.screenTitleStack} numberOfLines={1}>
                  {title}
                </Text>
              )}
            </>
          )}
        </View>

        <TouchableOpacity
          accessibilityLabel="Teacher profile"
          activeOpacity={0.75}
          onPress={onProfilePress}
          style={isTab ? styles.avatarButtonTab : styles.avatarButtonStack}
        >
          <Image
            source={{ uri: ASSETS.profileUri }}
            style={styles.avatarImage}
          />
        </TouchableOpacity>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  wrapper: {
    backgroundColor: 'rgba(255, 255, 255, 0.96)',
    zIndex: 50,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: 'rgba(196, 198, 210, 0.45)',
  },
  inner: {
    height: 66,
    paddingHorizontal: SPACING.marginMobile,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  leftRow: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
    minWidth: 0,
  },
  backButton: {
    width: 44,
    height: 44,
    marginLeft: -8,
    marginRight: 2,
    borderRadius: RADII.md,
    alignItems: 'center',
    justifyContent: 'center',
  },
  dashboardBanner: {
    width: 148,
    height: 44,
  },
  tabLogo: {
    width: 32,
    height: 32,
    marginRight: SPACING.sm,
  },
  stackLogo: {
    width: 30,
    height: 30,
    marginRight: SPACING.sm,
  },
  tabTitleGroup: {
    justifyContent: 'center',
  },
  brandSubtitle: {
    ...TYPOGRAPHY.labelMd,
    color: COLORS.primaryContainer,
    lineHeight: 15,
  },
  screenTitleTab: {
    ...TYPOGRAPHY.headlineSm,
    color: COLORS.onSurface,
    lineHeight: 22,
  },
  screenTitleStack: {
    ...TYPOGRAPHY.headlineSm,
    color: COLORS.onSurface,
    flexShrink: 1,
  },
  avatarButtonTab: {
    width: 44,
    height: 44,
    borderRadius: RADII.full,
    alignItems: 'center',
    justifyContent: 'center',
  },
  avatarButtonStack: {
    width: 36,
    height: 36,
    borderRadius: RADII.full,
    alignItems: 'center',
    justifyContent: 'center',
  },
  avatarImage: {
    width: 32,
    height: 32,
    borderRadius: 16,
  },
});
