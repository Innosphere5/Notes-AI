import React, { useEffect, useRef, useState } from 'react';
import {
  Alert,
  Image,
  Modal,
  PanResponder,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { MaterialIcons } from '@expo/vector-icons';
import AppHeader from '../components/AppHeader';
import { MAX_PHOTOS_PER_BATCH, useNotes } from '../context/NotesContext';
import { COLORS, FONTS, RADII, SHADOWS, SPACING, TYPOGRAPHY } from '../theme/tokens';

function buildCornerResponder(corner, stageSizeRef, cropEnabledRef, setCropInsets) {
  return PanResponder.create({
    onStartShouldSetPanResponder: () => cropEnabledRef.current,
    onMoveShouldSetPanResponder: () => cropEnabledRef.current,
    onPanResponderMove: (_, gesture) => {
      const maxX = stageSizeRef.current.width * 0.32;
      const maxY = stageSizeRef.current.height * 0.32;
      setCropInsets((prev) => {
        const next = { ...prev };
        if (corner.includes('t')) {
          next.top = Math.max(10, Math.min(maxY, prev.top + gesture.dy * 0.25));
        }
        if (corner.includes('b')) {
          next.bottom = Math.max(
            10,
            Math.min(maxY, prev.bottom - gesture.dy * 0.25)
          );
        }
        if (corner.includes('l')) {
          next.left = Math.max(
            10,
            Math.min(maxX, prev.left + gesture.dx * 0.25)
          );
        }
        if (corner.includes('r')) {
          next.right = Math.max(
            10,
            Math.min(maxX, prev.right - gesture.dx * 0.25)
          );
        }
        return next;
      });
    },
  });
}

export default function PageReviewScreen({ navigation }) {
  const insets = useSafeAreaInsets();
  const {
    capturedPages,
    selectedPageIndex,
    setSelectedPageIndex,
    topicTitle,
    setTopicTitle,
    updateConvertField,
    rotateActivePage,
    moveCapturedPage,
    deleteActivePage,
    pickGalleryPhotos,
  } = useNotes();

  const [cropEnabled, setCropEnabled] = useState(true);
  const [cropInsets, setCropInsets] = useState({
    top: 22,
    bottom: 22,
    left: 22,
    right: 22,
  });
  const [topicModalVisible, setTopicModalVisible] = useState(false);
  const [draftTopic, setDraftTopic] = useState(topicTitle);

  const stageSizeRef = useRef({ width: 320, height: 384 });
  const [stageSize, setStageSize] = useState({ width: 0, height: 0 });
  const [imageError, setImageError] = useState(false);
  const cropEnabledRef = useRef(cropEnabled);

  useEffect(() => {
    cropEnabledRef.current = cropEnabled;
  }, [cropEnabled]);

  const [responders, setResponders] = useState({
    tl: { panHandlers: {} },
    tr: { panHandlers: {} },
    bl: { panHandlers: {} },
    br: { panHandlers: {} },
  });

  useEffect(() => {
    setResponders({
      tl: buildCornerResponder('tl', stageSizeRef, cropEnabledRef, setCropInsets),
      tr: buildCornerResponder('tr', stageSizeRef, cropEnabledRef, setCropInsets),
      bl: buildCornerResponder('bl', stageSizeRef, cropEnabledRef, setCropInsets),
      br: buildCornerResponder('br', stageSizeRef, cropEnabledRef, setCropInsets),
    });
  }, []);

  const activePage = capturedPages[selectedPageIndex] || capturedPages[0] || null;

  const handleDelete = () => {
    if (!activePage) return;
    Alert.alert(
      'Delete Photo',
      `Remove ${activePage.label} from this batch?`,
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Delete',
          style: 'destructive',
          onPress: () => deleteActivePage(),
        },
      ]
    );
  };

  const handleToggleCrop = () => {
    if (!cropEnabled) {
      setCropEnabled(true);
    } else {
      setCropInsets({ top: 22, bottom: 22, left: 22, right: 22 });
      setCropEnabled(false);
    }
  };

  const handleSaveTopic = () => {
    const cleaned = draftTopic.trim();
    setTopicTitle(cleaned);
    updateConvertField('topic', cleaned);
    setTopicModalVisible(false);
  };

  const handleAddMore = () => {
    if (capturedPages.length >= MAX_PHOTOS_PER_BATCH) {
      Alert.alert(
        'Page Limit Reached',
        `You can upload and convert up to ${MAX_PHOTOS_PER_BATCH} photos in one conversion.`
      );
      return;
    }
    Alert.alert('Add More Photos', 'Choose how to add textbook pages', [
      {
        text: 'Take Photo',
        onPress: () => navigation.navigate('Camera'),
      },
      {
        text: 'Choose from Gallery',
        onPress: () =>
          void pickGalleryPhotos({ append: true }).then((res) => {
            if (res?.capped) {
              Alert.alert(
                'Photo Limit Applied',
                `Kept up to ${MAX_PHOTOS_PER_BATCH} photos for this conversion.`
              );
            } else if (res?.reason === 'limit_reached') {
              Alert.alert('Page Limit Reached', res.message);
            }
          }),
      },
      { text: 'Cancel', style: 'cancel' },
    ]);
  };

  if (capturedPages.length === 0) {
    return (
      <View style={styles.screen}>
        <AppHeader
          variant="stack"
          title="Review Pages"
          onBack={() => navigation.goBack()}
          onProfilePress={() =>
            navigation.navigate('MainTabs', { screen: 'Profile' })
          }
        />
        <View style={styles.emptyContainer}>
          <MaterialIcons
            name="add-photo-alternate"
            size={48}
            color={COLORS.outline}
          />
          <Text style={styles.emptyTitle}>No photos selected yet</Text>
          <Text style={styles.emptySub}>
            Capture up to {MAX_PHOTOS_PER_BATCH} clear textbook pages or pick them from your gallery.
          </Text>
          <TouchableOpacity
            activeOpacity={0.88}
            onPress={() => navigation.navigate('Camera')}
            style={styles.emptyPrimaryBtn}
          >
            <Text style={styles.emptyPrimaryText}>Open Camera</Text>
          </TouchableOpacity>
          <TouchableOpacity
            activeOpacity={0.85}
            onPress={() => void pickGalleryPhotos({ append: false })}
            style={styles.emptySecondaryBtn}
          >
            <Text style={styles.emptySecondaryText}>Choose from Gallery</Text>
          </TouchableOpacity>
        </View>
      </View>
    );
  }

  return (
    <View style={styles.screen}>
      <AppHeader
        variant="stack"
        title="Review Pages"
        onBack={() => navigation.goBack()}
        onProfilePress={() =>
          navigation.navigate('MainTabs', { screen: 'Profile' })
        }
      />

      <ScrollView
        style={styles.scroll}
        contentContainerStyle={[
          styles.scrollContent,
          { paddingBottom: 108 + insets.bottom },
        ]}
        showsVerticalScrollIndicator={false}
      >
        {/* Sub-header Meta Banner */}
        <View style={styles.metaBanner}>
          <View style={styles.metaLeft}>
            <Text style={styles.metaHeading}>Review Pages</Text>
            <Text style={styles.metaSub}>
              {capturedPages.length} photo
              {capturedPages.length === 1 ? '' : 's'} queued for full OCR
              transcription
            </Text>
          </View>
          <View style={styles.batchPill}>
            <MaterialIcons
              name="auto-stories"
              size={16}
              color={COLORS.primaryContainer}
            />
            <Text style={styles.batchText}>
              {capturedPages.length} / {MAX_PHOTOS_PER_BATCH}
            </Text>
          </View>
        </View>

        {/* Quality Assurance Pill */}
        <View style={[styles.qualityCard, SHADOWS.card]}>
          <View style={styles.qualityIconCircle}>
            <MaterialIcons
              name="verified"
              size={16}
              color={COLORS.primaryContainer}
            />
          </View>
          <View style={styles.qualityTextRow}>
            <Text style={styles.qualityLabel} numberOfLines={1}>
              Preserves all text:{' '}
              <Text style={styles.qualityDetail}>Full verbatim extraction</Text>
            </Text>
            <Text style={styles.qualityScore}>
              {activePage?.qualityScore || 'Ready'}
            </Text>
          </View>
        </View>

        {/* Main Viewport: Real Captured Photo Preview */}
        <View
          style={[styles.previewStage, SHADOWS.card]}
          onLayout={(e) => {
            const { width, height } = e.nativeEvent.layout;
            stageSizeRef.current = { width, height };
            setStageSize({ width, height });
          }}
        >
          {activePage?.uri && !imageError ? (
            <Image
              key={activePage.uri}
              source={{ uri: activePage.uri }}
              onLoad={() => setImageError(false)}
              onError={() => setImageError(true)}
              style={[
                styles.previewImage,
                stageSize.width > 0
                  ? { width: stageSize.width, height: stageSize.height }
                  : null,
                activePage.rotation
                  ? { transform: [{ rotate: `${activePage.rotation}deg` }] }
                  : null,
              ]}
              resizeMode="contain"
            />
          ) : (
            <View style={styles.imageFallbackBox}>
              <MaterialIcons
                name="broken-image"
                size={36}
                color={COLORS.outline}
              />
              <Text style={styles.imageFallbackText}>
                Unable to preview {activePage?.ocrTitle || 'photo'}
              </Text>
            </View>
          )}

          {/* Active Crop Mask Area */}
          {cropEnabled && stageSize.width > 0 && (
            <View
              style={[
                styles.cropBox,
                {
                  top: cropInsets.top,
                  left: cropInsets.left,
                  width: Math.max(
                    80,
                    stageSize.width - cropInsets.left - cropInsets.right
                  ),
                  height: Math.max(
                    80,
                    stageSize.height - cropInsets.top - cropInsets.bottom
                  ),
                },
              ]}
            >
              <View style={styles.gridOverlay} pointerEvents="none">
                <View style={styles.gridRow}>
                  <View style={[styles.gridCell, styles.gridCellLight]} />
                  <View style={[styles.gridCell, styles.gridCellDim]} />
                  <View style={[styles.gridCell, styles.gridCellLight]} />
                </View>
                <View style={styles.gridRow}>
                  <View style={[styles.gridCell, styles.gridCellDim]} />
                  <View style={[styles.gridCell, styles.gridCellLight]} />
                  <View style={[styles.gridCell, styles.gridCellDim]} />
                </View>
                <View style={styles.gridRow}>
                  <View style={[styles.gridCell, styles.gridCellLight]} />
                  <View style={[styles.gridCell, styles.gridCellDim]} />
                  <View style={[styles.gridCell, styles.gridCellLight]} />
                </View>
              </View>

              <View
                {...responders.tl.panHandlers}
                style={[styles.cropHandle, styles.handleTL]}
              >
                <View style={styles.handleInnerDot} />
              </View>
              <View
                {...responders.tr.panHandlers}
                style={[styles.cropHandle, styles.handleTR]}
              >
                <View style={styles.handleInnerDot} />
              </View>
              <View
                {...responders.bl.panHandlers}
                style={[styles.cropHandle, styles.handleBL]}
              >
                <View style={styles.handleInnerDot} />
              </View>
              <View
                {...responders.br.panHandlers}
                style={[styles.cropHandle, styles.handleBR]}
              >
                <View style={styles.handleInnerDot} />
              </View>

              <View style={[styles.edgeGuideVertical, styles.edgeLeft]} />
              <View style={[styles.edgeGuideVertical, styles.edgeRight]} />
              <View style={[styles.edgeGuideHorizontal, styles.edgeTop]} />
              <View style={[styles.edgeGuideHorizontal, styles.edgeBottom]} />
            </View>
          )}

          {/* Active Indicator Pill */}
          <View style={styles.photoCounterPill}>
            <View style={styles.counterPulseDot} />
            <Text style={styles.photoCounterText}>
              Photo {selectedPageIndex + 1} of {capturedPages.length}
            </Text>
          </View>

          {/* Photo Metadata Toast */}
          <View style={[styles.ocrToast, SHADOWS.card]}>
            <MaterialIcons
              name="document-scanner"
              size={19}
              color={COLORS.primaryContainer}
            />
            <View style={styles.ocrTextCol}>
              <Text style={styles.ocrTitle} numberOfLines={1}>
                {activePage.ocrTitle}
              </Text>
              <Text style={styles.ocrMeta} numberOfLines={1}>
                {activePage.ocrMeta}
              </Text>
            </View>
          </View>
        </View>

        {/* Tools Action Row */}
        <View style={[styles.toolsRow, SHADOWS.card]}>
          <TouchableOpacity
            activeOpacity={0.75}
            onPress={handleToggleCrop}
            style={[styles.toolBtn, cropEnabled && styles.toolBtnActive]}
          >
            <MaterialIcons
              name="crop"
              size={22}
              color={COLORS.primaryContainer}
            />
            <Text style={styles.toolLabel}>Frame</Text>
          </TouchableOpacity>

          <TouchableOpacity
            activeOpacity={0.75}
            onPress={rotateActivePage}
            style={styles.toolBtn}
          >
            <MaterialIcons
              name="rotate-right"
              size={22}
              color={COLORS.primaryContainer}
            />
            <Text style={styles.toolLabel}>Rotate</Text>
          </TouchableOpacity>

          <TouchableOpacity
            activeOpacity={0.75}
            onPress={() => navigation.navigate('Camera')}
            style={styles.toolBtn}
          >
            <MaterialIcons
              name="flip-camera-ios"
              size={22}
              color={COLORS.primaryContainer}
            />
            <Text style={styles.toolLabel}>Add Snap</Text>
          </TouchableOpacity>

          <TouchableOpacity
            activeOpacity={0.75}
            onPress={handleDelete}
            style={styles.toolBtn}
          >
            <MaterialIcons
              name="delete-outline"
              size={22}
              color={COLORS.error}
            />
            <Text style={[styles.toolLabel, { color: COLORS.error }]}>
              Delete
            </Text>
          </TouchableOpacity>
        </View>

        {/* Strip Header, Topic Chip & Reorder Controls */}
        <View style={styles.stripHeader}>
          <TouchableOpacity
            activeOpacity={0.8}
            onPress={() => {
              setDraftTopic(topicTitle);
              setTopicModalVisible(true);
            }}
            style={[styles.topicChip, SHADOWS.card]}
          >
            <MaterialIcons
              name="bookmark"
              size={16}
              color={COLORS.primaryContainer}
            />
            <Text style={styles.topicText} numberOfLines={1}>
              Topic:{' '}
              <Text style={styles.topicValue}>
                {topicTitle.trim() || 'Set Topic'}
              </Text>
            </Text>
            <MaterialIcons
              name="edit"
              size={15}
              color={COLORS.secondary}
              style={{ marginLeft: 4 }}
            />
          </TouchableOpacity>

          <View style={styles.reorderButtons}>
            <TouchableOpacity
              disabled={selectedPageIndex === 0}
              onPress={() => moveCapturedPage(selectedPageIndex, -1)}
              style={[
                styles.reorderIconBtn,
                selectedPageIndex === 0 && { opacity: 0.35 },
              ]}
            >
              <MaterialIcons
                name="arrow-back"
                size={16}
                color={COLORS.primaryContainer}
              />
            </TouchableOpacity>
            <TouchableOpacity
              disabled={selectedPageIndex >= capturedPages.length - 1}
              onPress={() => moveCapturedPage(selectedPageIndex, 1)}
              style={[
                styles.reorderIconBtn,
                selectedPageIndex >= capturedPages.length - 1 && {
                  opacity: 0.35,
                },
              ]}
            >
              <MaterialIcons
                name="arrow-forward"
                size={16}
                color={COLORS.primaryContainer}
              />
            </TouchableOpacity>
          </View>
        </View>

        {/* Horizontal Thumbnail Strip */}
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.thumbStrip}
        >
          {capturedPages.map((page, idx) => {
            const isActive = idx === selectedPageIndex;
            return (
              <TouchableOpacity
                key={page.id}
                activeOpacity={0.85}
                onPress={() => {
                  setImageError(false);
                  setSelectedPageIndex(idx);
                }}
                style={[
                  styles.thumbCard,
                  SHADOWS.card,
                  isActive ? styles.thumbCardActive : styles.thumbCardInactive,
                ]}
              >
                <View style={styles.thumbInner}>
                  <Image
                    source={{ uri: page.thumbUri }}
                    style={[
                      styles.thumbImage,
                      { transform: [{ rotate: `${page.rotation || 0}deg` }] },
                    ]}
                    resizeMode="cover"
                  />
                  <View
                    style={[
                      styles.pageBadge,
                      {
                        backgroundColor: isActive
                          ? COLORS.primaryContainer
                          : 'rgba(22, 28, 39, 0.8)',
                      },
                    ]}
                  >
                    <Text style={styles.pageBadgeText}>{page.label}</Text>
                  </View>
                </View>
              </TouchableOpacity>
            );
          })}

          <TouchableOpacity
            activeOpacity={0.85}
            onPress={handleAddMore}
            style={[styles.addPhotoCard, SHADOWS.card]}
          >
            <View style={styles.addPhotoIconCircle}>
              <MaterialIcons
                name="add-a-photo"
                size={22}
                color={COLORS.primaryContainer}
              />
            </View>
            <Text style={styles.addPhotoLabel}>Add Photo</Text>
          </TouchableOpacity>
        </ScrollView>
      </ScrollView>

      {/* Persistent Bottom Action Bar */}
      <View
        style={[
          styles.bottomDock,
          SHADOWS.bottomDock,
          { paddingBottom: Math.max(insets.bottom, 12) },
        ]}
      >
        <TouchableOpacity
          activeOpacity={0.88}
          onPress={() => navigation.navigate('ConvertOptions')}
          style={styles.continueBtn}
        >
          <Text style={styles.continueBtnText}>
            Continue to convert options
          </Text>
          <MaterialIcons
            name="arrow-forward"
            size={20}
            color={COLORS.surfaceContainerLowest}
          />
        </TouchableOpacity>
      </View>

      {/* Edit Topic Modal */}
      <Modal
        visible={topicModalVisible}
        transparent
        animationType="fade"
        onRequestClose={() => setTopicModalVisible(false)}
      >
        <View style={styles.modalBackdrop}>
          <View style={[styles.modalCard, SHADOWS.viewport]}>
            <Text style={styles.modalTitle}>Edit Topic Title</Text>
            <Text style={styles.modalSubtitle}>
              This title groups the scanned pages and carries into your register
              header.
            </Text>
            <TextInput
              value={draftTopic}
              onChangeText={setDraftTopic}
              placeholder="e.g. Functions in C"
              placeholderTextColor={COLORS.outline}
              style={styles.modalInput}
              autoFocus
            />
            <View style={styles.modalActions}>
              <TouchableOpacity
                onPress={() => setTopicModalVisible(false)}
                style={styles.modalCancelBtn}
              >
                <Text style={styles.modalCancelText}>Cancel</Text>
              </TouchableOpacity>
              <TouchableOpacity
                onPress={handleSaveTopic}
                style={styles.modalSaveBtn}
              >
                <Text style={styles.modalSaveText}>Save Topic</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: COLORS.canvasBg,
  },
  emptyContainer: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 32,
    gap: 10,
  },
  emptyTitle: {
    ...TYPOGRAPHY.headlineSm,
    color: COLORS.onSurface,
  },
  emptySub: {
    ...TYPOGRAPHY.bodySm,
    color: COLORS.secondary,
    textAlign: 'center',
    marginBottom: 8,
  },
  emptyPrimaryBtn: {
    width: '100%',
    height: 48,
    borderRadius: RADII.btn,
    backgroundColor: COLORS.primaryContainer,
    alignItems: 'center',
    justifyContent: 'center',
  },
  emptyPrimaryText: {
    ...TYPOGRAPHY.labelMd,
    color: COLORS.onPrimary,
  },
  emptySecondaryBtn: {
    width: '100%',
    height: 48,
    borderRadius: RADII.btn,
    backgroundColor: COLORS.secondaryContainer,
    alignItems: 'center',
    justifyContent: 'center',
  },
  emptySecondaryText: {
    ...TYPOGRAPHY.labelMd,
    color: COLORS.onSecondaryFixed,
  },
  scroll: {
    flex: 1,
    backgroundColor: COLORS.surfaceTintOverlay,
  },
  scrollContent: {
    paddingHorizontal: SPACING.marginMobile,
    paddingTop: SPACING.sm,
  },
  metaBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: SPACING.sm,
  },
  metaLeft: {
    flex: 1,
    minWidth: 0,
  },
  metaHeading: {
    ...TYPOGRAPHY.headlineSm,
    color: COLORS.onSurface,
  },
  metaSub: {
    ...TYPOGRAPHY.caption,
    fontSize: 13,
    color: COLORS.secondary,
  },
  batchPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    backgroundColor: COLORS.surfaceContainer,
    paddingHorizontal: 12,
    paddingVertical: 5,
    borderRadius: RADII.full,
  },
  batchText: {
    ...TYPOGRAPHY.labelSm,
    fontSize: 13,
    color: COLORS.primaryContainer,
  },
  qualityCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    backgroundColor: COLORS.surfaceContainerLowest,
    paddingHorizontal: SPACING.md,
    paddingVertical: 10,
    borderRadius: RADII.lg,
    marginBottom: SPACING.md,
  },
  qualityIconCircle: {
    width: 26,
    height: 26,
    borderRadius: 13,
    backgroundColor: COLORS.secondaryContainer,
    alignItems: 'center',
    justifyContent: 'center',
  },
  qualityTextRow: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
  },
  qualityLabel: {
    ...TYPOGRAPHY.labelSm,
    fontSize: 13,
    color: COLORS.onSurface,
    flex: 1,
  },
  qualityDetail: {
    fontFamily: FONTS.regular,
    color: COLORS.secondary,
  },
  qualityScore: {
    ...TYPOGRAPHY.caption,
    fontSize: 13,
    fontFamily: FONTS.medium,
    color: COLORS.primaryContainer,
  },
  previewStage: {
    width: '100%',
    aspectRatio: 3 / 3.6,
    borderRadius: RADII.lg,
    backgroundColor: '#E9EEF8',
    overflow: 'hidden',
    position: 'relative',
    alignItems: 'center',
    justifyContent: 'center',
  },
  previewImage: {
    width: '100%',
    height: '100%',
  },
  imageFallbackBox: {
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    padding: 24,
  },
  imageFallbackText: {
    ...TYPOGRAPHY.bodySm,
    color: COLORS.secondary,
    textAlign: 'center',
  },
  cropBox: {
    position: 'absolute',
    borderRadius: RADII.md,
    borderWidth: 1.5,
    borderColor: 'rgba(43, 74, 139, 0.75)',
  },
  gridOverlay: {
    flex: 1,
    opacity: 0.25,
    borderRadius: RADII.md,
    overflow: 'hidden',
  },
  gridRow: {
    flex: 1,
    flexDirection: 'row',
  },
  gridCell: {
    flex: 1,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: 'rgba(255, 255, 255, 0.35)',
  },
  gridCellLight: {
    backgroundColor: 'rgba(255, 255, 255, 0.1)',
  },
  gridCellDim: {
    backgroundColor: 'rgba(255, 255, 255, 0.04)',
  },
  cropHandle: {
    position: 'absolute',
    width: 28,
    height: 28,
    borderRadius: 14,
    backgroundColor: COLORS.primaryContainer,
    alignItems: 'center',
    justifyContent: 'center',
    ...SHADOWS.card,
  },
  handleTL: { top: -14, left: -14 },
  handleTR: { top: -14, right: -14 },
  handleBL: { bottom: -14, left: -14 },
  handleBR: { bottom: -14, right: -14 },
  handleInnerDot: {
    width: 10,
    height: 10,
    borderRadius: 5,
    backgroundColor: COLORS.surfaceContainerLowest,
  },
  edgeGuideVertical: {
    position: 'absolute',
    top: '50%',
    marginTop: -10,
    width: 10,
    height: 20,
    borderRadius: 5,
    backgroundColor: 'rgba(43, 74, 139, 0.8)',
  },
  edgeLeft: { left: -5 },
  edgeRight: { right: -5 },
  edgeGuideHorizontal: {
    position: 'absolute',
    left: '50%',
    marginLeft: -10,
    width: 20,
    height: 10,
    borderRadius: 5,
    backgroundColor: 'rgba(43, 74, 139, 0.8)',
  },
  edgeTop: { top: -5 },
  edgeBottom: { bottom: -5 },
  photoCounterPill: {
    position: 'absolute',
    top: 12,
    left: 12,
    backgroundColor: 'rgba(22, 28, 39, 0.86)',
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: RADII.full,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  counterPulseDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: COLORS.primaryFixed,
  },
  photoCounterText: {
    ...TYPOGRAPHY.labelSm,
    fontSize: 13,
    color: COLORS.surfaceContainerLowest,
  },
  ocrToast: {
    position: 'absolute',
    bottom: 12,
    left: 12,
    right: 12,
    backgroundColor: 'rgba(255, 255, 255, 0.95)',
    paddingHorizontal: 12,
    paddingVertical: 9,
    borderRadius: RADII.md,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  ocrTextCol: {
    flex: 1,
    minWidth: 0,
  },
  ocrTitle: {
    ...TYPOGRAPHY.labelSm,
    fontSize: 13,
    color: COLORS.onSurface,
  },
  ocrMeta: {
    ...TYPOGRAPHY.caption,
    fontSize: 12,
    color: COLORS.secondary,
  },
  toolsRow: {
    marginTop: SPACING.sm,
    backgroundColor: COLORS.surfaceContainerLowest,
    padding: 6,
    borderRadius: RADII.lg,
    flexDirection: 'row',
    gap: 4,
  },
  toolBtn: {
    flex: 1,
    paddingVertical: 10,
    borderRadius: RADII.md,
    alignItems: 'center',
    justifyContent: 'center',
  },
  toolBtnActive: {
    backgroundColor: COLORS.surfaceContainerLow,
  },
  toolLabel: {
    ...TYPOGRAPHY.labelSm,
    fontSize: 13,
    color: COLORS.onSurface,
    marginTop: 4,
  },
  stripHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: SPACING.lg,
    marginBottom: SPACING.sm,
    gap: 8,
  },
  topicChip: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    backgroundColor: COLORS.surfaceContainerLowest,
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: RADII.full,
  },
  topicText: {
    ...TYPOGRAPHY.labelSm,
    fontSize: 13,
    color: COLORS.onSurface,
    flexShrink: 1,
  },
  topicValue: {
    fontFamily: FONTS.semiBold,
    color: COLORS.primaryContainer,
  },
  reorderButtons: {
    flexDirection: 'row',
    gap: 6,
  },
  reorderIconBtn: {
    width: 34,
    height: 34,
    borderRadius: 17,
    backgroundColor: COLORS.surfaceContainerLowest,
    alignItems: 'center',
    justifyContent: 'center',
    ...SHADOWS.card,
  },
  thumbStrip: {
    gap: SPACING.sm,
    paddingVertical: 4,
  },
  thumbCard: {
    width: 92,
    height: 124,
    borderRadius: RADII.lg,
    backgroundColor: COLORS.surfaceContainerLowest,
    padding: 4,
  },
  thumbCardActive: {
    borderWidth: 2,
    borderColor: COLORS.primaryContainer,
    opacity: 1,
  },
  thumbCardInactive: {
    opacity: 0.9,
  },
  thumbInner: {
    flex: 1,
    borderRadius: RADII.md,
    overflow: 'hidden',
    backgroundColor: COLORS.surfaceContainer,
    position: 'relative',
  },
  thumbImage: {
    width: '100%',
    height: '100%',
  },
  pageBadge: {
    position: 'absolute',
    bottom: 4,
    left: 4,
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 4,
  },
  pageBadgeText: {
    fontFamily: FONTS.medium,
    fontSize: 12,
    color: COLORS.surfaceContainerLowest,
  },
  addPhotoCard: {
    width: 92,
    height: 124,
    borderRadius: RADII.lg,
    backgroundColor: COLORS.surfaceContainerLowest,
    padding: 8,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
  },
  addPhotoIconCircle: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: COLORS.secondaryContainer,
    alignItems: 'center',
    justifyContent: 'center',
  },
  addPhotoLabel: {
    ...TYPOGRAPHY.labelSm,
    fontSize: 13,
    color: COLORS.primaryContainer,
    textAlign: 'center',
  },
  bottomDock: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    backgroundColor: COLORS.surfaceContainerLowest,
    paddingHorizontal: SPACING.marginMobile,
    paddingTop: 12,
  },
  continueBtn: {
    width: '100%',
    height: 52,
    backgroundColor: COLORS.primaryContainer,
    borderRadius: RADII.btn,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
  },
  continueBtnText: {
    ...TYPOGRAPHY.labelLg,
    color: COLORS.surfaceContainerLowest,
  },
  modalBackdrop: {
    flex: 1,
    backgroundColor: 'rgba(22, 28, 39, 0.5)',
    justifyContent: 'center',
    paddingHorizontal: SPACING.marginMobile,
  },
  modalCard: {
    backgroundColor: COLORS.surfaceContainerLowest,
    borderRadius: RADII.xl,
    padding: SPACING.lg,
  },
  modalTitle: {
    ...TYPOGRAPHY.headlineSm,
    color: COLORS.onSurface,
    marginBottom: 4,
  },
  modalSubtitle: {
    ...TYPOGRAPHY.bodySm,
    color: COLORS.secondary,
    marginBottom: SPACING.md,
  },
  modalInput: {
    height: 48,
    borderRadius: RADII.md,
    backgroundColor: COLORS.surfaceContainerLow,
    paddingHorizontal: 14,
    ...TYPOGRAPHY.bodyMd,
    color: COLORS.onSurface,
    marginBottom: SPACING.md,
  },
  modalActions: {
    flexDirection: 'row',
    justifyContent: 'flex-end',
    gap: 10,
  },
  modalCancelBtn: {
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderRadius: RADII.md,
  },
  modalCancelText: {
    ...TYPOGRAPHY.labelMd,
    color: COLORS.secondary,
  },
  modalSaveBtn: {
    paddingHorizontal: 18,
    paddingVertical: 10,
    borderRadius: RADII.md,
    backgroundColor: COLORS.primaryContainer,
  },
  modalSaveText: {
    ...TYPOGRAPHY.labelMd,
    color: COLORS.onPrimary,
  },
});
