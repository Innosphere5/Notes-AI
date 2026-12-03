import React, { useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  Image,
  Modal,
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
import {
  DENSITY_MODES,
  HANDWRITING_STYLES,
  INK_OPTIONS,
  PAPER_TYPES,
} from '../data/mockNotes';
import { COLORS, FONTS, RADII, SHADOWS, SPACING, TYPOGRAPHY } from '../theme/tokens';

export default function ConvertOptionsScreen({ navigation, route }) {
  const insets = useSafeAreaInsets();
  const {
    capturedPages,
    convertForm,
    processingState,
    quotaInfo,
    updateConvertField,
    startConversion,
    saveEditedContent,
    reRenderNote,
    clearCapturedBatch,
  } = useNotes();

  const [isGenerating, setIsGenerating] = useState(false);
  const [previewModalVisible, setPreviewModalVisible] = useState(() =>
    Boolean(route?.params?.viewingNoteId)
  );
  const [editingBlockId, setEditingBlockId] = useState(null);
  const [editingText, setEditingText] = useState('');

  const selectedStyle =
    HANDWRITING_STYLES.find((s) => s.id === convertForm.handwriting) ||
    HANDWRITING_STYLES[0];
  const selectedInk =
    INK_OPTIONS.find((i) => i.id === convertForm.ink) || INK_OPTIONS[0];
  const selectedDensity =
    DENSITY_MODES.find((d) => d.id === convertForm.density) || DENSITY_MODES[0];

  const handleConvert = async () => {
    if (capturedPages.length === 0) {
      Alert.alert(
        'No Photos Selected',
        'Please capture or select up to 10 textbook photos before converting.',
        [
          { text: 'Open Camera', onPress: () => navigation.navigate('Camera') },
          { text: 'Cancel', style: 'cancel' },
        ]
      );
      return;
    }
    if (capturedPages.length > MAX_PHOTOS_PER_BATCH) {
      Alert.alert(
        'Photo Limit Exceeded',
        `You can upload and convert up to ${MAX_PHOTOS_PER_BATCH} photos in one conversion.`
      );
      return;
    }

    setIsGenerating(true);
    setPreviewModalVisible(true);
    const outcome = await startConversion();
    setIsGenerating(false);

    if (outcome.mode === 'error') {
      const isRateLimit = outcome.error?.status === 429;
      Alert.alert(
        isRateLimit ? 'Conversion Limit Reached' : 'Conversion Error',
        outcome.error?.message || 'Unable to start note conversion.'
      );
    }
  };

  const handleDoneToLibrary = () => {
    if (processingState.status === 'ready') {
      clearCapturedBatch();
    }
    setPreviewModalVisible(false);
    navigation.navigate('MainTabs', { screen: 'Library' });
  };

  const handleOpenInApp = (format) => {
    const targetId = processingState.noteId || processingState.resultNote?.id;
    if (!targetId) {
      Alert.alert('Not Ready', 'Note is still processing.');
      return;
    }
    if (processingState.status === 'ready') {
      clearCapturedBatch();
    }
    setPreviewModalVisible(false);
    navigation.navigate('DocumentViewer', {
      noteId: targetId,
      initialFormat: format,
      title:
        processingState.resultNote?.title ||
        convertForm.topic ||
        'Handwritten Notebook',
    });
  };

  const handleSaveBlockEdit = async () => {
    const resultNote = processingState.resultNote;
    if (!resultNote?.content?.blocks || !editingBlockId) return;
    const nextBlocks = resultNote.content.blocks.map((blk) =>
      blk.id === editingBlockId ? { ...blk, text: editingText } : blk
    );
    try {
      await saveEditedContent(
        resultNote.id,
        resultNote.content_version,
        nextBlocks,
        resultNote.title
      );
      setEditingBlockId(null);
      setEditingText('');
    } catch (err) {
      Alert.alert('Update Failed', err?.message || 'Could not update block');
    }
  };

  const handleApplyStyleReRender = async () => {
    const targetId = processingState.noteId || processingState.resultNote?.id;
    if (!targetId) return;
    try {
      const densityMap = { full: 'full', summary: 'summary', qa: 'key_points' };
      await reRenderNote(targetId, {
        handwriting: convertForm.handwriting,
        paper: convertForm.paper,
        ink: convertForm.ink,
        notes_style: densityMap[convertForm.density] || 'full',
        header: {
          subject: convertForm.subject || undefined,
          title: convertForm.topic || undefined,
          teacher: convertForm.teacher || undefined,
          class: convertForm.classSemester || undefined,
          date: convertForm.date || undefined,
        },
      });
    } catch (err) {
      Alert.alert('Re-render Failed', err?.message || 'Unable to re-render note');
    }
  };

  const firstThreePhotos = capturedPages.slice(0, 3);
  const extraCount = Math.max(0, capturedPages.length - 3);

  return (
    <View style={styles.screen}>
      <AppHeader
        variant="stack"
        title="Lesson Plan Editor"
        onBack={() => navigation.goBack()}
        onProfilePress={() =>
          navigation.navigate('MainTabs', { screen: 'Profile' })
        }
      />

      <ScrollView
        style={styles.scroll}
        contentContainerStyle={[
          styles.scrollContent,
          { paddingBottom: 132 + insets.bottom },
        ]}
        showsVerticalScrollIndicator={false}
        keyboardShouldPersistTaps="handled"
      >
        {/* Status & Context Pill */}
        <View style={styles.statusRow}>
          <View style={styles.statusLeft}>
            <MaterialIcons
              name="photo-library"
              size={18}
              color={COLORS.primaryContainer}
            />
            <Text style={styles.statusText}>
              {capturedPages.length} / {MAX_PHOTOS_PER_BATCH} photos queued
              {quotaInfo
                ? ` · ${quotaInfo.remaining ?? Math.max(0, (quotaInfo.max_conversions || 10) - (quotaInfo.conversions || 0))}/${quotaInfo.limit || quotaInfo.max_conversions || 10} left`
                : ''}
            </Text>
          </View>
          {processingState.resultNote && (
            <TouchableOpacity
              onPress={() => setPreviewModalVisible(true)}
              style={styles.draftBadgePill}
            >
              <Text style={styles.draftBadgeText}>Open Latest Result</Text>
            </TouchableOpacity>
          )}
        </View>

        {/* Section 1: Page Register Header */}
        <View style={styles.section}>
          <View style={[styles.card, SHADOWS.card]}>
            <View style={styles.cardHeaderRow}>
              <Text style={styles.sectionTitle}>Page Register Header</Text>
              <View style={styles.liveFormatRow}>
                <MaterialIcons
                  name="edit-note"
                  size={16}
                  color={COLORS.secondary}
                />
                <Text style={styles.liveFormatText}>Live format</Text>
              </View>
            </View>
            <Text style={styles.cardSubtitle}>
              Printed clearly along the archival top margin of every generated
              sheet.
            </Text>

            {/* Handwritten Header Preview Box */}
            <View style={styles.previewBox}>
              <View style={styles.previewMarginLine} />
              <View style={styles.previewInner}>
                <View style={styles.previewTopRow}>
                  <Text
                    style={[
                      styles.previewSubject,
                      {
                        fontFamily: selectedStyle.fontBoldFamily,
                        color: COLORS.primaryContainer,
                      },
                    ]}
                    numberOfLines={1}
                  >
                    {convertForm.subject.trim() || 'Subject'}
                  </Text>
                  <Text
                    style={[
                      styles.previewMetaText,
                      { fontFamily: selectedStyle.fontFamily },
                    ]}
                  >
                    Date: {convertForm.date.trim() || 'Today'}
                  </Text>
                </View>

                <View style={styles.previewMidRow}>
                  <Text
                    style={[
                      styles.previewTopic,
                      { fontFamily: selectedStyle.fontBoldFamily },
                    ]}
                    numberOfLines={1}
                  >
                    {convertForm.topic.trim()
                      ? `Topic: ${convertForm.topic.trim()}`
                      : 'Topic'}
                  </Text>
                  <Text
                    style={[
                      styles.previewMetaText,
                      { fontFamily: selectedStyle.fontFamily },
                    ]}
                  >
                    {convertForm.classSemester.trim() || 'Class'}
                  </Text>
                </View>

                <Text
                  style={[
                    styles.previewTeacher,
                    { fontFamily: selectedStyle.fontFamily },
                  ]}
                >
                  {convertForm.teacher.trim()
                    ? `Faculty: ${convertForm.teacher.trim()}`
                    : 'Teacher'}
                </Text>
              </View>
            </View>

            {/* Form Inputs */}
            <View style={styles.formStack}>
              <View>
                <Text style={styles.inputLabel}>Subject</Text>
                <TextInput
                  value={convertForm.subject}
                  onChangeText={(val) => updateConvertField('subject', val)}
                  placeholder="e.g. Programming in C, Physics"
                  placeholderTextColor={COLORS.outline}
                  style={styles.textInput}
                />
              </View>

              <View>
                <Text style={styles.inputLabel}>Topic / Title</Text>
                <TextInput
                  value={convertForm.topic}
                  onChangeText={(val) => updateConvertField('topic', val)}
                  placeholder="e.g. Functions & Modular Programming"
                  placeholderTextColor={COLORS.outline}
                  style={styles.textInput}
                />
              </View>

              <View style={styles.twoColRow}>
                <View style={styles.halfCol}>
                  <Text style={styles.inputLabel}>Teacher Name</Text>
                  <TextInput
                    value={convertForm.teacher}
                    onChangeText={(val) => updateConvertField('teacher', val)}
                    placeholder="e.g. Mrs. Kaur"
                    placeholderTextColor={COLORS.outline}
                    style={styles.textInput}
                  />
                </View>
                <View style={styles.halfCol}>
                  <Text style={styles.inputLabel}>Class / Semester</Text>
                  <TextInput
                    value={convertForm.classSemester}
                    onChangeText={(val) =>
                      updateConvertField('classSemester', val)
                    }
                    placeholder="e.g. BCA Sem 1"
                    placeholderTextColor={COLORS.outline}
                    style={styles.textInput}
                  />
                </View>
              </View>

              <View>
                <Text style={styles.inputLabel}>Date</Text>
                <TextInput
                  value={convertForm.date}
                  onChangeText={(val) => updateConvertField('date', val)}
                  placeholder="DD Mon YYYY"
                  placeholderTextColor={COLORS.outline}
                  style={styles.textInput}
                />
              </View>
            </View>
          </View>
        </View>

        {/* Section 2: Handwriting Style Selector */}
        <View style={styles.section}>
          <View style={styles.sectionHeader}>
            <Text style={styles.sectionTitle}>Handwriting Style</Text>
            <Text style={styles.sectionHint}>Student legible</Text>
          </View>

          <View style={styles.handwritingList}>
            {HANDWRITING_STYLES.map((styleOpt) => {
              const isSelected = convertForm.handwriting === styleOpt.id;
              return (
                <TouchableOpacity
                  key={styleOpt.id}
                  activeOpacity={0.85}
                  onPress={() => updateConvertField('handwriting', styleOpt.id)}
                  style={[
                    styles.handwritingCard,
                    SHADOWS.card,
                    isSelected && styles.selectedRing,
                  ]}
                >
                  <View style={styles.hwTopRow}>
                    <View style={styles.hwTitleGroup}>
                      <Text
                        style={[
                          styles.hwTitle,
                          {
                            color: isSelected
                              ? COLORS.primaryContainer
                              : COLORS.onSurface,
                          },
                        ]}
                      >
                        {styleOpt.title}
                      </Text>
                      {isSelected && (
                        <View style={styles.checkBadge}>
                          <MaterialIcons
                            name="check"
                            size={13}
                            color={COLORS.onPrimary}
                          />
                        </View>
                      )}
                    </View>
                    <Text style={styles.hwFontLabel}>{styleOpt.fontLabel}</Text>
                  </View>

                  <Text
                    style={[
                      styles.hwSample,
                      {
                        fontFamily: styleOpt.fontFamily,
                        fontSize: styleOpt.fontSize,
                        color: selectedInk.color,
                      },
                    ]}
                  >
                    {styleOpt.sample}
                  </Text>
                </TouchableOpacity>
              );
            })}
          </View>
        </View>

        {/* Section 3: Paper Style Selector */}
        <View style={styles.section}>
          <View style={styles.sectionHeader}>
            <Text style={styles.sectionTitle}>Paper Type</Text>
            <Text style={styles.sectionHint}>Classroom standard</Text>
          </View>

          <View style={styles.paperGrid}>
            {PAPER_TYPES.map((paper) => {
              const isSelected = convertForm.paper === paper.id;
              return (
                <TouchableOpacity
                  key={paper.id}
                  activeOpacity={0.85}
                  onPress={() => updateConvertField('paper', paper.id)}
                  style={[
                    styles.paperCard,
                    SHADOWS.card,
                    isSelected && styles.selectedRing,
                  ]}
                >
                  {paper.id === 'ruled' && (
                    <View
                      style={[
                        styles.paperSwatch,
                        { backgroundColor: COLORS.paperRuledBg },
                      ]}
                    >
                      <View style={styles.swatchRedMargin} />
                      <View style={styles.swatchRuledLines}>
                        <View style={styles.swatchRuledLine} />
                        <View style={styles.swatchRuledLine} />
                        <View style={styles.swatchRuledLine} />
                        <View style={styles.swatchRuledLine} />
                      </View>
                    </View>
                  )}

                  {paper.id === 'plain' && (
                    <View
                      style={[
                        styles.paperSwatch,
                        styles.paperSwatchCenter,
                        { backgroundColor: COLORS.paperPlainBg },
                      ]}
                    >
                      <Text style={styles.plainSwatchLabel}>
                        Cartridge ivory
                      </Text>
                    </View>
                  )}

                  {paper.id === 'grid' && (
                    <View
                      style={[
                        styles.paperSwatch,
                        styles.gridSwatchWrap,
                        { backgroundColor: COLORS.paperGridBg },
                      ]}
                    >
                      {[0, 1, 2].map((row) => (
                        <View key={row} style={styles.gridSwatchRow}>
                          {[0, 1, 2, 3].map((col) => (
                            <View key={col} style={styles.gridSwatchCell} />
                          ))}
                        </View>
                      ))}
                    </View>
                  )}

                  <Text
                    style={[
                      styles.paperTitle,
                      {
                        color: isSelected
                          ? COLORS.primaryContainer
                          : COLORS.onSurface,
                      },
                    ]}
                    numberOfLines={1}
                  >
                    {paper.title}
                  </Text>
                  <Text style={styles.paperSub} numberOfLines={1}>
                    {paper.subtitle}
                  </Text>
                </TouchableOpacity>
              );
            })}
          </View>
        </View>

        {/* Section 4: Ink Colour */}
        <View style={styles.section}>
          <View style={styles.sectionHeader}>
            <Text style={styles.sectionTitle}>Ballpoint Ink</Text>
            <Text style={styles.sectionHint}>Refill shade</Text>
          </View>

          <View style={styles.inkGrid}>
            {INK_OPTIONS.map((ink) => {
              const isSelected = convertForm.ink === ink.id;
              return (
                <TouchableOpacity
                  key={ink.id}
                  activeOpacity={0.85}
                  onPress={() => updateConvertField('ink', ink.id)}
                  style={[
                    styles.inkCard,
                    SHADOWS.card,
                    isSelected && styles.selectedRing,
                  ]}
                >
                  <View
                    style={[styles.inkDot, { backgroundColor: ink.color }]}
                  >
                    {isSelected && (
                      <MaterialIcons
                        name="check"
                        size={13}
                        color={COLORS.onPrimary}
                      />
                    )}
                  </View>
                  <View style={styles.inkMeta}>
                    <Text
                      style={[
                        styles.inkTitle,
                        {
                          color: isSelected
                            ? COLORS.primaryContainer
                            : COLORS.onSurface,
                        },
                      ]}
                      numberOfLines={1}
                    >
                      {ink.title}
                    </Text>
                    <Text style={styles.inkSub} numberOfLines={1}>
                      {ink.subtitle}
                    </Text>
                  </View>
                </TouchableOpacity>
              );
            })}
          </View>
        </View>

        {/* Section 5: Transcription Density */}
        <View style={styles.section}>
          <View style={styles.sectionHeader}>
            <Text style={styles.sectionTitle}>Transcription Density</Text>
            <Text style={styles.sectionHint}>Syllabus mode</Text>
          </View>

          <View style={styles.segmentedContainer}>
            {DENSITY_MODES.map((mode) => {
              const isSelected = convertForm.density === mode.id;
              return (
                <TouchableOpacity
                  key={mode.id}
                  activeOpacity={0.85}
                  onPress={() => updateConvertField('density', mode.id)}
                  style={[
                    styles.segmentedTab,
                    isSelected && [styles.segmentedTabActive, SHADOWS.card],
                  ]}
                >
                  <Text
                    style={[
                      styles.segmentedTabText,
                      isSelected && styles.segmentedTabTextActive,
                    ]}
                  >
                    {mode.label}
                  </Text>
                </TouchableOpacity>
              );
            })}
          </View>

          <View style={styles.densityDescRow}>
            <MaterialIcons
              name="article"
              size={16}
              color={COLORS.primaryContainer}
            />
            <Text style={styles.densityDescText}>
              {selectedDensity.description}
            </Text>
          </View>
        </View>

        {/* Section 6: Real Selected Source Photos Summary */}
        {capturedPages.length > 0 && (
          <View style={[styles.card, SHADOWS.card]}>
            <View style={styles.sourceHeader}>
              <Text style={styles.sourceTitle}>Selected Source Photos</Text>
              <View style={styles.sourceBadge}>
                <Text style={styles.sourceBadgeText}>
                  {capturedPages.length} Page
                  {capturedPages.length === 1 ? '' : 's'}
                </Text>
              </View>
            </View>

            <View style={styles.sourceGrid}>
              {firstThreePhotos.map((item, idx) => (
                <View key={item.id} style={styles.sourceThumbWrap}>
                  <Image
                    source={{ uri: item.thumbUri }}
                    style={styles.sourceThumbImg}
                    resizeMode="cover"
                  />
                  <View style={styles.sourcePageTag}>
                    <Text style={styles.sourcePageTagText}>p.{idx + 1}</Text>
                  </View>
                </View>
              ))}

              {extraCount > 0 && (
                <TouchableOpacity
                  activeOpacity={0.8}
                  onPress={() => navigation.navigate('PageReview')}
                  style={styles.sourceMoreTile}
                >
                  <Text style={styles.sourceMoreCount}>+{extraCount}</Text>
                  <Text style={styles.sourceMoreLabel}>more</Text>
                </TouchableOpacity>
              )}
            </View>
          </View>
        )}
      </ScrollView>

      {/* Persistent Bottom Action Bar */}
      <View
        style={[
          styles.bottomDock,
          SHADOWS.bottomDock,
          { paddingBottom: Math.max(insets.bottom, 10) },
        ]}
      >
        <TouchableOpacity
          activeOpacity={0.88}
          disabled={isGenerating || processingState.active}
          onPress={handleConvert}
          style={styles.convertBtn}
        >
          {isGenerating || processingState.active ? (
            <>
              <ActivityIndicator size="small" color={COLORS.onPrimary} />
              <Text style={styles.convertBtnText}>
                {processingState.active
                  ? `Processing (${processingState.stage})...`
                  : 'Uploading photos...'}
              </Text>
            </>
          ) : (
            <>
              <MaterialIcons name="draw" size={20} color={COLORS.onPrimary} />
              <Text style={styles.convertBtnText}>
                Convert to handwritten notes
              </Text>
            </>
          )}
        </TouchableOpacity>

        <TouchableOpacity
          activeOpacity={0.75}
          onPress={() => navigation.navigate('Camera')}
          style={styles.retakeLinkBtn}
        >
          <Text style={styles.retakeLinkText}>Add or retake photos</Text>
        </TouchableOpacity>
      </View>

      {/* Real-Time Processing, Result Review & PDF/DOCX Download Modal */}
      <Modal
        visible={previewModalVisible}
        transparent
        animationType="slide"
        onRequestClose={() => setPreviewModalVisible(false)}
      >
        <View style={styles.sheetBackdrop}>
          <View style={[styles.sheetCard, SHADOWS.viewport]}>
            <View style={styles.sheetTopRow}>
              <View style={styles.sheetReadyPill}>
                <MaterialIcons
                  name={
                    processingState.active
                      ? 'hourglass-top'
                      : processingState.status === 'failed'
                      ? 'error-outline'
                      : 'check-circle'
                  }
                  size={16}
                  color={
                    processingState.status === 'failed'
                      ? COLORS.error
                      : COLORS.optimalGreen
                  }
                />
                <Text style={styles.sheetReadyText}>
                  {processingState.active
                    ? `Stage: ${processingState.stage} (${processingState.current}/${processingState.total})`
                    : processingState.status === 'failed'
                    ? processingState.error?.code || 'Failed'
                    : 'A4 Print Ready · 300 DPI'}
                </Text>
              </View>
              <TouchableOpacity onPress={() => setPreviewModalVisible(false)}>
                <MaterialIcons
                  name="close"
                  size={22}
                  color={COLORS.secondary}
                />
              </TouchableOpacity>
            </View>

            <Text style={styles.sheetTitle}>
              {processingState.active
                ? 'Converting Textbook Pages...'
                : processingState.status === 'failed'
                ? 'Conversion Error'
                : processingState.resultNote?.title || 'Handwritten Notes Ready'}
            </Text>

            {processingState.active ? (
              <View style={styles.processingBox}>
                <ActivityIndicator size="large" color={COLORS.primaryContainer} />
                <Text style={styles.processingStageText}>
                  {processingState.stage} ({processingState.current} of{' '}
                  {processingState.total})
                </Text>
                <Text style={styles.processingHint}>
                  Transcribing every line accurately with Gemini AI and rendering
                  your handwritten PDF &amp; DOCX notebook.
                </Text>
              </View>
            ) : processingState.status === 'failed' ? (
              <View style={styles.processingBox}>
                <Text style={[styles.processingStageText, { color: COLORS.error }]}>
                  {processingState.error?.message ||
                    'Unable to generate notes. Check your backend logs or API keys.'}
                </Text>
              </View>
            ) : (
              <ScrollView
                style={{ maxHeight: 320 }}
                showsVerticalScrollIndicator={false}
              >
                <View
                  style={[
                    styles.generatedPaper,
                    {
                      backgroundColor:
                        convertForm.paper === 'plain'
                          ? COLORS.paperPlainBg
                          : convertForm.paper === 'grid'
                          ? COLORS.paperGridBg
                          : COLORS.paperRuledBg,
                    },
                  ]}
                >
                  {convertForm.paper === 'ruled' && (
                    <View style={styles.generatedRedMargin} />
                  )}

                  <View style={styles.generatedHeaderBlock}>
                    <Text
                      style={[
                        styles.generatedHeaderText,
                        {
                          fontFamily: selectedStyle.fontBoldFamily,
                          color: selectedInk.color,
                        },
                      ]}
                    >
                      {processingState.resultNote?.content?.subject ||
                        convertForm.subject ||
                        'Study Notes'}{' '}
                      —{' '}
                      {processingState.resultNote?.title ||
                        convertForm.topic ||
                        'Notebook'}
                    </Text>
                    <Text
                      style={[
                        styles.generatedMetaLine,
                        { fontFamily: selectedStyle.fontFamily },
                      ]}
                    >
                      Tap any paragraph below to edit text before exporting
                    </Text>
                  </View>

                  {(processingState.resultNote?.content?.blocks || []).map(
                    (blk) => (
                      <TouchableOpacity
                        key={blk.id}
                        activeOpacity={0.75}
                        onPress={() => {
                          if (blk.text) {
                            setEditingBlockId(blk.id);
                            setEditingText(blk.text);
                          }
                        }}
                        style={{
                          marginBottom:
                            blk.type === 'heading' ||
                            blk.type === 'table' ||
                            blk.type === 'code' ||
                            blk.type === 'boxed_result'
                              ? 14
                              : 10,
                          marginTop: blk.type === 'heading' ? 6 : 0,
                        }}
                      >
                        {editingBlockId === blk.id ? (
                          <View style={{ gap: 6 }}>
                            <TextInput
                              value={editingText}
                              onChangeText={setEditingText}
                              multiline
                              style={styles.inlineEditInput}
                            />
                            <View style={{ flexDirection: 'row', gap: 10 }}>
                              <TouchableOpacity
                                onPress={handleSaveBlockEdit}
                                style={styles.inlineSaveBtn}
                              >
                                <Text style={styles.inlineSaveText}>
                                  Save &amp; Re-render
                                </Text>
                              </TouchableOpacity>
                              <TouchableOpacity
                                onPress={() => setEditingBlockId(null)}
                              >
                                <Text style={{ color: COLORS.secondary }}>
                                  Cancel
                                </Text>
                              </TouchableOpacity>
                            </View>
                          </View>
                        ) : blk.type === 'table' ? (
                          <View style={styles.tableBox}>
                            {(blk.rows || []).map((row, rIdx) => (
                              <View
                                key={rIdx}
                                style={[
                                  styles.tableRow,
                                  rIdx === 0 && styles.tableHeaderRow,
                                ]}
                              >
                                {row.map((cell, cIdx) => (
                                  <View
                                    key={cIdx}
                                    style={[
                                      styles.tableCellWrap,
                                      cIdx < row.length - 1 &&
                                        styles.tableCellBorderRight,
                                    ]}
                                  >
                                    <Text
                                      style={[
                                        styles.tableCell,
                                        {
                                          fontFamily:
                                            rIdx === 0
                                              ? selectedStyle.fontBoldFamily
                                              : selectedStyle.fontFamily,
                                          color: selectedInk.color,
                                        },
                                      ]}
                                    >
                                      {cell}
                                    </Text>
                                  </View>
                                ))}
                              </View>
                            ))}
                          </View>
                        ) : blk.type === 'bullet_list' ||
                          blk.type === 'numbered_list' ? (
                          <View style={{ gap: 6 }}>
                            {(blk.items || []).map((it, idx) => (
                              <View key={idx} style={styles.previewListRow}>
                                <Text
                                  style={[
                                    styles.previewListMarker,
                                    {
                                      fontFamily: selectedStyle.fontBoldFamily,
                                      color: selectedInk.color,
                                    },
                                  ]}
                                >
                                  {blk.type === 'bullet_list'
                                    ? '•'
                                    : `${idx + 1}.`}
                                </Text>
                                <Text
                                  style={[
                                    styles.generatedBodyText,
                                    styles.previewListBody,
                                    {
                                      fontFamily: selectedStyle.fontFamily,
                                      color: selectedInk.color,
                                    },
                                  ]}
                                >
                                  {it}
                                </Text>
                              </View>
                            ))}
                          </View>
                        ) : (
                          <Text
                            style={[
                              styles.generatedBodyText,
                              blk.type === 'heading' && styles.previewHeadingText,
                              blk.type === 'boxed_result' &&
                                styles.previewBoxedText,
                              {
                                fontFamily:
                                  blk.type === 'code'
                                    ? FONTS.regular
                                    : blk.type === 'heading' ||
                                      blk.type === 'boxed_result'
                                    ? selectedStyle.fontBoldFamily
                                    : selectedStyle.fontFamily,
                                fontSize:
                                  blk.type === 'heading'
                                    ? 18
                                    : blk.type === 'code'
                                    ? 13
                                    : 16,
                                color: selectedInk.color,
                              },
                            ]}
                          >
                            {blk.type === 'definition'
                              ? `${blk.term}: ${blk.text}`
                              : blk.type === 'boxed_result'
                              ? `∴ ${blk.text}`
                              : blk.text}
                          </Text>
                        )}
                      </TouchableOpacity>
                    )
                  )}
                </View>
              </ScrollView>
            )}

            {!processingState.active &&
              processingState.status === 'ready' && (
                <>
                  <Text style={styles.savedLibraryNote}>
                    Saved automatically in your Library · Open inside app:
                  </Text>
                  <View style={styles.exportRow}>
                    <TouchableOpacity
                      activeOpacity={0.85}
                      onPress={() => handleOpenInApp('pdf')}
                      style={styles.exportChip}
                    >
                      <MaterialIcons
                        name="picture-as-pdf"
                        size={18}
                        color={COLORS.primaryContainer}
                      />
                      <Text style={styles.exportChipText}>Open PDF</Text>
                    </TouchableOpacity>
                    <TouchableOpacity
                      activeOpacity={0.85}
                      onPress={() => handleOpenInApp('docx')}
                      style={styles.exportChip}
                    >
                      <MaterialIcons
                        name="description"
                        size={18}
                        color={COLORS.primaryContainer}
                      />
                      <Text style={styles.exportChipText}>Open DOCX</Text>
                    </TouchableOpacity>
                  </View>
                </>
              )}

            <View style={styles.sheetActions}>
              <TouchableOpacity
                activeOpacity={0.85}
                onPress={
                  processingState.status === 'ready'
                    ? handleApplyStyleReRender
                    : () => setPreviewModalVisible(false)
                }
                style={styles.sheetSecondaryBtn}
              >
                <Text style={styles.sheetSecondaryText}>
                  {processingState.status === 'ready'
                    ? 'Re-render Style'
                    : 'Close'}
                </Text>
              </TouchableOpacity>
              <TouchableOpacity
                activeOpacity={0.88}
                onPress={handleDoneToLibrary}
                style={styles.sheetPrimaryBtn}
              >
                <MaterialIcons
                  name="folder"
                  size={18}
                  color={COLORS.onPrimary}
                />
                <Text style={styles.sheetPrimaryText}>View in Library</Text>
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
  scroll: {
    flex: 1,
    backgroundColor: COLORS.surfaceTintOverlay,
  },
  scrollContent: {
    paddingHorizontal: SPACING.marginMobile,
    paddingTop: SPACING.sm,
  },
  statusRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 2,
    marginBottom: SPACING.md,
  },
  statusLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
  },
  statusText: {
    ...TYPOGRAPHY.labelSm,
    fontSize: 13,
    color: COLORS.secondary,
  },
  draftBadgePill: {
    backgroundColor: COLORS.surfaceContainer,
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: RADII.full,
  },
  draftBadgeText: {
    ...TYPOGRAPHY.caption,
    fontSize: 13,
    color: COLORS.primaryContainer,
  },
  section: {
    marginBottom: SPACING.lg,
  },
  sectionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: SPACING.sm,
    paddingHorizontal: 2,
  },
  sectionTitle: {
    ...TYPOGRAPHY.headlineSm,
    color: COLORS.onSurface,
  },
  sectionHint: {
    ...TYPOGRAPHY.caption,
    fontSize: 13,
    color: COLORS.secondary,
  },
  card: {
    backgroundColor: COLORS.surfaceContainerLowest,
    borderRadius: RADII.lg,
    padding: SPACING.md,
  },
  cardHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 4,
  },
  liveFormatRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 3,
  },
  liveFormatText: {
    ...TYPOGRAPHY.caption,
    fontSize: 13,
    color: COLORS.secondary,
  },
  cardSubtitle: {
    ...TYPOGRAPHY.bodySm,
    color: COLORS.secondary,
    marginBottom: SPACING.md,
  },
  previewBox: {
    backgroundColor: COLORS.surfaceContainerLow,
    borderRadius: RADII.md,
    padding: SPACING.sm,
    marginBottom: SPACING.lg,
    position: 'relative',
    overflow: 'hidden',
  },
  previewMarginLine: {
    position: 'absolute',
    left: 0,
    top: 0,
    bottom: 0,
    width: 4,
    backgroundColor: 'rgba(186, 26, 26, 0.4)',
  },
  previewInner: {
    paddingLeft: 10,
    gap: 3,
  },
  previewTopRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'baseline',
    gap: 8,
  },
  previewSubject: {
    fontSize: 17,
    flex: 1,
  },
  previewMetaText: {
    fontSize: 13,
    color: COLORS.secondary,
  },
  previewMidRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'baseline',
    gap: 8,
  },
  previewTopic: {
    fontSize: 15,
    color: COLORS.onSurface,
    flex: 1,
  },
  previewTeacher: {
    fontSize: 13,
    color: COLORS.secondary,
  },
  formStack: {
    gap: SPACING.md,
  },
  inputLabel: {
    ...TYPOGRAPHY.labelMd,
    color: COLORS.onSurface,
    marginBottom: 5,
  },
  textInput: {
    height: 48,
    paddingHorizontal: SPACING.md,
    borderRadius: RADII.md,
    backgroundColor: COLORS.surfaceContainerLow,
    ...TYPOGRAPHY.bodyMd,
    color: COLORS.onSurface,
  },
  twoColRow: {
    flexDirection: 'row',
    gap: SPACING.sm,
  },
  halfCol: {
    flex: 1,
  },
  handwritingList: {
    gap: SPACING.sm,
  },
  handwritingCard: {
    backgroundColor: COLORS.surfaceContainerLowest,
    borderRadius: RADII.lg,
    padding: SPACING.md,
    borderWidth: 2,
    borderColor: 'transparent',
  },
  selectedRing: {
    borderWidth: 2,
    borderColor: COLORS.primaryContainer,
  },
  hwTopRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 4,
  },
  hwTitleGroup: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  hwTitle: {
    ...TYPOGRAPHY.labelLg,
  },
  checkBadge: {
    width: 20,
    height: 20,
    borderRadius: 10,
    backgroundColor: COLORS.primaryContainer,
    alignItems: 'center',
    justifyContent: 'center',
  },
  hwFontLabel: {
    ...TYPOGRAPHY.caption,
    fontSize: 13,
    color: COLORS.secondary,
  },
  hwSample: {
    paddingTop: 4,
    lineHeight: 24,
  },
  paperGrid: {
    flexDirection: 'row',
    gap: SPACING.sm,
  },
  paperCard: {
    flex: 1,
    padding: 10,
    borderRadius: RADII.lg,
    backgroundColor: COLORS.surfaceContainerLowest,
    borderWidth: 2,
    borderColor: 'transparent',
  },
  paperSwatch: {
    width: '100%',
    height: 64,
    borderRadius: RADII.md,
    marginBottom: 8,
    overflow: 'hidden',
    position: 'relative',
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: COLORS.outlineVariant,
  },
  paperSwatchCenter: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  swatchRedMargin: {
    position: 'absolute',
    left: 12,
    top: 0,
    bottom: 0,
    width: 1.5,
    backgroundColor: COLORS.marginRed,
  },
  swatchRuledLines: {
    flex: 1,
    justifyContent: 'space-between',
    paddingVertical: 8,
    paddingLeft: 16,
  },
  swatchRuledLine: {
    height: 1,
    width: '100%',
    backgroundColor: COLORS.ruledBlue,
  },
  plainSwatchLabel: {
    fontFamily: FONTS.medium,
    fontSize: 11,
    color: COLORS.outline,
  },
  gridSwatchWrap: {
    padding: 4,
    gap: 2,
  },
  gridSwatchRow: {
    flex: 1,
    flexDirection: 'row',
    gap: 2,
  },
  gridSwatchCell: {
    flex: 1,
    backgroundColor: COLORS.surfaceContainerHigh,
    borderRadius: 1,
  },
  paperTitle: {
    ...TYPOGRAPHY.labelSm,
    fontFamily: FONTS.semiBold,
    fontSize: 13,
  },
  paperSub: {
    fontFamily: FONTS.regular,
    fontSize: 11,
    color: COLORS.secondary,
    marginTop: 1,
  },
  inkGrid: {
    flexDirection: 'row',
    gap: SPACING.sm,
  },
  inkCard: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    padding: SPACING.md,
    borderRadius: RADII.lg,
    backgroundColor: COLORS.surfaceContainerLowest,
    borderWidth: 2,
    borderColor: 'transparent',
  },
  inkDot: {
    width: 22,
    height: 22,
    borderRadius: 11,
    alignItems: 'center',
    justifyContent: 'center',
  },
  inkMeta: {
    flex: 1,
    minWidth: 0,
  },
  inkTitle: {
    ...TYPOGRAPHY.labelMd,
  },
  inkSub: {
    ...TYPOGRAPHY.caption,
    fontSize: 12,
    color: COLORS.secondary,
  },
  segmentedContainer: {
    backgroundColor: COLORS.surfaceContainerHighest,
    padding: 4,
    borderRadius: RADII.lg,
    flexDirection: 'row',
    gap: 4,
  },
  segmentedTab: {
    flex: 1,
    paddingVertical: 10,
    paddingHorizontal: 6,
    borderRadius: RADII.md,
    alignItems: 'center',
    justifyContent: 'center',
  },
  segmentedTabActive: {
    backgroundColor: COLORS.surfaceContainerLowest,
  },
  segmentedTabText: {
    ...TYPOGRAPHY.labelSm,
    fontSize: 13,
    color: COLORS.secondary,
  },
  segmentedTabTextActive: {
    fontFamily: FONTS.semiBold,
    color: COLORS.primaryContainer,
  },
  densityDescRow: {
    marginTop: 8,
    paddingHorizontal: 2,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  densityDescText: {
    ...TYPOGRAPHY.caption,
    fontSize: 13,
    color: COLORS.secondary,
    flex: 1,
  },
  sourceHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: SPACING.sm,
  },
  sourceTitle: {
    ...TYPOGRAPHY.labelLg,
    color: COLORS.onSurface,
  },
  sourceBadge: {
    backgroundColor: COLORS.secondaryContainer,
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: RADII.full,
  },
  sourceBadgeText: {
    ...TYPOGRAPHY.caption,
    fontSize: 12,
    fontFamily: FONTS.semiBold,
    color: COLORS.onSecondaryContainer,
  },
  sourceGrid: {
    flexDirection: 'row',
    gap: SPACING.xs,
  },
  sourceThumbWrap: {
    flex: 1,
    maxWidth: '24%',
    aspectRatio: 3 / 4,
    borderRadius: RADII.md,
    backgroundColor: COLORS.surfaceContainerHigh,
    overflow: 'hidden',
    position: 'relative',
  },
  sourceThumbImg: {
    width: '100%',
    height: '100%',
  },
  sourcePageTag: {
    position: 'absolute',
    bottom: 4,
    right: 4,
    backgroundColor: 'rgba(22, 28, 39, 0.8)',
    paddingHorizontal: 4,
    paddingVertical: 1,
    borderRadius: 4,
  },
  sourcePageTagText: {
    fontFamily: FONTS.regular,
    fontSize: 10,
    color: COLORS.surface,
  },
  sourceMoreTile: {
    flex: 1,
    maxWidth: '24%',
    aspectRatio: 3 / 4,
    borderRadius: RADII.md,
    backgroundColor: COLORS.surfaceContainerHigh,
    alignItems: 'center',
    justifyContent: 'center',
  },
  sourceMoreCount: {
    ...TYPOGRAPHY.headlineSm,
    color: COLORS.primary,
  },
  sourceMoreLabel: {
    fontFamily: FONTS.regular,
    fontSize: 11,
    color: COLORS.secondary,
  },
  bottomDock: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    backgroundColor: COLORS.surfaceContainerLowest,
    paddingHorizontal: SPACING.marginMobile,
    paddingTop: 12,
    alignItems: 'center',
  },
  convertBtn: {
    width: '100%',
    height: 52,
    borderRadius: RADII.btn,
    backgroundColor: COLORS.primaryContainer,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
  },
  convertBtnText: {
    ...TYPOGRAPHY.labelLg,
    color: COLORS.onPrimary,
  },
  retakeLinkBtn: {
    height: 38,
    paddingHorizontal: 16,
    marginTop: 4,
    alignItems: 'center',
    justifyContent: 'center',
  },
  retakeLinkText: {
    ...TYPOGRAPHY.labelSm,
    color: COLORS.secondary,
  },
  sheetBackdrop: {
    flex: 1,
    backgroundColor: 'rgba(22, 28, 39, 0.55)',
    justifyContent: 'flex-end',
  },
  sheetCard: {
    backgroundColor: COLORS.surfaceContainerLowest,
    borderTopLeftRadius: RADII.xl,
    borderTopRightRadius: RADII.xl,
    padding: SPACING.lg,
    paddingBottom: 32,
  },
  sheetTopRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: SPACING.sm,
  },
  sheetReadyPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: COLORS.surfaceContainerLow,
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: RADII.full,
  },
  sheetReadyText: {
    ...TYPOGRAPHY.labelSm,
    fontSize: 12,
    color: COLORS.optimalGreen,
  },
  sheetTitle: {
    ...TYPOGRAPHY.headlineMd,
    color: COLORS.onSurface,
    marginBottom: SPACING.md,
  },
  generatedPaper: {
    borderRadius: RADII.lg,
    padding: SPACING.md,
    paddingLeft: 24,
    borderWidth: 1,
    borderColor: COLORS.outlineVariant,
    position: 'relative',
    marginBottom: SPACING.lg,
  },
  generatedRedMargin: {
    position: 'absolute',
    left: 14,
    top: 0,
    bottom: 0,
    width: 1.5,
    backgroundColor: COLORS.marginRed,
  },
  generatedHeaderBlock: {
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: COLORS.ruledBlue,
    paddingBottom: 8,
    marginBottom: 10,
  },
  generatedHeaderText: {
    fontSize: 17,
  },
  generatedMetaLine: {
    fontSize: 13,
    color: COLORS.secondary,
    marginTop: 2,
  },
  generatedBodyText: {
    fontSize: 16,
    lineHeight: 24,
  },
  tableBox: {
    borderWidth: 1,
    borderColor: COLORS.ruledBlue,
    borderRadius: 6,
    overflow: 'hidden',
    marginVertical: 4,
  },
  tableRow: {
    flexDirection: 'row',
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: COLORS.ruledBlue,
  },
  tableHeaderRow: {
    backgroundColor: 'rgba(191, 208, 234, 0.25)',
  },
  tableCellWrap: {
    flex: 1,
    paddingHorizontal: 8,
    paddingVertical: 7,
  },
  tableCellBorderRight: {
    borderRightWidth: StyleSheet.hairlineWidth,
    borderRightColor: COLORS.ruledBlue,
  },
  tableCell: {
    fontSize: 13.5,
    lineHeight: 20,
  },
  previewListRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 8,
  },
  previewListMarker: {
    width: 24,
    fontSize: 15,
    lineHeight: 24,
  },
  previewListBody: {
    flex: 1,
  },
  previewHeadingText: {
    textDecorationLine: 'underline',
    lineHeight: 26,
  },
  previewBoxedText: {
    borderWidth: 1,
    borderColor: COLORS.primaryContainer,
    borderRadius: 6,
    padding: 8,
    backgroundColor: 'rgba(255,255,255,0.65)',
  },
  sheetActions: {
    flexDirection: 'row',
    gap: SPACING.sm,
  },
  sheetSecondaryBtn: {
    flex: 1,
    height: 48,
    borderRadius: RADII.btn,
    backgroundColor: COLORS.secondaryContainer,
    alignItems: 'center',
    justifyContent: 'center',
  },
  sheetSecondaryText: {
    ...TYPOGRAPHY.labelMd,
    color: COLORS.onSecondaryFixed,
  },
  sheetPrimaryBtn: {
    flex: 1,
    height: 48,
    borderRadius: RADII.btn,
    backgroundColor: COLORS.primaryContainer,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
  },
  sheetPrimaryText: {
    ...TYPOGRAPHY.labelMd,
    color: COLORS.onPrimary,
  },
  processingBox: {
    paddingVertical: 28,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 10,
    marginBottom: SPACING.md,
  },
  processingStageText: {
    ...TYPOGRAPHY.labelMd,
    color: COLORS.onSurface,
    textAlign: 'center',
  },
  processingHint: {
    ...TYPOGRAPHY.caption,
    fontSize: 13,
    color: COLORS.secondary,
    textAlign: 'center',
    paddingHorizontal: 12,
  },
  exportRow: {
    flexDirection: 'row',
    gap: SPACING.sm,
    marginBottom: SPACING.md,
  },
  savedLibraryNote: {
    ...TYPOGRAPHY.caption,
    fontSize: 12.5,
    color: COLORS.optimalGreen,
    fontFamily: FONTS.semiBold,
    marginBottom: 8,
    textAlign: 'center',
  },
  exportChip: {
    flex: 1,
    height: 44,
    borderRadius: RADII.md,
    backgroundColor: COLORS.surfaceContainer,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
  },
  exportChipText: {
    ...TYPOGRAPHY.labelSm,
    fontSize: 13,
    color: COLORS.primaryContainer,
  },
  inlineEditInput: {
    borderWidth: 1,
    borderColor: COLORS.primaryContainer,
    borderRadius: RADII.md,
    padding: 8,
    backgroundColor: COLORS.surfaceContainerLowest,
    ...TYPOGRAPHY.bodySm,
    color: COLORS.onSurface,
  },
  inlineSaveBtn: {
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: RADII.sm,
    backgroundColor: COLORS.primaryContainer,
  },
  inlineSaveText: {
    fontFamily: FONTS.semiBold,
    fontSize: 12,
    color: COLORS.onPrimary,
  },
});
