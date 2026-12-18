import { Ionicons } from '@expo/vector-icons';
import * as ScreenCapture from 'expo-screen-capture';
import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  ActivityIndicator,
  Linking,
  Modal,
  Platform,
  Pressable,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { WebView } from 'react-native-webview';

const RNWebView = WebView as unknown as React.ComponentType<any>;
import { api, API_URL } from '../lib/api';
import { showAlert } from '../lib/feedback';
import { useTheme } from '../lib/theme';
import { Button } from './ui';

type Props = {
  visible: boolean;
  onClose: () => void;
};

function buildPdfHtml(base64Pdf: string) {
  return `<!DOCTYPE html>
<html>
<head>
  <meta name="viewport" content="width=device-width, initial-scale=1.0, maximum-scale=4.0, user-scalable=yes" />
  <style>
    * { box-sizing: border-box; }
    body {
      margin: 0;
      padding: 12px;
      background: #0F1E47;
      display: flex;
      flex-direction: column;
      align-items: center;
      font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif;
      color: #FFFFFF;
    }
    #canvas-wrap {
      width: 100%;
      overflow: auto;
      display: flex;
      justify-content: center;
    }
    canvas {
      background: #FFFFFF;
      border-radius: 6px;
      box-shadow: 0 6px 20px rgba(0,0,0,0.35);
      max-width: none;
    }
    #status {
      margin-top: 24px;
      font-size: 14px;
      color: #B8C6E6;
      text-align: center;
    }
  </style>
  <script src="https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.min.js"></script>
</head>
<body>
  <div id="status">Loading PDF...</div>
  <div id="canvas-wrap"><canvas id="pdf-canvas" style="display:none;"></canvas></div>
  <script>
    (function() {
      var b64 = ${JSON.stringify(base64Pdf)};
      var pdfDoc = null;
      var pageNum = 1;
      var scale = 1.15;
      var rendering = false;
      var pendingPage = null;

      function notify(payload) {
        try {
          if (window.ReactNativeWebView) {
            window.ReactNativeWebView.postMessage(JSON.stringify(payload));
          } else if (window.parent) {
            window.parent.postMessage(JSON.stringify(payload), '*');
          }
        } catch (e) {}
      }

      function renderPage(num) {
        if (!pdfDoc) return;
        rendering = true;
        pdfDoc.getPage(num).then(function(page) {
          var viewport = page.getViewport({ scale: scale });
          var canvas = document.getElementById('pdf-canvas');
          var ctx = canvas.getContext('2d');
          var dpr = window.devicePixelRatio || 1;
          canvas.width = Math.floor(viewport.width * dpr);
          canvas.height = Math.floor(viewport.height * dpr);
          canvas.style.width = Math.floor(viewport.width) + 'px';
          canvas.style.height = Math.floor(viewport.height) + 'px';
          canvas.style.display = 'block';
          document.getElementById('status').style.display = 'none';
          ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

          page.render({ canvasContext: ctx, viewport: viewport }).promise.then(function() {
            rendering = false;
            notify({ type: 'page', page: pageNum, total: pdfDoc.numPages, scale: scale });
            if (pendingPage !== null) {
              var next = pendingPage;
              pendingPage = null;
              renderPage(next);
            }
          });
        }).catch(function(err) {
          rendering = false;
          document.getElementById('status').style.display = 'block';
          document.getElementById('status').textContent = 'Unable to render this PDF page.';
          notify({ type: 'error', message: String(err && err.message || err) });
        });
      }

      function queueRender(num) {
        if (rendering) pendingPage = num;
        else renderPage(num);
      }

      window.__pdfViewer = {
        prevPage: function() { if (pdfDoc && pageNum > 1) { pageNum--; queueRender(pageNum); } },
        nextPage: function() { if (pdfDoc && pageNum < pdfDoc.numPages) { pageNum++; queueRender(pageNum); } },
        zoomIn: function() { scale = Math.min(3.0, +(scale + 0.2).toFixed(2)); queueRender(pageNum); },
        zoomOut: function() { scale = Math.max(0.6, +(scale - 0.2).toFixed(2)); queueRender(pageNum); },
      };

      window.addEventListener('message', function(ev) {
        try {
          var msg = typeof ev.data === 'string' ? JSON.parse(ev.data) : ev.data;
          if (msg && msg.cmd && window.__pdfViewer[msg.cmd]) {
            window.__pdfViewer[msg.cmd]();
          }
        } catch (e) {}
      });

      if (!window.pdfjsLib) {
        document.getElementById('status').textContent = 'PDF renderer unavailable. Please check your connection.';
        notify({ type: 'error', message: 'PDF.js failed to load' });
        return;
      }

      window.pdfjsLib.GlobalWorkerOptions.workerSrc = 'https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.worker.min.js';
      try {
        var raw = atob(b64);
        var bytes = new Uint8Array(raw.length);
        for (var i = 0; i < raw.length; i++) bytes[i] = raw.charCodeAt(i);
        window.pdfjsLib.getDocument({ data: bytes }).promise.then(function(doc) {
          pdfDoc = doc;
          notify({ type: 'loaded', page: 1, total: doc.numPages, scale: scale });
          renderPage(1);
        }).catch(function(err) {
          document.getElementById('status').textContent = 'Failed to open PDF document.';
          notify({ type: 'error', message: String(err && err.message || err) });
        });
      } catch (e) {
        document.getElementById('status').textContent = 'Invalid PDF data.';
        notify({ type: 'error', message: 'Invalid PDF data' });
      }
    })();
  </script>
</body>
</html>`;
}

