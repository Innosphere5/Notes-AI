import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { COLORS, FONTS, RADII, SHADOWS } from '../theme/tokens';

export default function NoteThumbnailPreview({
  lines = ['#include <stdio>', 'void calcSum()'],
  pageRange = 'p. 1-4',
  hasRedMargin = false,
  inkColor = COLORS.primary,
}) {
  return (
    <View style={[styles.card, SHADOWS.card]}>
      {hasRedMargin && <View style={styles.redMargin} />}

      <View style={styles.ruledLinesOverlay}>
        <View style={styles.ruledLine} />
        <View style={styles.ruledLine} />
        <View style={styles.ruledLine} />
        <View style={styles.ruledLine} />
        <View style={styles.ruledLine} />
      </View>

      <View style={[styles.textContainer, hasRedMargin && styles.textWithMargin]}>
        <Text
          style={[styles.linePrimary, { color: inkColor }]}
          numberOfLines={1}
        >
          {lines[0]}
        </Text>
        <Text
          style={[styles.lineSecondary, { color: inkColor }]}
          numberOfLines={1}
        >
          {lines[1]}
        </Text>
        <View style={[styles.inkStroke, { backgroundColor: inkColor }]} />
      </View>

      <Text style={styles.pageRange}>{pageRange}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    width: 56,
    height: 72,
    backgroundColor: COLORS.surfaceBright,
    borderRadius: RADII.md,
    paddingVertical: 6,
    paddingHorizontal: 8,
    justifyContent: 'space-between',
    overflow: 'hidden',
    position: 'relative',
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: 'rgba(196, 198, 210, 0.45)',
  },
  redMargin: {
    position: 'absolute',
    left: 10,
    top: 0,
    bottom: 0,
    width: 1.5,
    backgroundColor: 'rgba(186, 26, 26, 0.4)',
  },
  ruledLinesOverlay: {
    ...StyleSheet.absoluteFillObject,
    justifyContent: 'space-around',
    paddingVertical: 8,
    paddingHorizontal: 4,
    opacity: 0.42,
  },
  ruledLine: {
    width: '100%',
    height: 1,
    backgroundColor: COLORS.primaryFixedDim,
  },
  textContainer: {
    zIndex: 2,
    gap: 2,
  },
  textWithMargin: {
    paddingLeft: 6,
  },
  linePrimary: {
    fontFamily: FONTS.bold,
    fontSize: 8,
    lineHeight: 10,
    letterSpacing: -0.2,
  },
  lineSecondary: {
    fontFamily: FONTS.regular,
    fontSize: 7,
    lineHeight: 9,
    opacity: 0.8,
  },
  inkStroke: {
    width: 26,
    height: 2,
    borderRadius: 2,
    opacity: 0.7,
    marginTop: 2,
  },
  pageRange: {
    zIndex: 2,
    fontFamily: FONTS.medium,
    fontSize: 9,
    color: COLORS.secondary,
  },
});
