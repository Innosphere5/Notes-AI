import React, { useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  Image,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { MaterialIcons } from '@expo/vector-icons';
import AppHeader from '../components/AppHeader';
import NoteThumbnailPreview from '../components/NoteThumbnailPreview';
import { ASSETS } from '../data/mockNotes';
import {
  MAX_CONVERSIONS_LIMIT,
  MAX_PHOTOS_PER_BATCH,
  useNotes,
} from '../context/NotesContext';
import { COLORS, FONTS, RADII, SHADOWS, SPACING, TYPOGRAPHY } from '../theme/tokens';

export default function HomeScreen({ navigation }) {
  const {
    capturedPages,
    savedNotes,
    loadingNotes,
    backendConnected,
    backendError,
    quotaInfo,
    convertForm,
    topicTitle,
    clearCapturedBatch,
    pickGalleryPhotos,
    refreshLibrary,
    openNoteDetail,
    deleteNoteById,
  } = useNotes();

  const [refreshing, setRefreshing] = useState(false);

  const recentOne = savedNotes.slice(0, 1);

  const handleTakePhotos = () => {
    clearCapturedBatch();
    navigation.navigate('Camera');
  };

  const handleChooseFromGallery = async () => {
    const result = await pickGalleryPhotos({ append: false });
    if (result.picked) {
      if (result.capped) {
        Alert.alert(
          'Photo Limit Applied',
          `Only the first ${MAX_PHOTOS_PER_BATCH} photos were selected (max ${MAX_PHOTOS_PER_BATCH} per conversion).`
        );
      }
      navigation.navigate('PageReview');
    } else if (result.reason === 'limit_reached') {
      Alert.alert('Photo Limit Reached', result.message);
    } else if (result.reason === 'permission_denied') {
      Alert.alert(
        'Photo Permission Required',
        `Please allow access to your photo library to select up to ${MAX_PHOTOS_PER_BATCH} textbook pages.`
      );
    } else if (result.reason === 'error') {
      Alert.alert('Gallery Error', result.message || 'Unable to pick photos.');
    }
  };

  const handleRefresh = async () => {
    setRefreshing(true);
    await refreshLibrary();
    setRefreshing(false);
  };

  const handleOpenNote = async (note) => {
    await openNoteDetail(note.id);
    navigation.navigate('ConvertOptions', { viewingNoteId: note.id });
  };

  const handleOpenInAppDoc = (note, format) => {
    if (note.status !== 'ready') {
      void handleOpenNote(note);
      return;
    }
    navigation.navigate('DocumentViewer', {
      noteId: note.id,
      initialFormat: format,
      title: note.title,
    });
  };

  const confirmDeleteNote = (note) => {
    Alert.alert(
      'Delete Note',
      `Permanently delete "${note.title}"?`,
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Delete',
          style: 'destructive',
          onPress: () =>
            void deleteNoteById(note.id).catch((err) =>
              Alert.alert(
                'Delete Failed',
                err?.message || 'Unable to delete note right now.'
              )
            ),
        },
      ]
    );
  };

  const handleNoteOptions = (note) => {
    Alert.alert(
      note.title,
      `${note.subtitle} • ${note.pages} page${note.pages === 1 ? '' : 's'} (${note.inkLabel})`,
      [
        {
          text: 'Open PDF in App',
          onPress: () => handleOpenInAppDoc(note, 'pdf'),
        },
        {
          text: 'Open DOCX in App',
          onPress: () => handleOpenInAppDoc(note, 'docx'),
        },
        {
          text: 'View & Edit Text',
          onPress: () => void handleOpenNote(note),
        },
        {
          text: 'Delete Note',
          style: 'destructive',
          onPress: () => confirmDeleteNote(note),
        },
        { text: 'Close', style: 'cancel' },
      ]
    );
  };

  return (
    <View style={styles.screen}>
      <AppHeader
        variant="dashboard"
        title="Home"
        onProfilePress={() => navigation.navigate('Profile')}
      />

      <ScrollView
        style={styles.scroll}
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={handleRefresh} />
        }
      >
        {/* Live Connection Warning if Backend Down */}
        {!loadingNotes && !backendConnected && (
          <View style={styles.offlineBanner}>
            <MaterialIcons name="cloud-off" size={18} color={COLORS.error} />
            <Text style={styles.offlineBannerText}>
              {backendError || 'Backend unreachable. Pull down to retry.'}
            </Text>
          </View>
        )}

        {/* Greeting Header */}
        <View style={styles.greetingContainer}>
          <View style={styles.greetingRow}>
            <Text style={styles.greetingTitle}>
              Good morning, {convertForm.teacher || 'Teacher'}
            </Text>
            <View style={styles.greetingDot} />
          </View>
          <Text style={styles.greetingSubtitle}>
            Ready to prepare notes for class?
          </Text>
        </View>

        {/* Hero Creator Card */}
        <View style={[styles.heroCard, SHADOWS.card]}>
          <View style={styles.heroTopRow}>
            <View style={styles.generatorPill}>
              <Image
                source={ASSETS.logoSource}
                style={{ width: 18, height: 18 }}
                resizeMode="contain"
              />
              <Text style={styles.generatorPillText}>Notes AI Studio</Text>
            </View>
            <Text style={styles.formatCaption}>A4 Ruled format</Text>
          </View>

          <Text style={styles.heroHeadline}>
            Turn book pages into handwritten notes
          </Text>
          <Text style={styles.heroBody}>
            Upload up to {MAX_PHOTOS_PER_BATCH} textbook pages per conversion.
            Every line converts into clean handwritten notes saved to your
            Library for in-app PDF &amp; DOCX reading.
          </Text>
          {quotaInfo && (
            <Text style={[styles.formatCaption, { marginBottom: 12 }]}>
              Conversions remaining:{' '}
              {quotaInfo.remaining ??
                Math.max(
                  0,
                  (quotaInfo.max_conversions || MAX_CONVERSIONS_LIMIT) -
                    (quotaInfo.conversions || 0)
                )}{' '}
              / {quotaInfo.limit || quotaInfo.max_conversions || MAX_CONVERSIONS_LIMIT}{' '}
              ({quotaInfo.rate_limiter === 'upstash' ? 'Upstash Redis' : 'Active'})
            </Text>
          )}

          <View style={styles.heroActions}>
            <TouchableOpacity
              activeOpacity={0.88}
              style={styles.primaryCta}
              onPress={handleTakePhotos}
            >
              <MaterialIcons
                name="photo-camera"
                size={22}
                color={COLORS.onPrimary}
              />
              <Text style={styles.primaryCtaText}>Take photos</Text>
            </TouchableOpacity>

            <TouchableOpacity
              activeOpacity={0.85}
              style={[styles.secondaryCta, SHADOWS.card]}
              onPress={handleChooseFromGallery}
            >
              <MaterialIcons
                name="photo-library"
                size={22}
                color={COLORS.secondary}
              />
              <Text style={styles.secondaryCtaText}>Choose from gallery</Text>
            </TouchableOpacity>
          </View>
        </View>

        {/* Active Captured Batch (Real Photos Only) */}
        {capturedPages.length > 0 && (
          <View style={styles.sectionBlock}>
            <View style={styles.sectionHeader}>
              <View style={styles.sectionTitleLeft}>
                <MaterialIcons
                  name="edit-note"
                  size={19}
                  color={COLORS.tertiary}
                />
                <Text style={styles.sectionTitleText}>CONTINUE DRAFT</Text>
              </View>
              <Text style={styles.sectionMetaText}>In progress</Text>
            </View>

            <View style={[styles.draftCard, SHADOWS.card]}>
              <View style={styles.draftLeft}>
                <View style={[styles.draftThumb, SHADOWS.card]}>
                  {capturedPages[0]?.thumbUri && (
                    <Image
                      source={{ uri: capturedPages[0].thumbUri }}
                      style={styles.draftThumbImg}
                      resizeMode="cover"
                    />
                  )}
                  <View style={styles.draftBadge}>
                    <Text style={styles.draftBadgeText}>
                      {capturedPages.length} pgs
                    </Text>
                  </View>
                </View>

                <View style={styles.draftMeta}>
                  <Text style={styles.draftTitle} numberOfLines={1}>
                    {convertForm.subject.trim() ||
                      topicTitle.trim() ||
                      'Current Textbook Batch'}
                  </Text>
                  <Text style={styles.draftSubtitle} numberOfLines={1}>
                    {capturedPages.length} photo
                    {capturedPages.length === 1 ? '' : 's'} ready for review
                  </Text>
                </View>
              </View>

              <TouchableOpacity
                activeOpacity={0.82}
                style={styles.resumeBtn}
                onPress={() => navigation.navigate('PageReview')}
              >
                <Text style={styles.resumeBtnText}>Resume</Text>
                <MaterialIcons
                  name="arrow-forward"
                  size={18}
                  color={COLORS.onSecondaryFixed}
                />
              </TouchableOpacity>
            </View>
          </View>
        )}

        {/* Recent Note Section (Show Only 1 Most Recent Note on Dashboard) */}
        <View style={styles.sectionBlock}>
          <View style={styles.sectionHeader}>
            <View style={styles.sectionTitleLeft}>
              <MaterialIcons
                name="inventory-2"
                size={18}
                color={COLORS.primaryContainer}
              />
              <Text style={styles.sectionTitleText}>RECENT NOTE</Text>
            </View>

            <TouchableOpacity
              activeOpacity={0.7}
              onPress={() => navigation.navigate('Library')}
            >
              <Text style={styles.viewRegisterLink}>
                View register ({savedNotes.length})
              </Text>
            </TouchableOpacity>
          </View>

          {loadingNotes ? (
            <View style={[styles.emptyCard, SHADOWS.card]}>
              <ActivityIndicator size="small" color={COLORS.primaryContainer} />
              <Text style={styles.emptySubtitle}>Loading your notes...</Text>
            </View>
          ) : recentOne.length === 0 ? (
            <View style={[styles.emptyCard, SHADOWS.card]}>
              <MaterialIcons
                name="auto-stories"
                size={28}
                color={COLORS.outline}
              />
              <Text style={styles.emptyTitle}>No handwritten notes yet</Text>
              <Text style={styles.emptySubtitle}>
                Upload up to {MAX_PHOTOS_PER_BATCH} textbook photos above to
                create your first PDF &amp; DOCX notebook.
              </Text>
            </View>
          ) : (
            <View style={styles.notesList}>
              {recentOne.map((note) => (
                <TouchableOpacity
                  key={note.id}
                  activeOpacity={0.9}
                  onPress={() => void handleOpenNote(note)}
                  style={[styles.noteCard, SHADOWS.card]}
                >
                  <NoteThumbnailPreview
                    lines={note.lines}
                    pageRange={note.pageRange}
                    hasRedMargin={note.hasRedMargin}
                    inkColor={
                      note.inkLabel === 'Classic Black'
                        ? COLORS.inkBlack
                        : COLORS.primary
                    }
                  />

                  <View style={styles.noteCardBody}>
                    <View style={styles.noteTitleRow}>
                      <Text style={styles.noteTitle} numberOfLines={1}>
                        {note.title}
                      </Text>
                      <TouchableOpacity
                        accessibilityLabel={`More options for ${note.title}`}
                        onPress={() => handleNoteOptions(note)}
                        hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
                        style={styles.moreBtn}
                      >
                        <MaterialIcons
                          name="more-vert"
                          size={20}
                          color={COLORS.secondary}
                        />
                      </TouchableOpacity>
                    </View>

                    <Text style={styles.noteSubtitle} numberOfLines={1}>
                      {note.subtitle}
                    </Text>

                    <View style={styles.noteFooterRow}>
                      <View style={styles.inkPill}>
                        <View
                          style={[
                            styles.inkPillDot,
                            {
                              backgroundColor:
                                note.inkLabel === 'Classic Black'
                                  ? COLORS.inkBlack
                                  : COLORS.primaryContainer,
                            },
                          ]}
                        />
                        <Text style={styles.inkPillText}>{note.inkLabel}</Text>
                      </View>
                      <Text style={styles.metaDot}>·</Text>
                      <Text style={styles.noteMetaInfo}>
                        {note.pages} photo{note.pages === 1 ? '' : 's'}
                      </Text>
                      <Text style={styles.metaDot}>·</Text>
                      <Text style={styles.noteMetaInfo}>{note.date}</Text>
                    </View>
                  </View>
                </TouchableOpacity>
              ))}
            </View>
          )}
        </View>

        {/* Physical Ledger Quick Stat Strip */}
        <View style={styles.ledgerStrip}>
          <View style={styles.ledgerLeft}>
            <MaterialIcons
              name="check-circle"
              size={20}
              color={COLORS.tertiary}
            />
            <Text style={styles.ledgerText}>
              Classroom print ready (300 DPI)
            </Text>
          </View>
          <Text style={styles.ledgerRight}>PDF &amp; DOCX</Text>
        </View>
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
    paddingTop: SPACING.sm,
    paddingBottom: 32,
  },
  offlineBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: COLORS.errorContainer,
    paddingHorizontal: 14,
    paddingVertical: 10,
    borderRadius: RADII.lg,
    marginBottom: SPACING.sm,
  },
  offlineBannerText: {
    ...TYPOGRAPHY.bodySm,
    color: COLORS.onErrorContainer,
    flex: 1,
  },
  greetingContainer: {
    paddingTop: 4,
    paddingBottom: SPACING.lg,
  },
  greetingRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    marginBottom: 4,
  },
  greetingTitle: {
    ...TYPOGRAPHY.displayLgMobile,
    color: COLORS.onSurface,
  },
  greetingDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: COLORS.tertiary,
    marginBottom: 4,
  },
  greetingSubtitle: {
    ...TYPOGRAPHY.bodyMd,
    color: COLORS.secondary,
  },
  heroCard: {
    backgroundColor: COLORS.surfaceContainerLowest,
    borderRadius: RADII.lg,
    padding: SPACING.md,
    marginBottom: SPACING.lg,
  },
  heroTopRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: SPACING.sm,
  },
  generatorPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: RADII.full,
    backgroundColor: COLORS.secondaryContainer,
  },
  generatorPillText: {
    ...TYPOGRAPHY.labelSm,
    fontSize: 13,
    color: COLORS.onSecondaryFixed,
  },
  formatCaption: {
    ...TYPOGRAPHY.caption,
    fontSize: 13,
    color: COLORS.secondary,
  },
  heroHeadline: {
    ...TYPOGRAPHY.headlineMd,
    color: COLORS.onSurface,
    marginBottom: SPACING.xs,
  },
  heroBody: {
    ...TYPOGRAPHY.bodyMd,
    color: COLORS.secondary,
    marginBottom: SPACING.lg,
  },
  heroActions: {
    gap: SPACING.sm,
  },
  primaryCta: {
    width: '100%',
    height: 52,
    backgroundColor: COLORS.primaryContainer,
    borderRadius: RADII.btn,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: SPACING.sm,
  },
  primaryCtaText: {
    ...TYPOGRAPHY.labelLg,
    color: COLORS.onPrimary,
  },
  secondaryCta: {
    width: '100%',
    height: 52,
    backgroundColor: COLORS.surfaceContainerLowest,
    borderRadius: RADII.btn,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: COLORS.outlineVariant,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: SPACING.sm,
  },
  secondaryCtaText: {
    ...TYPOGRAPHY.labelLg,
    color: COLORS.onSurface,
  },
  sectionBlock: {
    marginBottom: SPACING.lg,
  },
  sectionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: SPACING.sm,
  },
  sectionTitleLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  sectionTitleText: {
    ...TYPOGRAPHY.labelMd,
    color: COLORS.onSurface,
    letterSpacing: 0.7,
  },
  sectionMetaText: {
    ...TYPOGRAPHY.caption,
    color: COLORS.secondary,
  },
  viewRegisterLink: {
    ...TYPOGRAPHY.labelSm,
    color: COLORS.primaryContainer,
  },
  draftCard: {
    backgroundColor: COLORS.surfaceContainerLowest,
    borderRadius: RADII.lg,
    padding: SPACING.md,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: SPACING.sm,
  },
  draftLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: SPACING.md,
    flex: 1,
    minWidth: 0,
  },
  draftThumb: {
    width: 48,
    height: 56,
    backgroundColor: COLORS.surfaceContainerLow,
    borderRadius: RADII.md,
    padding: 4,
    justifyContent: 'flex-end',
    overflow: 'hidden',
    position: 'relative',
  },
  draftThumbImg: {
    position: 'absolute',
    top: 0,
    left: 0,
    width: 48,
    height: 56,
  },
  draftBadge: {
    alignSelf: 'flex-end',
    backgroundColor: COLORS.tertiaryFixed,
    paddingHorizontal: 4,
    paddingVertical: 2,
    borderRadius: 4,
  },
  draftBadgeText: {
    fontFamily: FONTS.medium,
    fontSize: 9,
    color: COLORS.onTertiaryContainer,
  },
  draftMeta: {
    flex: 1,
    minWidth: 0,
  },
  draftTitle: {
    ...TYPOGRAPHY.labelMd,
    color: COLORS.onSurface,
  },
  draftSubtitle: {
    ...TYPOGRAPHY.caption,
    fontSize: 13,
    color: COLORS.secondary,
    marginTop: 2,
  },
  resumeBtn: {
    paddingHorizontal: 14,
    height: 42,
    backgroundColor: COLORS.secondaryContainer,
    borderRadius: RADII.md,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  resumeBtnText: {
    ...TYPOGRAPHY.labelMd,
    color: COLORS.onSecondaryFixed,
  },
  emptyCard: {
    backgroundColor: COLORS.surfaceContainerLowest,
    borderRadius: RADII.lg,
    padding: SPACING.lg,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
  },
  emptyTitle: {
    ...TYPOGRAPHY.headlineSm,
    color: COLORS.onSurface,
  },
  emptySubtitle: {
    ...TYPOGRAPHY.bodySm,
    color: COLORS.secondary,
    textAlign: 'center',
  },
  notesList: {
    gap: SPACING.md,
  },
  noteCard: {
    backgroundColor: COLORS.surfaceContainerLowest,
    borderRadius: RADII.lg,
    padding: SPACING.md,
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: SPACING.md,
  },
  noteCardBody: {
    flex: 1,
    minWidth: 0,
  },
  noteTitleRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    justifyContent: 'space-between',
    gap: 4,
  },
  noteTitle: {
    ...TYPOGRAPHY.headlineSm,
    color: COLORS.onSurface,
    flex: 1,
  },
  moreBtn: {
    padding: 2,
    marginRight: -4,
  },
  noteSubtitle: {
    ...TYPOGRAPHY.caption,
    color: COLORS.secondary,
    marginTop: 2,
  },
  noteFooterRow: {
    flexDirection: 'row',
    alignItems: 'center',
    flexWrap: 'wrap',
    gap: 6,
    marginTop: 8,
  },
  inkPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    backgroundColor: COLORS.surfaceContainer,
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: RADII.sm,
  },
  inkPillDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
  },
  inkPillText: {
    ...TYPOGRAPHY.caption,
    fontSize: 12,
    color: COLORS.onSecondaryContainer,
  },
  metaDot: {
    ...TYPOGRAPHY.caption,
    color: COLORS.outline,
  },
  noteMetaInfo: {
    ...TYPOGRAPHY.caption,
    fontSize: 13,
    color: COLORS.secondary,
  },
  ledgerStrip: {
    padding: SPACING.md,
    borderRadius: RADII.lg,
    backgroundColor: 'rgba(227, 232, 249, 0.68)',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  ledgerLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    flex: 1,
  },
  ledgerText: {
    ...TYPOGRAPHY.bodySm,
    color: COLORS.onSurfaceVariant,
  },
  ledgerRight: {
    ...TYPOGRAPHY.labelSm,
    fontSize: 13,
    color: COLORS.primaryContainer,
  },
});
