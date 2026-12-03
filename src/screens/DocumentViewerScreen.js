import React, { useEffect, useMemo, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  Image,
  Platform,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { Paths } from 'expo-file-system';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { MaterialIcons } from '@expo/vector-icons';
import { WebView } from 'react-native-webview';
import { useNotes } from '../context/NotesContext';
import { ASSETS } from '../data/mockNotes';
import { COLORS, FONTS, RADII, SHADOWS, SPACING, TYPOGRAPHY } from '../theme/tokens';

function buildAndroidPdfJsHtml(pdfBase64, fallbackHtml) {
  const safeBase64 = JSON.stringify(pdfBase64 || '');
  const safeFallback = JSON.stringify(fallbackHtml || '');

  return `<!doctype html>
<html>
<head>
<meta charset="utf-8" />
<meta name="viewport" content="width=device-width, initial-scale=1.0, maximum-scale=4.0" />
<style>
  * { box-sizing: border-box; }
  body { margin: 0; padding: 12px; background: #E2E8F0; font-family: -apple-system, BlinkMacSystemFont, sans-serif; }
  #status { text-align: center; font-size: 13px; color: #334155; margin: 12px 0; font-weight: 600; }
  .page-wrap { max-width: 780px; margin: 0 auto 14px auto; background: #fff; border-radius: 6px; overflow: hidden; box-shadow: 0 3px 12px rgba(15,23,42,0.16); }
  .page-label { padding: 6px 12px; background: #F1F5F9; color: #475569; font-size: 11.5px; font-weight: 700; border-bottom: 1px solid #CBD5E1; }
  canvas { width: 100%; height: auto; display: block; }
  #fallback { display: none; }
</style>
</head>
<body>
  <div id="status">Rendering PDF pages...</div>
  <div id="pages"></div>
  <div id="fallback"></div>
  <script src="https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.min.js"></script>
  <script>
    (function () {
      var b64 = ${safeBase64};
      var fallbackHtml = ${safeFallback};
      function showFallback(reason) {
        var st = document.getElementById('status');
        st.style.display = 'none';
        if (fallbackHtml) {
          document.open();
          document.write(fallbackHtml);
          document.close();
        } else {
          st.style.display = 'block';
          st.textContent = reason || 'Unable to render PDF preview.';
        }
      }
      if (!b64 || typeof window.pdfjsLib === 'undefined') {
        showFallback();
        return;
      }
      try {
        window.pdfjsLib.GlobalWorkerOptions.workerSrc = 'https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.worker.min.js';
        var raw = atob(b64);
        var bytes = new Uint8Array(raw.length);
        for (var i = 0; i < raw.length; i++) bytes[i] = raw.charCodeAt(i);
        window.pdfjsLib.getDocument({ data: bytes }).promise.then(async function (pdf) {
          var pagesEl = document.getElementById('pages');
          var st = document.getElementById('status');
          st.textContent = 'PDF Document · ' + pdf.numPages + (pdf.numPages === 1 ? ' page' : ' pages');
          var dpr = Math.min(window.devicePixelRatio || 2, 2.5);
          for (var num = 1; num <= pdf.numPages; num++) {
            var page = await pdf.getPage(num);
            var vp = page.getViewport({ scale: 1.5 * dpr });
            var wrap = document.createElement('div');
            wrap.className = 'page-wrap';
            var label = document.createElement('div');
            label.className = 'page-label';
            label.textContent = 'Page ' + num + ' of ' + pdf.numPages;
            var canvas = document.createElement('canvas');
            canvas.width = vp.width;
            canvas.height = vp.height;
            wrap.appendChild(label);
            wrap.appendChild(canvas);
            pagesEl.appendChild(wrap);
            await page.render({ canvasContext: canvas.getContext('2d'), viewport: vp }).promise;
          }
        }).catch(function () {
          showFallback();
        });
      } catch (e) {
        showFallback();
      }
    })();
  </script>
</body>
</html>`;
}

export default function DocumentViewerScreen({ navigation, route }) {
  const insets = useSafeAreaInsets();
  const { fetchNoteDocumentForViewer, downloadExport } = useNotes();

  const noteId = route?.params?.noteId;
  const noteTitle = route?.params?.title || 'Handwritten Notebook';
  const initialFormat = route?.params?.initialFormat === 'docx' ? 'docx' : 'pdf';

  const [format, setFormat] = useState(initialFormat);
  const [loading, setLoading] = useState(true);
  const [sharing, setSharing] = useState(false);
  const [errorMsg, setErrorMsg] = useState(null);
  const [docData, setDocData] = useState(null);
  const [reloadTick, setReloadTick] = useState(0);

  const handleSelectFormat = (nextFormat) => {
    if (nextFormat === format) return;
    setLoading(true);
    setErrorMsg(null);
    setFormat(nextFormat);
  };

  const handleRetry = () => {
    setLoading(true);
    setErrorMsg(null);
    setReloadTick((t) => t + 1);
  };

  useEffect(() => {
    let cancelled = false;
    if (!noteId) {
      Promise.resolve().then(() => {
        if (!cancelled) {
          setErrorMsg('Missing note identifier.');
          setLoading(false);
        }
      });
      return () => {
        cancelled = true;
      };
    }

    fetchNoteDocumentForViewer(noteId, format)
      .then((res) => {
        if (!cancelled) {
          setDocData(res);
          setErrorMsg(null);
          setLoading(false);
        }
      })
      .catch((err) => {
        if (!cancelled) {
          setErrorMsg(
            err?.message || `Unable to open ${format.toUpperCase()} document.`
          );
          setLoading(false);
        }
      });

    return () => {
      cancelled = true;
    };
  }, [fetchNoteDocumentForViewer, format, noteId, reloadTick]);

  const handleShareOptional = async () => {
    if (!noteId || sharing) return;
    setSharing(true);
    try {
      await downloadExport(noteId, format);
    } catch (err) {
      Alert.alert(
        'Export Error',
        err?.message || `Could not share ${format.toUpperCase()} copy`
      );
    } finally {
      setSharing(false);
    }
  };

  const webViewSource = useMemo(() => {
    if (!docData) return null;
    if (format === 'pdf') {
      if (Platform.OS === 'ios' && docData.localUri) {
        return { uri: docData.localUri };
      }
      if (Platform.OS === 'android' && docData.pdfBase64) {
        return { html: buildAndroidPdfJsHtml(docData.pdfBase64, docData.html) };
      }
      if (docData.html) {
        return { html: docData.html };
      }
      if (docData.signed_url) {
        return { uri: docData.signed_url };
      }
      return null;
    }

    // DOCX renders via mammoth Word-layout HTML directly in WebView on all platforms
    if (docData.html) {
      return { html: docData.html };
    }
    if (Platform.OS === 'ios' && docData.signed_url) {
      return { uri: docData.signed_url };
    }
    return null;
  }, [docData, format]);

  return (
    <View style={[styles.screen, { paddingTop: insets.top }]}>
      {/* Custom Document Header */}
      <View style={styles.header}>
        <TouchableOpacity
          accessibilityLabel="Go back"
          onPress={() => navigation.goBack()}
          style={styles.iconBtn}
        >
          <MaterialIcons name="arrow-back" size={22} color={COLORS.onSurface} />
        </TouchableOpacity>

        <Image
          source={ASSETS.logoSource}
          style={{ width: 28, height: 28 }}
          resizeMode="contain"
        />

        <View style={styles.titleBlock}>
          <Text style={styles.headerTitle} numberOfLines={1}>
            {docData?.title || noteTitle}
          </Text>
          <Text style={styles.headerSub}>
            Notes AI · In-app {format.toUpperCase()} reader
          </Text>
        </View>

        <TouchableOpacity
          accessibilityLabel={`Share or save ${format.toUpperCase()}`}
          disabled={sharing || !docData}
          onPress={handleShareOptional}
          style={styles.iconBtn}
        >
          {sharing ? (
            <ActivityIndicator size="small" color={COLORS.primaryContainer} />
          ) : (
            <MaterialIcons
              name="ios-share"
              size={20}
              color={COLORS.primaryContainer}
            />
          )}
        </TouchableOpacity>
      </View>

      {/* PDF / DOCX Segmented Switcher */}
      <View style={styles.segmentWrap}>
        <View style={[styles.segmentBar, SHADOWS.card]}>
          <TouchableOpacity
            activeOpacity={0.85}
            onPress={() => handleSelectFormat('pdf')}
            style={[
              styles.segmentTab,
              format === 'pdf' && styles.segmentTabActive,
            ]}
          >
            <MaterialIcons
              name="picture-as-pdf"
              size={17}
              color={
                format === 'pdf' ? COLORS.onPrimary : COLORS.primaryContainer
              }
            />
            <Text
              style={[
                styles.segmentText,
                format === 'pdf' && styles.segmentTextActive,
              ]}
            >
              PDF Document
            </Text>
          </TouchableOpacity>

          <TouchableOpacity
            activeOpacity={0.85}
            onPress={() => handleSelectFormat('docx')}
            style={[
              styles.segmentTab,
              format === 'docx' && styles.segmentTabActive,
            ]}
          >
            <MaterialIcons
              name="description"
              size={17}
              color={
                format === 'docx' ? COLORS.onPrimary : COLORS.primaryContainer
              }
            />
            <Text
              style={[
                styles.segmentText,
                format === 'docx' && styles.segmentTextActive,
              ]}
            >
              DOCX Document
            </Text>
          </TouchableOpacity>
        </View>
      </View>

      {/* Document Viewport */}
      <View
        style={[
          styles.viewerBody,
          { paddingBottom: Math.max(insets.bottom, 0) },
        ]}
      >
        {loading ? (
          <View style={styles.centerState}>
            <ActivityIndicator size="large" color={COLORS.primaryContainer} />
            <Text style={styles.centerTitle}>
              Opening {format.toUpperCase()} in app...
            </Text>
            <Text style={styles.centerSub}>
              Preparing pages for crisp offline-ready reading
            </Text>
          </View>
        ) : errorMsg ? (
          <View style={styles.centerState}>
            <MaterialIcons
              name="error-outline"
              size={40}
              color={COLORS.error}
            />
            <Text style={[styles.centerTitle, { color: COLORS.error }]}>
              Could Not Open {format.toUpperCase()}
            </Text>
            <Text style={styles.centerSub}>{errorMsg}</Text>
            <TouchableOpacity
              onPress={handleRetry}
              style={styles.retryBtn}
            >
              <Text style={styles.retryBtnText}>Retry</Text>
            </TouchableOpacity>
          </View>
        ) : webViewSource ? (
          <WebView
            key={`${noteId}-${format}`}
            originWhitelist={['*']}
            source={webViewSource}
            allowingReadAccessToURL={
              Platform.OS === 'ios' && docData?.localUri
                ? Paths.cache.uri
                : undefined
            }
            javaScriptEnabled
            domStorageEnabled
            scalesPageToFit
            startInLoadingState
            renderLoading={() => (
              <View style={styles.webviewLoader}>
                <ActivityIndicator
                  size="small"
                  color={COLORS.primaryContainer}
                />
              </View>
            )}
            style={styles.webview}
          />
        ) : (
          <View style={styles.centerState}>
            <Text style={styles.centerSub}>No preview content available.</Text>
          </View>
        )}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: COLORS.canvasBg,
  },
  header: {
    height: 58,
    paddingHorizontal: SPACING.md,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    backgroundColor: COLORS.surfaceContainerLowest,
    borderBottomWidth: 1,
    borderBottomColor: 'rgba(195, 198, 214, 0.3)',
  },
  iconBtn: {
    width: 38,
    height: 38,
    borderRadius: RADII.full,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: COLORS.surfaceContainerLow,
  },
  titleBlock: {
    flex: 1,
    minWidth: 0,
  },
  headerTitle: {
    ...TYPOGRAPHY.headlineSm,
    color: COLORS.onSurface,
  },
  headerSub: {
    ...TYPOGRAPHY.caption,
    color: COLORS.secondary,
  },
  segmentWrap: {
    paddingHorizontal: SPACING.md,
    paddingVertical: 10,
    backgroundColor: COLORS.surfaceTintOverlay,
  },
  segmentBar: {
    flexDirection: 'row',
    backgroundColor: COLORS.surfaceContainerLowest,
    borderRadius: RADII.lg,
    padding: 4,
    gap: 4,
  },
  segmentTab: {
    flex: 1,
    height: 40,
    borderRadius: RADII.md,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
  },
  segmentTabActive: {
    backgroundColor: COLORS.primaryContainer,
  },
  segmentText: {
    fontFamily: FONTS.bold,
    fontSize: 13.5,
    color: COLORS.primaryContainer,
  },
  segmentTextActive: {
    color: COLORS.onPrimary,
  },
  viewerBody: {
    flex: 1,
    backgroundColor: '#E2E8F0',
  },
  webview: {
    flex: 1,
    backgroundColor: 'transparent',
  },
  webviewLoader: {
    position: 'absolute',
    inset: 0,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#E2E8F0',
  },
  centerState: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    padding: SPACING.xl,
    gap: 8,
    backgroundColor: COLORS.surfaceTintOverlay,
  },
  centerTitle: {
    ...TYPOGRAPHY.headlineSm,
    color: COLORS.onSurface,
    textAlign: 'center',
  },
  centerSub: {
    ...TYPOGRAPHY.bodySm,
    color: COLORS.secondary,
    textAlign: 'center',
  },
  retryBtn: {
    marginTop: 8,
    backgroundColor: COLORS.primaryContainer,
    paddingHorizontal: 20,
    paddingVertical: 10,
    borderRadius: RADII.lg,
  },
  retryBtnText: {
    fontFamily: FONTS.bold,
    fontSize: 14,
    color: COLORS.onPrimary,
  },
});