export function PdfViewerModal({ visible, onClose }: Props) {
  const insets = useSafeAreaInsets();
  const { colors, radius, spacing, typography, fontFamily } = useTheme();
  const webViewRef = useRef<any>(null);
  const iframeRef = useRef<any>(null);

  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (!visible) return;
    ScreenCapture.preventScreenCaptureAsync('pdf-viewer').catch(() => {});
    return () => {
      ScreenCapture.allowScreenCaptureAsync('pdf-viewer').catch(() => {});
    };
  }, [visible]);
  const [error, setError] = useState<string | null>(null);
  const [fileName, setFileName] = useState('resume.pdf');
  const [base64Pdf, setBase64Pdf] = useState<string | null>(null);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [zoomPct, setZoomPct] = useState(115);

  const loadPdf = async () => {
    setLoading(true);
    setError(null);
    setBase64Pdf(null);
    setPage(1);
    setTotalPages(1);
    setZoomPct(115);
    try {
      const res = await api<{
        resume?: { fileName?: string; base64Pdf?: string };
      }>('/api/mobile/me/resume?includeData=1');
      if (!res?.resume?.base64Pdf) {
        throw new Error('PDF file is unavailable. Please upload your resume again.');
      }
      setFileName(res.resume.fileName || 'resume.pdf');
      setBase64Pdf(res.resume.base64Pdf);
    } catch (e: any) {
      setError(e?.message || 'Unable to load resume PDF.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (visible) {
      loadPdf();
    }
  }, [visible]);

  useEffect(() => {
    if (Platform.OS !== 'web' || !visible) return;
    const handler = (ev: MessageEvent) => {
      try {
        const msg = typeof ev.data === 'string' ? JSON.parse(ev.data) : ev.data;
        if (msg?.type === 'page' || msg?.type === 'loaded') {
          if (msg.page) setPage(msg.page);
          if (msg.total) setTotalPages(msg.total);
          if (msg.scale) setZoomPct(Math.round(msg.scale * 100));
        } else if (msg?.type === 'error') {
          setError(msg.message || 'Could not render PDF.');
        }
      } catch {
        /* ignore non-json */
      }
    };
    window.addEventListener('message', handler);
    return () => window.removeEventListener('message', handler);
  }, [visible]);

  const html = useMemo(() => (base64Pdf ? buildPdfHtml(base64Pdf) : ''), [base64Pdf]);

  const sendCommand = (cmd: 'prevPage' | 'nextPage' | 'zoomIn' | 'zoomOut') => {
    if (Platform.OS === 'web') {
      iframeRef.current?.contentWindow?.postMessage(JSON.stringify({ cmd }), '*');
    } else {
      webViewRef.current?.injectJavaScript(`window.__pdfViewer && window.__pdfViewer.${cmd}(); true;`);
    }
  };

  const handleDownload = async () => {
    if (!base64Pdf) return;
    if (Platform.OS === 'web' && typeof document !== 'undefined') {
      const a = document.createElement('a');
      a.href = `data:application/pdf;base64,${base64Pdf}`;
      a.download = fileName.endsWith('.pdf') ? fileName : `${fileName}.pdf`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      return;
    }
    const url = `${API_URL}/api/mobile/me/resume/file?download=1`;
    Linking.openURL(url).catch(() =>
      showAlert({
        type: 'error',
        title: 'Download unavailable',
        message: 'Could not start PDF download on this device.',
      })
    );
  };

  return (
    <Modal visible={visible} animationType="slide" onRequestClose={onClose}>
      <View
        style={{
          flex: 1,
          backgroundColor: colors.background,
          paddingTop: insets.top + spacing.sm,
          paddingBottom: insets.bottom + spacing.sm,
        }}
      >
        <View
          style={[
            styles.header,
            {
              paddingHorizontal: spacing.lg,
              paddingBottom: spacing.sm,
              borderBottomColor: colors.border,
            },
          ]}
        >
          <View style={{ flex: 1, paddingRight: spacing.sm }}>
            <Text style={[typography.heading, { color: colors.textPrimary }]} numberOfLines={1}>
              {fileName}
            </Text>
            <Text style={[typography.caption, { color: colors.textSecondary }]}>
              Page {page} of {totalPages} • Zoom {zoomPct}%
            </Text>
          </View>
          <Pressable
            onPress={handleDownload}
            disabled={!base64Pdf}
            hitSlop={8}
            style={[styles.iconBtn, { backgroundColor: colors.surfaceAlt, borderRadius: radius.sm }]}
            accessibilityLabel="Download PDF"
          >
            <Ionicons name="download-outline" size={20} color={colors.link} />
          </Pressable>
          <Pressable
            onPress={onClose}
            hitSlop={8}
            style={[
              styles.iconBtn,
              { backgroundColor: colors.surfaceAlt, borderRadius: radius.sm, marginLeft: spacing.xs },
            ]}
            accessibilityLabel="Close Preview"
          >
            <Ionicons name="close" size={22} color={colors.textPrimary} />
          </Pressable>
        </View>

        <View style={{ flex: 1 }}>
          {loading ? (
            <View style={styles.center}>
              <ActivityIndicator size="large" color={colors.primary} />
              <Text style={[typography.caption, { color: colors.textSecondary, marginTop: spacing.sm }]}>
                Loading PDF preview...
              </Text>
            </View>
          ) : error ? (
            <View style={[styles.center, { padding: spacing.xl, gap: spacing.md }]}>
              <Ionicons name="alert-circle-outline" size={44} color={colors.danger} />
              <Text style={[typography.body, { color: colors.textPrimary, textAlign: 'center' }]}>
                {error}
              </Text>
              <View style={{ flexDirection: 'row', gap: spacing.sm }}>
                <Button title="Retry" onPress={loadPdf} variant="outline" />
                <Button title="Close Preview" onPress={onClose} />
              </View>
            </View>
          ) : base64Pdf ? (
            Platform.OS === 'web' ? (
              <iframe
                ref={iframeRef}
                title={fileName}
                srcDoc={html}
                style={{ width: '100%', height: '100%', border: 'none' } as any}
              />
            ) : (
              <RNWebView
                ref={webViewRef}
                originWhitelist={['*']}
                source={{ html }}
                javaScriptEnabled
                scalesPageToFit
                onMessage={(ev: any) => {
                  try {
                    const msg = JSON.parse(ev.nativeEvent.data);
                    if (msg?.type === 'page' || msg?.type === 'loaded') {
                      if (msg.page) setPage(msg.page);
                      if (msg.total) setTotalPages(msg.total);
                      if (msg.scale) setZoomPct(Math.round(msg.scale * 100));
                    } else if (msg?.type === 'error') {
                      setError(msg.message || 'Could not render PDF.');
                    }
                  } catch {
                    /* ignore */
                  }
                }}
                style={{ flex: 1, backgroundColor: colors.background }}
              />
            )
          ) : null}
        </View>

        <View
          style={[
            styles.toolbar,
            {
              paddingHorizontal: spacing.lg,
              paddingTop: spacing.sm,
              borderTopColor: colors.border,
              backgroundColor: colors.surface,
            },
          ]}
        >
          <View style={styles.toolbarGroup}>
            <Pressable
              onPress={() => sendCommand('prevPage')}
              disabled={!base64Pdf || page <= 1}
              style={[styles.toolBtn, { borderColor: colors.border, borderRadius: radius.sm }]}
            >
              <Ionicons name="chevron-back" size={18} color={page <= 1 ? colors.muted : colors.textPrimary} />
            </Pressable>
            <Text style={[typography.caption, { color: colors.textPrimary, fontFamily: fontFamily.semibold }]}>
              {page} / {totalPages}
            </Text>
            <Pressable
              onPress={() => sendCommand('nextPage')}
              disabled={!base64Pdf || page >= totalPages}
              style={[styles.toolBtn, { borderColor: colors.border, borderRadius: radius.sm }]}
            >
              <Ionicons
                name="chevron-forward"
                size={18}
                color={page >= totalPages ? colors.muted : colors.textPrimary}
              />
            </Pressable>
          </View>

          <View style={styles.toolbarGroup}>
            <Pressable
              onPress={() => sendCommand('zoomOut')}
              disabled={!base64Pdf}
              style={[styles.toolBtn, { borderColor: colors.border, borderRadius: radius.sm }]}
              accessibilityLabel="Zoom out"
            >
              <Ionicons name="remove-outline" size={18} color={colors.textPrimary} />
            </Pressable>
            <Text style={[typography.caption, { color: colors.textPrimary, fontFamily: fontFamily.semibold }]}>
              {zoomPct}%
            </Text>
            <Pressable
              onPress={() => sendCommand('zoomIn')}
              disabled={!base64Pdf}
              style={[styles.toolBtn, { borderColor: colors.border, borderRadius: radius.sm }]}
              accessibilityLabel="Zoom in"
            >
              <Ionicons name="add-outline" size={18} color={colors.textPrimary} />
            </Pressable>
          </View>

          <Pressable
            onPress={onClose}
            style={[
              styles.closeTextBtn,
              { backgroundColor: colors.primaryButtonBg, borderRadius: radius.sm },
            ]}
          >
            <Text style={{ color: colors.primaryButtonText, fontFamily: fontFamily.bold, fontSize: 12 }}>
              Close Preview
            </Text>
          </Pressable>
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    borderBottomWidth: 1,
  },
  iconBtn: {
    width: 38,
    height: 38,
    alignItems: 'center',
    justifyContent: 'center',
  },
  center: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  toolbar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    borderTopWidth: 1,
    paddingBottom: 4,
    gap: 8,
  },
  toolbarGroup: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  toolBtn: {
    width: 34,
    height: 34,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  closeTextBtn: {
    paddingHorizontal: 12,
    paddingVertical: 8,
  },
});
