import React, { useEffect, useRef, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  Animated,
  Image,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { CameraView, useCameraPermissions } from 'expo-camera';
import { MaterialIcons } from '@expo/vector-icons';
import AppHeader from '../components/AppHeader';
import { MAX_PHOTOS_PER_BATCH, useNotes } from '../context/NotesContext';
import { COLORS, FONTS, RADII, SHADOWS, SPACING, TYPOGRAPHY } from '../theme/tokens';

export default function CameraScreen({ navigation }) {
  const insets = useSafeAreaInsets();
  const {
    capturedPages,
    addCapturedPhoto,
    pickGalleryPhotos,
    topicTitle,
    convertForm,
  } = useNotes();

  const [permission, requestPermission] = useCameraPermissions();
  const cameraRef = useRef(null);

  const [cameraReady, setCameraReady] = useState(false);
  const [capturing, setCapturing] = useState(false);
  const [isFlashOn, setIsFlashOn] = useState(false);
  const [isAutoOn, setIsAutoOn] = useState(true);

  const [flashAnim] = useState(() => new Animated.Value(0));
  const [bracketScaleAnim] = useState(() => new Animated.Value(1));
  const [pulseAnim] = useState(() => new Animated.Value(1));

  useEffect(() => {
    const loop = Animated.loop(
      Animated.sequence([
        Animated.timing(pulseAnim, {
          toValue: 0.6,
          duration: 950,
          useNativeDriver: true,
        }),
        Animated.timing(pulseAnim, {
          toValue: 1,
          duration: 950,
          useNativeDriver: true,
        }),
      ])
    );
    loop.start();
    return () => loop.stop();
  }, [pulseAnim]);

  const triggerCaptureVisual = () => {
    Animated.parallel([
      Animated.sequence([
        Animated.timing(flashAnim, {
          toValue: 0.85,
          duration: 60,
          useNativeDriver: true,
        }),
        Animated.timing(flashAnim, {
          toValue: 0,
          duration: 160,
          useNativeDriver: true,
        }),
      ]),
      Animated.sequence([
        Animated.timing(bracketScaleAnim, {
          toValue: 0.95,
          duration: 80,
          useNativeDriver: true,
        }),
        Animated.timing(bracketScaleAnim, {
          toValue: 1,
          duration: 140,
          useNativeDriver: true,
        }),
      ]),
    ]).start();
  };

  const handleShutterPress = async () => {
    if (capturing) return;
    if (capturedPages.length >= MAX_PHOTOS_PER_BATCH) {
      Alert.alert(
        'Page Limit Reached',
        `You can upload and convert up to ${MAX_PHOTOS_PER_BATCH} photos in one conversion.`
      );
      return;
    }
    if (!cameraRef.current || !cameraReady) {
      Alert.alert(
        'Camera Not Ready',
        'Wait for the camera preview to initialize or choose photos from Gallery.'
      );
      return;
    }

    setCapturing(true);
    try {
      const photo = await cameraRef.current.takePictureAsync({
        quality: 0.88,
        exif: true,
      });
      if (photo?.uri) {
        triggerCaptureVisual();
        addCapturedPhoto({
          uri: photo.uri,
          width: photo.width ?? null,
          height: photo.height ?? null,
          mimeType: 'image/jpeg',
        });
      }
    } catch (err) {
      Alert.alert(
        'Capture Failed',
        err?.message || 'Unable to take photo. Try choosing photos from Gallery.'
      );
    } finally {
      setCapturing(false);
    }
  };

  const handlePickFromGallery = async () => {
    const res = await pickGalleryPhotos({ append: capturedPages.length > 0 });
    if (res.picked) {
      if (res.capped) {
        Alert.alert(
          'Photo Limit Applied',
          `Only the first ${MAX_PHOTOS_PER_BATCH} photos were added (maximum ${MAX_PHOTOS_PER_BATCH} per conversion).`
        );
      }
      navigation.navigate('PageReview');
    } else if (res.reason === 'limit_reached') {
      Alert.alert('Page Limit Reached', res.message);
    } else if (res.reason === 'permission_denied') {
      Alert.alert(
        'Photo Permission Required',
        'Please allow photo library access to import textbook pages.'
      );
    }
  };

  const latestThumb =
    capturedPages.length > 0
      ? capturedPages[capturedPages.length - 1]?.thumbUri
      : null;

  const destinationLabel =
    [convertForm.subject.trim(), topicTitle.trim()]
      .filter(Boolean)
      .join(' · ') || 'New Notebook Batch';

  return (
    <View style={styles.screen}>
      <AppHeader
        variant="stack"
        title="Document Scanner"
        onBack={() => navigation.goBack()}
        onProfilePress={() =>
          navigation.navigate('MainTabs', { screen: 'Profile' })
        }
      />

      <View
        style={[
          styles.mainArea,
          { paddingBottom: Math.max(insets.bottom, 12) },
        ]}
      >
        <View style={[styles.viewport, SHADOWS.viewport]}>
          {/* Live Camera Feed or Permission Gate */}
          {!permission ? (
            <View style={styles.permissionBox}>
              <ActivityIndicator size="large" color={COLORS.primaryFixed} />
              <Text style={styles.permissionSub}>Checking camera access...</Text>
            </View>
          ) : !permission.granted ? (
            <View style={styles.permissionBox}>
              <View style={styles.permissionIconCircle}>
                <MaterialIcons
                  name="photo-camera"
                  size={34}
                  color={COLORS.primaryFixed}
                />
              </View>
              <Text style={styles.permissionTitle}>
                Camera Access Needed
              </Text>
              <Text style={styles.permissionSub}>
                Allow camera access to photograph up to {MAX_PHOTOS_PER_BATCH} textbook pages, or choose
                existing photos from your gallery.
              </Text>
              <TouchableOpacity
                activeOpacity={0.85}
                onPress={requestPermission}
                style={styles.permissionBtn}
              >
                <Text style={styles.permissionBtnText}>Allow Camera</Text>
              </TouchableOpacity>
              <TouchableOpacity
                activeOpacity={0.85}
                onPress={handlePickFromGallery}
                style={styles.galleryFallbackBtn}
              >
                <MaterialIcons
                  name="photo-library"
                  size={18}
                  color={COLORS.surfaceContainerLowest}
                />
                <Text style={styles.galleryFallbackText}>
                  Choose from Gallery
                </Text>
              </TouchableOpacity>
            </View>
          ) : (
            <CameraView
              ref={cameraRef}
              style={StyleSheet.absoluteFill}
              facing="back"
              enableTorch={isFlashOn}
              onCameraReady={() => setCameraReady(true)}
            />
          )}

          {/* Top & Bottom Dark Gradient Overlays */}
          <View style={styles.topGradient} pointerEvents="none" />
          <View style={styles.bottomGradient} pointerEvents="none" />

          {/* Edge Detection Bracket HUD */}
          {permission?.granted && (
            <View style={styles.hudWrapper} pointerEvents="none">
              <Animated.View
                style={[
                  styles.bracketBox,
                  { transform: [{ scale: bracketScaleAnim }] },
                ]}
              >
                <View style={styles.bracketGlowArea} />

                <View style={[styles.corner, styles.cornerTL]}>
                  <View style={styles.barHorizontal} />
                  <View style={[styles.barVertical, { left: 0 }]} />
                </View>
                <View style={[styles.corner, styles.cornerTR]}>
                  <View style={styles.barHorizontal} />
                  <View style={[styles.barVertical, { right: 0 }]} />
                </View>
                <View style={[styles.corner, styles.cornerBL]}>
                  <View style={[styles.barVertical, { left: 0 }]} />
                  <View style={[styles.barHorizontal, { bottom: 0 }]} />
                </View>
                <View style={[styles.corner, styles.cornerBR]}>
                  <View style={[styles.barVertical, { right: 0 }]} />
                  <View style={[styles.barHorizontal, { bottom: 0 }]} />
                </View>

                <View style={styles.detectedTag}>
                  <MaterialIcons
                    name="menu-book"
                    size={13}
                    color={COLORS.tertiaryFixed}
                  />
                  <Text style={styles.detectedTagText}>A4 Page Frame</Text>
                </View>
              </Animated.View>
            </View>
          )}

          {/* Viewfinder Top Bar */}
          <View style={styles.topControls}>
            <View style={styles.topActionRow}>
              <TouchableOpacity
                accessibilityLabel="Close Camera"
                activeOpacity={0.75}
                onPress={() => navigation.goBack()}
                style={styles.roundIconBtn}
              >
                <MaterialIcons
                  name="close"
                  size={24}
                  color={COLORS.surfaceContainerLowest}
                />
              </TouchableOpacity>

              <View style={styles.destinationPill}>
                <MaterialIcons
                  name="folder-open"
                  size={15}
                  color={COLORS.primaryFixedDim}
                />
                <Text style={styles.destinationText} numberOfLines={1}>
                  {destinationLabel}
                </Text>
              </View>

              <TouchableOpacity
                accessibilityLabel="Toggle Flashlight"
                activeOpacity={0.75}
                onPress={() => setIsFlashOn((prev) => !prev)}
                style={styles.roundIconBtn}
              >
                <MaterialIcons
                  name={isFlashOn ? 'flash-on' : 'flash-off'}
                  size={22}
                  color={
                    isFlashOn
                      ? COLORS.tertiaryFixed
                      : COLORS.surfaceContainerLowest
                  }
                />
              </TouchableOpacity>
            </View>

            <View style={styles.hintRow}>
              <View style={styles.lightingIndicator}>
                <View style={styles.greenDotSmall} />
                <Text style={styles.lightingText}>
                  {capturedPages.length === 0
                    ? `Snap up to ${MAX_PHOTOS_PER_BATCH} clear pages`
                    : `${capturedPages.length} / ${MAX_PHOTOS_PER_BATCH} photo${
                        capturedPages.length === 1 ? '' : 's'
                      } ready`}
                </Text>
              </View>

              <TouchableOpacity
                activeOpacity={0.8}
                onPress={() => setIsAutoOn((prev) => !prev)}
                style={styles.autoTogglePill}
              >
                <Text style={styles.autoToggleText}>Grid</Text>
                <View
                  style={[
                    styles.toggleTrack,
                    {
                      backgroundColor: isAutoOn
                        ? COLORS.primaryContainer
                        : 'rgba(221, 226, 243, 0.35)',
                    },
                  ]}
                >
                  <View
                    style={[
                      styles.toggleThumb,
                      { transform: [{ translateX: isAutoOn ? 12 : 0 }] },
                    ]}
                  />
                </View>
              </TouchableOpacity>
            </View>
          </View>

          {/* Bottom Guidance & Capture Command Bar */}
          <View style={styles.bottomSection}>
            <Animated.View
              style={[styles.guidanceWrapper, { opacity: pulseAnim }]}
              pointerEvents="none"
            >
              <View style={styles.guidancePill}>
                <View style={styles.greenDotLarge} />
                <Text style={styles.guidanceText}>
                  Align full page inside frame. Keep text sharp.
                </Text>
              </View>
            </Animated.View>

            <View style={styles.commandBar}>
              {/* Left: Real Thumbnail Stack or Gallery Picker */}
              <View style={styles.commandSideLeft}>
                {latestThumb ? (
                  <TouchableOpacity
                    accessibilityLabel={`View ${capturedPages.length} Captured Pages`}
                    activeOpacity={0.85}
                    onPress={() => navigation.navigate('PageReview')}
                    style={styles.thumbStackBtn}
                  >
                    <Image
                      source={{ uri: latestThumb }}
                      style={styles.thumbStackImage}
                    />
                    <View style={styles.thumbBadge}>
                      <Text style={styles.thumbBadgeText}>
                        {capturedPages.length}
                      </Text>
                    </View>
                  </TouchableOpacity>
                ) : (
                  <TouchableOpacity
                    accessibilityLabel="Choose from gallery"
                    activeOpacity={0.85}
                    onPress={handlePickFromGallery}
                    style={styles.galleryMiniBtn}
                  >
                    <MaterialIcons
                      name="photo-library"
                      size={22}
                      color={COLORS.surfaceContainerLowest}
                    />
                  </TouchableOpacity>
                )}
              </View>

              {/* Center: Tactile Shutter */}
              <View style={styles.shutterCol}>
                <TouchableOpacity
                  accessibilityLabel="Capture page photograph"
                  activeOpacity={0.85}
                  disabled={capturing}
                  onPress={handleShutterPress}
                  style={styles.shutterOuter}
                >
                  <View style={styles.shutterMiddle}>
                    <View style={styles.shutterInner}>
                      {capturing ? (
                        <ActivityIndicator
                          size="small"
                          color={COLORS.surfaceContainerLowest}
                        />
                      ) : (
                        <MaterialIcons
                          name="photo-camera"
                          size={28}
                          color={COLORS.surfaceContainerLowest}
                        />
                      )}
                    </View>
                  </View>
                </TouchableOpacity>
              </View>

              {/* Right: Done Pill */}
              <View style={styles.commandSideRight}>
                <TouchableOpacity
                  accessibilityLabel={`Proceed with ${capturedPages.length} pages to review`}
                  activeOpacity={0.85}
                  disabled={capturedPages.length === 0}
                  onPress={() => navigation.navigate('PageReview')}
                  style={[
                    styles.doneBtn,
                    capturedPages.length === 0 && styles.doneBtnDisabled,
                  ]}
                >
                  <Text style={styles.doneText}>Done</Text>
                  <View style={styles.doneCountPill}>
                    <Text style={styles.doneCountText}>
                      {capturedPages.length}
                    </Text>
                  </View>
                  <MaterialIcons
                    name="check"
                    size={17}
                    color={COLORS.surfaceContainerLowest}
                  />
                </TouchableOpacity>
              </View>
            </View>
          </View>

          <Animated.View
            pointerEvents="none"
            style={[styles.flashOverlay, { opacity: flashAnim }]}
          />
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: COLORS.canvasBg,
  },
  mainArea: {
    flex: 1,
    backgroundColor: COLORS.surfaceTintOverlay,
    paddingHorizontal: SPACING.marginMobile,
    paddingTop: SPACING.xs,
  },
  viewport: {
    flex: 1,
    borderRadius: RADII.xl,
    backgroundColor: COLORS.cameraViewport,
    overflow: 'hidden',
    justifyContent: 'space-between',
    position: 'relative',
  },
  permissionBox: {
    ...StyleSheet.absoluteFillObject,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 28,
    gap: 12,
    zIndex: 15,
    backgroundColor: COLORS.cameraViewport,
  },
  permissionIconCircle: {
    width: 68,
    height: 68,
    borderRadius: 34,
    backgroundColor: 'rgba(43, 74, 139, 0.35)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  permissionTitle: {
    ...TYPOGRAPHY.headlineSm,
    color: COLORS.surfaceContainerLowest,
    textAlign: 'center',
  },
  permissionSub: {
    ...TYPOGRAPHY.bodySm,
    color: 'rgba(255,255,255,0.78)',
    textAlign: 'center',
  },
  permissionBtn: {
    marginTop: 4,
    paddingHorizontal: 22,
    height: 46,
    borderRadius: RADII.btn,
    backgroundColor: COLORS.primaryContainer,
    alignItems: 'center',
    justifyContent: 'center',
  },
  permissionBtnText: {
    ...TYPOGRAPHY.labelMd,
    color: COLORS.onPrimary,
  },
  galleryFallbackBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingHorizontal: 18,
    height: 44,
    borderRadius: RADII.btn,
    backgroundColor: 'rgba(255,255,255,0.12)',
  },
  galleryFallbackText: {
    ...TYPOGRAPHY.labelMd,
    color: COLORS.surfaceContainerLowest,
  },
  topGradient: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    height: 150,
    backgroundColor: 'rgba(21, 24, 30, 0.45)',
  },
  bottomGradient: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    height: 170,
    backgroundColor: 'rgba(21, 24, 30, 0.72)',
  },
  hudWrapper: {
    ...StyleSheet.absoluteFillObject,
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 24,
    paddingVertical: 84,
  },
  bracketBox: {
    width: '100%',
    maxWidth: 320,
    aspectRatio: 3 / 4,
    position: 'relative',
  },
  bracketGlowArea: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: 'rgba(217, 226, 255, 0.08)',
    borderRadius: RADII.md,
  },
  corner: {
    position: 'absolute',
    width: 30,
    height: 30,
  },
  cornerTL: { top: 0, left: 0 },
  cornerTR: { top: 0, right: 0 },
  cornerBL: { bottom: 0, left: 0 },
  cornerBR: { bottom: 0, right: 0 },
  barHorizontal: {
    position: 'absolute',
    width: 30,
    height: 3,
    backgroundColor: COLORS.surfaceContainerLowest,
    borderRadius: 2,
  },
  barVertical: {
    position: 'absolute',
    width: 3,
    height: 30,
    backgroundColor: COLORS.surfaceContainerLowest,
    borderRadius: 2,
  },
  detectedTag: {
    position: 'absolute',
    top: -12,
    left: 16,
    backgroundColor: 'rgba(21, 24, 30, 0.84)',
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 4,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
  },
  detectedTagText: {
    fontFamily: FONTS.medium,
    fontSize: 11,
    color: 'rgba(255,255,255,0.92)',
    letterSpacing: 0.2,
  },
  topControls: {
    paddingTop: 12,
    paddingHorizontal: 16,
    gap: 10,
    zIndex: 20,
  },
  topActionRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
  },
  roundIconBtn: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: 'rgba(21, 24, 30, 0.62)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  destinationPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 14,
    paddingVertical: 7,
    borderRadius: RADII.full,
    backgroundColor: 'rgba(21, 24, 30, 0.78)',
    maxWidth: 215,
  },
  destinationText: {
    ...TYPOGRAPHY.labelSm,
    fontSize: 13,
    color: COLORS.surfaceContainerLowest,
  },
  hintRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 4,
  },
  lightingIndicator: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  greenDotSmall: {
    width: 6,
    height: 6,
    borderRadius: 3,
    backgroundColor: COLORS.optimalGreen,
  },
  lightingText: {
    fontFamily: FONTS.regular,
    fontSize: 12,
    color: 'rgba(255, 255, 255, 0.88)',
  },
  autoTogglePill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: RADII.full,
    backgroundColor: 'rgba(21, 24, 30, 0.68)',
  },
  autoToggleText: {
    fontFamily: FONTS.medium,
    fontSize: 12,
    color: 'rgba(255, 255, 255, 0.92)',
  },
  toggleTrack: {
    width: 28,
    height: 16,
    borderRadius: 8,
    paddingHorizontal: 2,
    justifyContent: 'center',
  },
  toggleThumb: {
    width: 12,
    height: 12,
    borderRadius: 6,
    backgroundColor: COLORS.surfaceContainerLowest,
  },
  bottomSection: {
    zIndex: 20,
  },
  guidanceWrapper: {
    alignItems: 'center',
    paddingHorizontal: 16,
    marginBottom: 10,
  },
  guidancePill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: RADII.full,
    backgroundColor: 'rgba(21, 24, 30, 0.84)',
  },
  greenDotLarge: {
    width: 10,
    height: 10,
    borderRadius: 5,
    backgroundColor: COLORS.optimalGreen,
  },
  guidanceText: {
    ...TYPOGRAPHY.labelMd,
    fontSize: 13,
    color: COLORS.surfaceContainerLowest,
  },
  commandBar: {
    paddingTop: 12,
    paddingBottom: 22,
    paddingHorizontal: 18,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: 'rgba(21, 24, 30, 0.88)',
  },
  commandSideLeft: {
    width: 78,
    alignItems: 'flex-start',
  },
  galleryMiniBtn: {
    width: 48,
    height: 48,
    borderRadius: 24,
    backgroundColor: 'rgba(255,255,255,0.16)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  thumbStackBtn: {
    width: 48,
    height: 56,
    borderRadius: RADII.md,
    backgroundColor: COLORS.surfaceContainerHighest,
    padding: 2,
    position: 'relative',
  },
  thumbStackImage: {
    width: '100%',
    height: '100%',
    borderRadius: 6,
  },
  thumbBadge: {
    position: 'absolute',
    top: -6,
    right: -6,
    minWidth: 20,
    height: 20,
    paddingHorizontal: 4,
    borderRadius: 10,
    backgroundColor: COLORS.primaryContainer,
    alignItems: 'center',
    justifyContent: 'center',
  },
  thumbBadgeText: {
    fontFamily: FONTS.bold,
    fontSize: 11,
    color: COLORS.surfaceContainerLowest,
  },
  shutterCol: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  shutterOuter: {
    width: 72,
    height: 72,
    borderRadius: 36,
    padding: 6,
    backgroundColor: 'rgba(255, 255, 255, 0.22)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  shutterMiddle: {
    width: '100%',
    height: '100%',
    borderRadius: 32,
    backgroundColor: COLORS.surfaceContainerLowest,
    padding: 4,
    alignItems: 'center',
    justifyContent: 'center',
  },
  shutterInner: {
    width: '100%',
    height: '100%',
    borderRadius: 28,
    backgroundColor: COLORS.primaryContainer,
    alignItems: 'center',
    justifyContent: 'center',
  },
  commandSideRight: {
    width: 86,
    alignItems: 'flex-end',
  },
  doneBtn: {
    height: 44,
    paddingHorizontal: 12,
    borderRadius: RADII.full,
    backgroundColor: COLORS.primaryContainer,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
  },
  doneBtnDisabled: {
    opacity: 0.45,
  },
  doneText: {
    ...TYPOGRAPHY.labelMd,
    color: COLORS.surfaceContainerLowest,
  },
  doneCountPill: {
    backgroundColor: 'rgba(255, 255, 255, 0.24)',
    paddingHorizontal: 6,
    paddingVertical: 1,
    borderRadius: 10,
  },
  doneCountText: {
    fontFamily: FONTS.bold,
    fontSize: 12,
    color: COLORS.surfaceContainerLowest,
  },
  flashOverlay: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: COLORS.surfaceContainerLowest,
    zIndex: 50,
  },
});
