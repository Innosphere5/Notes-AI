import React, { useCallback, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { useFocusEffect } from '@react-navigation/native';
import { MaterialIcons } from '@expo/vector-icons';
import AppHeader from '../components/AppHeader';
import NoteThumbnailPreview from '../components/NoteThumbnailPreview';
import { useNotes } from '../context/NotesContext';
import { COLORS, FONTS, RADII, SHADOWS, SPACING, TYPOGRAPHY } from '../theme/tokens';

export default function LibraryScreen({ navigation }) {
  const {
    savedNotes,
    loadingNotes,
    quotaInfo,
    refreshLibrary,
    deleteNoteById,
    openNoteDetail,
    downloadExport,
  } = useNotes();
  const [searchQuery, setSearchQuery] = useState('');
  const [filterInk, setFilterInk] = useState('All');
  const [refreshing, setRefreshing] = useState(false);

  useFocusEffect(
    useCallback(() => {
      void refreshLibrary();
    }, [refreshLibrary])
  );

  const filters = ['All', 'Neat Blue', 'Classic Black'];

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
      Alert.alert(
        'Still Processing',
        'This notebook is still being converted. Tap the card to check progress.'
      );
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
      `Permanently delete "${note.title}" from your Library?`,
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

  const handleLongPressNote = (note) => {
    Alert.alert(note.title, 'Choose an action', [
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
        text: 'Share / Save Copy (PDF)',
        onPress: () =>
          void downloadExport(note.id, 'pdf').catch((err) =>
            Alert.alert('PDF Export Error', err?.message || 'Unable to export PDF')
          ),
      },
      {
        text: 'Delete Note',
        style: 'destructive',
        onPress: () => confirmDeleteNote(note),
      },
      { text: 'Cancel', style: 'cancel' },
    ]);
  };

  const filteredNotes = savedNotes.filter((note) => {
    const matchesSearch =
      !searchQuery.trim() ||
      note.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
      note.subtitle.toLowerCase().includes(searchQuery.toLowerCase());
    const matchesFilter = filterInk === 'All' || note.inkLabel === filterInk;
    return matchesSearch && matchesFilter;
  });

  return (
    <View style={styles.screen}>
      <AppHeader
        variant="tab"
        title="Library"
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
        <View style={styles.headerBlock}>
          <Text style={styles.heading}>Notes Register</Text>
          <Text style={styles.subheading}>
            {savedNotes.length} saved notebook
            {savedNotes.length === 1 ? '' : 's'}
            {quotaInfo
              ? ` · ${quotaInfo.remaining ?? Math.max(0, (quotaInfo.max_conversions || 10) - (quotaInfo.conversions || 0))}/${quotaInfo.limit || quotaInfo.max_conversions || 10} conversions left`
              : ''}
          </Text>
        </View>

        {/* Search Input */}
        <View style={[styles.searchBox, SHADOWS.card]}>
          <MaterialIcons name="search" size={20} color={COLORS.secondary} />
          <TextInput
            value={searchQuery}
            onChangeText={setSearchQuery}
            placeholder="Search subject, topic or class..."
            placeholderTextColor={COLORS.outline}
            style={styles.searchInput}
          />
          {searchQuery.length > 0 && (
            <TouchableOpacity onPress={() => setSearchQuery('')}>
              <MaterialIcons name="close" size={18} color={COLORS.secondary} />
            </TouchableOpacity>
          )}
        </View>

        {/* Ink Filter Chips */}
        <View style={styles.filterRow}>
          {filters.map((filter) => {
            const active = filterInk === filter;
            return (
              <TouchableOpacity
                key={filter}
                activeOpacity={0.8}
                onPress={() => setFilterInk(filter)}
                style={[
                  styles.filterChip,
                  active && styles.filterChipActive,
                ]}
              >
                <Text
                  style={[
                    styles.filterChipText,
                    active && styles.filterChipTextActive,
                  ]}
                >
                  {filter}
                </Text>
              </TouchableOpacity>
            );
          })}
        </View>

        {/* Notes List */}
        {loadingNotes ? (
          <View style={[styles.emptyCard, SHADOWS.card]}>
            <ActivityIndicator size="small" color={COLORS.primaryContainer} />
            <Text style={styles.emptySub}>Fetching your notebooks...</Text>
          </View>
        ) : filteredNotes.length === 0 ? (
          <View style={[styles.emptyCard, SHADOWS.card]}>
            <MaterialIcons name="folder-open" size={32} color={COLORS.outline} />
            <Text style={styles.emptyTitle}>No notebooks found</Text>
            <Text style={styles.emptySub}>
              {savedNotes.length === 0
                ? 'Scan up to 10 textbook photos to create your first handwritten PDF & DOCX notebook.'
                : 'Try clearing your search or ink filter.'}
            </Text>
          </View>
        ) : (
          <View style={styles.list}>
            {filteredNotes.map((note) => (
              <TouchableOpacity
                key={note.id}
                activeOpacity={0.9}
                onPress={() => void handleOpenNote(note)}
                onLongPress={() => handleLongPressNote(note)}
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

                <View style={styles.noteBody}>
                  <View style={styles.noteTitleRow}>
                    <Text style={styles.noteTitle} numberOfLines={1}>
                      {note.title}
                    </Text>
                    <TouchableOpacity
                      accessibilityLabel={`Delete ${note.title}`}
                      onPress={() => confirmDeleteNote(note)}
                      hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
                      style={styles.deleteIconBtn}
                    >
                      <MaterialIcons
                        name="delete-outline"
                        size={18}
                        color={COLORS.error}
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
                    <Text style={styles.metaText}>{note.pages} photos</Text>
                    <Text style={styles.metaDot}>·</Text>
                    <Text style={styles.metaText}>{note.date}</Text>
                  </View>

                  <View style={styles.docActionsRow}>
                    {note.status === 'ready' ? (
                      <>
                        <TouchableOpacity
                          activeOpacity={0.82}
                          onPress={() => handleOpenInAppDoc(note, 'pdf')}
                          style={styles.docOpenBtn}
                        >
                          <MaterialIcons
                            name="picture-as-pdf"
                            size={14}
                            color={COLORS.primaryContainer}
                          />
                          <Text style={styles.docOpenText}>Open PDF</Text>
                        </TouchableOpacity>
                        <TouchableOpacity
                          activeOpacity={0.82}
                          onPress={() => handleOpenInAppDoc(note, 'docx')}
                          style={styles.docOpenBtn}
                        >
                          <MaterialIcons
                            name="description"
                            size={14}
                            color={COLORS.primaryContainer}
                          />
                          <Text style={styles.docOpenText}>Open DOCX</Text>
                        </TouchableOpacity>
                      </>
                    ) : (
                      <Text style={styles.statusTagText}>
                        {note.status === 'failed'
                          ? 'Conversion failed — tap to inspect'
                          : 'Converting to PDF & DOCX...'}
                      </Text>
                    )}
                  </View>
                </View>

                <MaterialIcons
                  name="chevron-right"
                  size={22}
                  color={COLORS.outline}
                />
              </TouchableOpacity>
            ))}
          </View>
        )}

        {/* Quick Scan CTA */}
        <TouchableOpacity
          activeOpacity={0.88}
          onPress={() => navigation.navigate('Camera')}
          style={styles.newScanBtn}
        >
          <MaterialIcons
            name="photo-camera"
            size={20}
            color={COLORS.onPrimary}
          />
          <Text style={styles.newScanBtnText}>Scan new pages</Text>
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
  },
  headerBlock: {
    marginBottom: SPACING.md,
  },
  heading: {
    ...TYPOGRAPHY.headlineMd,
    color: COLORS.onSurface,
  },
  subheading: {
    ...TYPOGRAPHY.bodySm,
    color: COLORS.secondary,
    marginTop: 2,
  },
  searchBox: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: COLORS.surfaceContainerLowest,
    borderRadius: RADII.lg,
    paddingHorizontal: 14,
    height: 48,
    marginBottom: SPACING.sm,
  },
  searchInput: {
    flex: 1,
    ...TYPOGRAPHY.bodyMd,
    color: COLORS.onSurface,
  },
  filterRow: {
    flexDirection: 'row',
    gap: 8,
    marginBottom: SPACING.md,
  },
  filterChip: {
    paddingHorizontal: 14,
    paddingVertical: 7,
    borderRadius: RADII.full,
    backgroundColor: COLORS.surfaceContainerLowest,
  },
  filterChipActive: {
    backgroundColor: COLORS.primaryContainer,
  },
  filterChipText: {
    ...TYPOGRAPHY.labelSm,
    fontSize: 13,
    color: COLORS.secondary,
  },
  filterChipTextActive: {
    color: COLORS.onPrimary,
  },
  emptyCard: {
    backgroundColor: COLORS.surfaceContainerLowest,
    borderRadius: RADII.lg,
    padding: SPACING.lg,
    alignItems: 'center',
    gap: 6,
    marginBottom: SPACING.lg,
  },
  emptyTitle: {
    ...TYPOGRAPHY.headlineSm,
    color: COLORS.onSurface,
  },
  emptySub: {
    ...TYPOGRAPHY.bodySm,
    color: COLORS.secondary,
    textAlign: 'center',
  },
  list: {
    gap: SPACING.md,
    marginBottom: SPACING.lg,
  },
  noteCard: {
    backgroundColor: COLORS.surfaceContainerLowest,
    borderRadius: RADII.lg,
    padding: SPACING.md,
    flexDirection: 'row',
    alignItems: 'center',
    gap: SPACING.md,
  },
  noteBody: {
    flex: 1,
    minWidth: 0,
  },
  noteTitle: {
    ...TYPOGRAPHY.headlineSm,
    color: COLORS.onSurface,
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
  metaText: {
    ...TYPOGRAPHY.caption,
    fontSize: 13,
    color: COLORS.secondary,
  },
  docActionsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginTop: 8,
  },
  docOpenBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: RADII.sm,
    backgroundColor: 'rgba(30, 58, 138, 0.08)',
  },
  docOpenText: {
    fontFamily: FONTS.bold,
    fontSize: 12,
    color: COLORS.primaryContainer,
  },
  noteTitleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
  },
  deleteIconBtn: {
    width: 30,
    height: 30,
    borderRadius: RADII.full,
    backgroundColor: 'rgba(186, 26, 26, 0.08)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  statusTagText: {
    ...TYPOGRAPHY.caption,
    fontSize: 12,
    color: COLORS.tertiary,
  },
  newScanBtn: {
    height: 50,
    borderRadius: RADII.btn,
    backgroundColor: COLORS.primaryContainer,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
  },
  newScanBtnText: {
    ...TYPOGRAPHY.labelLg,
    color: COLORS.onPrimary,
  },
});
