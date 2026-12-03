import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useRef,
  useState,
} from 'react';
import { Linking, Platform } from 'react-native';
import { File, Paths } from 'expo-file-system';
import * as ImagePicker from 'expo-image-picker';
import * as Sharing from 'expo-sharing';
import { apiClient, mapFrontendOptionsToApi } from '../api/client';

export const MAX_PHOTOS_PER_BATCH = 10;
export const MAX_CONVERSIONS_LIMIT = 10;

const NotesContext = createContext(null);

function formatTodayDate() {
  return new Date().toLocaleDateString('en-GB', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  });
}

function mapBackendNoteToCard(apiNote) {
  const ink = apiNote.options?.ink || 'blue';
  const paper = apiNote.options?.paper || 'ruled';
  const subject = apiNote.options?.header?.subject || 'Class Notes';
  const className = apiNote.options?.header?.class || 'Notebook';
  const created = apiNote.created_at
    ? new Date(apiNote.created_at).toLocaleDateString('en-GB', {
        day: '2-digit',
        month: 'short',
      })
    : 'Recent';

  const pageCount = Math.max(1, apiNote.page_count ?? 1);

  return {
    id: apiNote.id,
    topicId: apiNote.topic_id,
    title: apiNote.title || 'Untitled Notes',
    subtitle: `${subject} · ${className}`,
    inkLabel: ink === 'black' ? 'Classic Black' : 'Neat Blue',
    pages: pageCount,
    date: created,
    status: apiNote.status,
    previewType: 'code',
    pageRange: `p. 1-${pageCount}`,
    lines: [subject, apiNote.title || 'Handwritten Sheet'],
    hasRedMargin: paper === 'ruled',
    thumbnailUrl: apiNote.thumbnail_url || null,
  };
}

export function NotesProvider({ children }) {
  const [capturedPages, setCapturedPages] = useState([]);
  const [selectedPageIndex, setSelectedPageIndex] = useState(0);
  const [topicTitle, setTopicTitle] = useState('');
  const [savedNotes, setSavedNotes] = useState([]);
  const [topics, setTopics] = useState([]);
  const [loadingNotes, setLoadingNotes] = useState(true);
  const [backendConnected, setBackendConnected] = useState(false);
  const [backendError, setBackendError] = useState(null);
  const [quotaInfo, setQuotaInfo] = useState(null);

  const [processingState, setProcessingState] = useState({
    active: false,
    noteId: null,
    status: null,
    stage: 'preparing',
    current: 0,
    total: 0,
    error: null,
    resultNote: null,
  });

  const pollTimerRef = useRef(null);

  const [convertForm, setConvertForm] = useState({
    subject: '',
    topic: '',
    teacher: 'Mrs. Kaur',
    classSemester: '',
    date: formatTodayDate(),
    handwriting: 'neat',
    paper: 'ruled',
    ink: 'blue',
    density: 'full',
  });

  const refreshLibrary = useCallback(async () => {
    setLoadingNotes(true);
    try {
      await apiClient.ensureDevice();
      const [notesRes, topicsRes, quotaRes] = await Promise.all([
        apiClient.listNotes({ limit: 30 }),
        apiClient.listTopics(),
        apiClient.getQuota().catch(() => null),
      ]);
      setBackendConnected(true);
      setBackendError(null);
      setTopics(Array.isArray(topicsRes?.topics) ? topicsRes.topics : []);
      setSavedNotes(
        Array.isArray(notesRes?.items)
          ? notesRes.items.map(mapBackendNoteToCard)
          : []
      );
      if (quotaRes) {
        setQuotaInfo(quotaRes);
      }
    } catch (err) {
      setBackendConnected(false);
      setBackendError(
        err?.message || 'Unable to connect to NoteDesk backend server.'
      );
    } finally {
      setLoadingNotes(false);
    }
  }, []);

  useEffect(() => {
    void refreshLibrary();
    return () => {
      if (pollTimerRef.current) {
        clearInterval(pollTimerRef.current);
      }
    };
  }, [refreshLibrary]);

  const clearCapturedBatch = () => {
    setCapturedPages([]);
    setSelectedPageIndex(0);
  };

  const addCapturedPhoto = ({
    uri,
    width = null,
    height = null,
    mimeType = 'image/jpeg',
    fileName = null,
  }) => {
    if (!uri) return { added: false, reason: 'missing_uri' };
    if (capturedPages.length >= MAX_PHOTOS_PER_BATCH) {
      return { added: false, reason: 'limit_reached' };
    }
    setCapturedPages((prev) => {
      if (prev.length >= MAX_PHOTOS_PER_BATCH) {
        return prev;
      }
      const nextNum = prev.length + 1;
      const newPage = {
        id: `p-${Date.now()}-${nextNum}`,
        label: `P${nextNum}`,
        uri,
        thumbUri: uri,
        mimeType,
        width,
        height,
        ocrTitle: fileName || `Captured Page ${nextNum}`,
        ocrMeta:
          width && height
            ? `${width} × ${height} px · Ready for OCR`
            : `Photo ${nextNum} · Ready for OCR`,
        qualityScore: 'Ready for AI',
        rotation: 0,
      };
      const updated = [...prev, newPage];
      setSelectedPageIndex(updated.length - 1);
      return updated;
    });
    return { added: true };
  };

  const pickGalleryPhotos = async ({ append = false } = {}) => {
    try {
      const remainingSlots = MAX_PHOTOS_PER_BATCH - (append ? capturedPages.length : 0);
      if (remainingSlots <= 0) {
        return {
          picked: false,
          reason: 'limit_reached',
          message: `You can upload and convert up to ${MAX_PHOTOS_PER_BATCH} photos in one conversion.`,
        };
      }

      const perm = await ImagePicker.requestMediaLibraryPermissionsAsync();
      if (!perm.granted) {
        return { picked: false, reason: 'permission_denied' };
      }
      const res = await ImagePicker.launchImageLibraryAsync({
        mediaTypes: ['images'],
        allowsMultipleSelection: true,
        selectionLimit: remainingSlots,
        quality: 0.88,
      });
      if (res.canceled || !res.assets?.length) {
        return { picked: false, reason: 'cancelled' };
      }

      const capped = res.assets.length > remainingSlots;
      const acceptedAssets = res.assets.slice(0, remainingSlots);

      setCapturedPages((prev) => {
        const baseList = append ? prev : [];
        const startIdx = baseList.length;
        const mapped = acceptedAssets.map((asset, idx) => {
          const pageNum = startIdx + idx + 1;
          return {
            id: `gal-${Date.now()}-${pageNum}`,
            label: `P${pageNum}`,
            uri: asset.uri,
            thumbUri: asset.uri,
            mimeType: asset.mimeType || 'image/jpeg',
            width: asset.width ?? null,
            height: asset.height ?? null,
            ocrTitle: asset.fileName || `Selected Page ${pageNum}`,
            ocrMeta:
              asset.width && asset.height
                ? `${asset.width} × ${asset.height} px · Ready for OCR`
                : `Photo ${pageNum} · Ready for OCR`,
            qualityScore: 'Ready for AI',
            rotation: 0,
          };
        });
        const merged = [...baseList, ...mapped].slice(0, MAX_PHOTOS_PER_BATCH);
        setSelectedPageIndex(append ? startIdx : 0);
        return merged;
      });

      return { picked: true, count: acceptedAssets.length, capped };
    } catch (err) {
      return {
        picked: false,
        reason: 'error',
        message: err?.message || 'Unable to open photo library',
      };
    }
  };

  const rotateActivePage = () => {
    setCapturedPages((prev) =>
      prev.map((page, idx) =>
        idx === selectedPageIndex
          ? { ...page, rotation: (page.rotation + 90) % 360 }
          : page
      )
    );
  };

  const moveCapturedPage = (index, direction) => {
    const target = index + direction;
    if (target < 0 || target >= capturedPages.length) return;
    setCapturedPages((prev) => {
      const copy = [...prev];
      const temp = copy[index];
      copy[index] = copy[target];
      copy[target] = temp;
      return copy.map((p, idx) => ({ ...p, label: `P${idx + 1}` }));
    });
    setSelectedPageIndex(target);
  };

  const deleteActivePage = () => {
    if (capturedPages.length === 0) return false;
    setCapturedPages((prev) => {
      const next = prev.filter((_, idx) => idx !== selectedPageIndex);
      return next.map((p, idx) => ({ ...p, label: `P${idx + 1}` }));
    });
    setSelectedPageIndex((prevIdx) => Math.max(0, prevIdx - 1));
    return true;
  };

  const updateConvertField = (key, value) => {
    setConvertForm((prev) => ({ ...prev, [key]: value }));
    if (key === 'topic') {
      setTopicTitle(value);
    }
  };

  const stopPolling = () => {
    if (pollTimerRef.current) {
      clearInterval(pollTimerRef.current);
      pollTimerRef.current = null;
    }
  };

  const pollNoteUntilSettled = useCallback(
    (noteId) => {
      stopPolling();
      const pollOnce = async () => {
        try {
          const detail = await apiClient.getNote(noteId);
          setProcessingState({
            active: detail.status !== 'ready' && detail.status !== 'failed',
            noteId: detail.id,
            status: detail.status,
            stage: detail.progress?.stage || 'preparing',
            current: detail.progress?.current ?? 0,
            total: detail.progress?.total ?? 0,
            error: detail.error || null,
            resultNote: detail,
          });
          if (detail.status === 'ready' || detail.status === 'failed') {
            stopPolling();
            void refreshLibrary();
          }
        } catch (err) {
          setProcessingState((prev) => ({
            ...prev,
            active: false,
            status: 'failed',
            error: {
              code: err?.code || 'NETWORK_ERROR',
              message: err?.message || 'Lost connection while polling note status',
            },
          }));
          stopPolling();
        }
      };

      void pollOnce();
      pollTimerRef.current = setInterval(() => {
        void pollOnce();
      }, 2000);
    },
    [refreshLibrary]
  );

  const startConversion = async () => {
    if (capturedPages.length === 0) {
      const err = new Error('Please capture or choose at least one photo first.');
      return { mode: 'error', error: err };
    }
    if (capturedPages.length > MAX_PHOTOS_PER_BATCH) {
      const err = new Error(
        `You can upload and convert up to ${MAX_PHOTOS_PER_BATCH} photos in one conversion.`
      );
      return { mode: 'error', error: err };
    }

    setProcessingState({
      active: true,
      noteId: null,
      status: 'queued',
      stage: 'preparing',
      current: 0,
      total: capturedPages.length,
      error: null,
      resultNote: null,
    });

    try {
      await apiClient.ensureDevice();

      const primaryMime = capturedPages[0]?.mimeType || 'image/jpeg';
      const allowedMime = ['image/jpeg', 'image/png', 'image/webp'].includes(
        primaryMime
      )
        ? primaryMime
        : 'image/jpeg';

      const signed = await apiClient.signUploads({
        count: capturedPages.length,
        content_type: allowedMime,
      });

      const uploadedPaths = [];
      for (let i = 0; i < capturedPages.length; i += 1) {
        const page = capturedPages[i];
        const target = signed.files[i];
        setProcessingState((prev) => ({
          ...prev,
          stage: `uploading (${i + 1}/${capturedPages.length})`,
          current: i,
          total: capturedPages.length,
        }));
        await apiClient.uploadPhotoToSignedUrl(
          target.signed_url,
          page.uri,
          allowedMime
        );
        uploadedPaths.push(target.path);
      }

      const explicitTopic = convertForm.topic.trim() || topicTitle.trim();
      const desiredTopic =
        explicitTopic ||
        convertForm.subject.trim() ||
        `Notes ${formatTodayDate()}`;

      let topicObj = topics.find(
        (t) => t.title.toLowerCase() === desiredTopic.toLowerCase()
      );
      if (!topicObj) {
        topicObj = await apiClient.createTopic({
          title: desiredTopic,
          subject: convertForm.subject.trim() || null,
        });
        setTopics((prev) => [topicObj, ...prev]);
      }

      const idemKey = `note-${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;
      const created = await apiClient.createNote(
        {
          topic_id: topicObj.id,
          title: explicitTopic || undefined,
          image_paths: uploadedPaths,
          options: mapFrontendOptionsToApi({
            ...convertForm,
            topic: explicitTopic,
          }),
        },
        idemKey
      );

      // Immediately save/register the created note in Library & update quota
      void refreshLibrary();
      pollNoteUntilSettled(created.note_id);
      return { mode: 'remote', noteId: created.note_id };
    } catch (err) {
      if (err?.status === 429) {
        void refreshLibrary();
      }
      setProcessingState({
        active: false,
        noteId: null,
        status: 'failed',
        stage: 'preparing',
        current: 0,
        total: capturedPages.length,
        error: {
          code: err?.code || 'INTERNAL',
          message: err?.message || 'Could not start note generation',
        },
        resultNote: null,
      });
      return { mode: 'error', error: err };
    }
  };

  const openNoteDetail = async (noteId) => {
    try {
      const detail = await apiClient.getNote(noteId);
      setProcessingState({
        active: detail.status !== 'ready' && detail.status !== 'failed',
        noteId: detail.id,
        status: detail.status,
        stage: detail.progress?.stage || 'finalising',
        current: detail.progress?.current ?? 0,
        total: detail.progress?.total ?? 0,
        error: detail.error || null,
        resultNote: detail,
      });
      if (detail.status !== 'ready' && detail.status !== 'failed') {
        pollNoteUntilSettled(noteId);
      }
      return detail;
    } catch {
      return null;
    }
  };

  const saveEditedContent = async (noteId, baseVersion, blocks, title) => {
    const res = await apiClient.patchNoteContent(noteId, {
      base_version: baseVersion,
      title,
      blocks,
    });
    pollNoteUntilSettled(res.note_id);
    return res;
  };

  const reRenderNote = async (noteId, options) => {
    const res = await apiClient.renderNote(noteId, { options });
    pollNoteUntilSettled(res.note_id);
    return res;
  };

  const fetchNoteDocumentForViewer = async (noteId, format = 'pdf') => {
    const preview = await apiClient.getNotePreview(noteId, format);
    let localUri = null;
    let pdfBase64 = null;

    if (format === 'pdf' && preview?.signed_url && Platform.OS !== 'web') {
      try {
        const safeName = `notedesk-${noteId.slice(0, 8)}.pdf`;
        const destination = new File(Paths.cache, safeName);
        const downloaded = await File.downloadFileAsync(
          preview.signed_url,
          destination,
          { idempotent: true }
        );
        localUri = downloaded.uri;
        if (Platform.OS === 'android') {
          pdfBase64 = await Promise.resolve(downloaded.base64());
        }
      } catch {
        // Fallback smoothly to HTML preview in DocumentViewerScreen
      }
    }

    return {
      ...preview,
      localUri,
      pdfBase64,
    };
  };

  const downloadExport = async (noteId, format) => {
    const res = await apiClient.exportNote(noteId, format);
    if (!res?.url) {
      throw new Error(`No download URL returned for ${format}`);
    }

    if (Platform.OS === 'web') {
      await Linking.openURL(res.url);
      return res;
    }

    try {
      const safeName = `notedesk-${noteId.slice(0, 8)}.${format}`;
      const destination = new File(Paths.cache, safeName);
      const downloaded = await File.downloadFileAsync(res.url, destination, {
        idempotent: true,
      });

      const canShare = await Sharing.isAvailableAsync();
      if (canShare) {
        await Sharing.shareAsync(downloaded.uri, {
          mimeType:
            format === 'pdf'
              ? 'application/pdf'
              : 'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
          dialogTitle: `Save ${format.toUpperCase()}`,
        });
        return { ...res, localUri: downloaded.uri };
      }
    } catch {
      // Fallback to opening signed URL directly in browser/viewer
    }

    await Linking.openURL(res.url);
    return res;
  };

  const deleteNoteById = async (noteId) => {
    const previous = savedNotes;
    setSavedNotes((prev) => prev.filter((n) => n.id !== noteId));
    if (
      processingState.noteId === noteId ||
      processingState.resultNote?.id === noteId
    ) {
      stopPolling();
      setProcessingState({
        active: false,
        noteId: null,
        status: null,
        stage: 'preparing',
        current: 0,
        total: 0,
        error: null,
        resultNote: null,
      });
    }
    try {
      await apiClient.deleteNote(noteId);
      void refreshLibrary();
    } catch (err) {
      setSavedNotes(previous);
      void refreshLibrary();
      throw err;
    }
  };

  const clearDeviceData = async () => {
    await apiClient.deleteMyDeviceData();
    setTopics([]);
    setSavedNotes([]);
    setQuotaInfo(null);
    setCapturedPages([]);
    setSelectedPageIndex(0);
    await refreshLibrary();
  };

  return (
    <NotesContext.Provider
      value={{
        capturedPages,
        selectedPageIndex,
        setSelectedPageIndex,
        topicTitle,
        setTopicTitle,
        savedNotes,
        topics,
        loadingNotes,
        backendConnected,
        backendError,
        quotaInfo,
        convertForm,
        processingState,
        refreshLibrary,
        clearCapturedBatch,
        updateConvertField,
        addCapturedPhoto,
        pickGalleryPhotos,
        rotateActivePage,
        moveCapturedPage,
        deleteActivePage,
        startConversion,
        openNoteDetail,
        saveEditedContent,
        reRenderNote,
        fetchNoteDocumentForViewer,
        downloadExport,
        deleteNoteById,
        clearDeviceData,
      }}
    >
      {children}
    </NotesContext.Provider>
  );
}

export function useNotes() {
  const ctx = useContext(NotesContext);
  if (!ctx) {
    throw new Error('useNotes must be used within a NotesProvider');
  }
  return ctx;
}
