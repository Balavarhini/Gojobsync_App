import { Ionicons } from '@expo/vector-icons';
import React, { useEffect, useState } from 'react';
import {
  ActivityIndicator,
  Image,
  Modal,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { WebView } from 'react-native-webview';
import { api } from '../lib/api';
import { useAuth } from '../lib/auth';
import { openAuthenticatedCareerPath, ResolvedPackageInfo } from '../lib/careerPackages';
import { brand } from '../lib/theme';

const RNWebView = WebView as unknown as React.ComponentType<any>;

const NAVY = brand.navy900;
const DEEP_BLUE = brand.navy800;
const TURQUOISE = brand.lightBlue500;
const LIGHT_AQUA = brand.lightBlue100;

function buildRazorpayCheckoutHtml(opts: {
  keyId: string;
  amount: number;
  orderId: string;
  planName: string;
  name: string;
  email: string;
  phone: string;
}) {
  return `<!DOCTYPE html>
<html>
<head>
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <style>
    body { margin: 0; background: #F4F7FB; color: ${NAVY}; font-family: -apple-system, BlinkMacSystemFont, sans-serif; display: flex; align-items: center; justify-content: center; height: 100vh; }
    .msg { text-align: center; padding: 24px; font-weight: 600; font-size: 14px; }
  </style>
  <script src="https://checkout.razorpay.com/v1/checkout.js"></script>
</head>
<body>
  <div class="msg" id="status">Opening GoJobSync Secure Razorpay Checkout...</div>
  <script>
    (function() {
      function send(payload) {
        try {
          if (window.ReactNativeWebView) window.ReactNativeWebView.postMessage(JSON.stringify(payload));
        } catch (e) {}
      }
      function hideStatus() {
        var st = document.getElementById('status');
        if (st) st.style.display = 'none';
      }
      if (!window.Razorpay) {
        var st = document.getElementById('status');
        if (st) st.textContent = 'Razorpay SDK failed to load.';
        send({ type: 'error', error: 'Razorpay SDK failed to load.' });
        return;
      }
      var rzp = new window.Razorpay({
        key: ${JSON.stringify(opts.keyId)},
        amount: ${JSON.stringify(opts.amount)},
        currency: 'INR',
        name: 'GoJobSync',
        description: ${JSON.stringify(opts.planName)},
        order_id: ${JSON.stringify(opts.orderId)},
        prefill: {
          name: ${JSON.stringify(opts.name)},
          email: ${JSON.stringify(opts.email)},
          contact: ${JSON.stringify(opts.phone)}
        },
        theme: { color: '${NAVY}' },
        handler: function(res) {
          hideStatus();
          send({
            type: 'success',
            razorpay_payment_id: res.razorpay_payment_id,
            razorpay_order_id: res.razorpay_order_id,
            razorpay_signature: res.razorpay_signature
          });
        },
        modal: {
          ondismiss: function() {
            hideStatus();
            send({ type: 'dismissed' });
          }
        }
      });
      rzp.on('payment.failed', function(res) {
        hideStatus();
        send({ type: 'failed', error: (res && res.error && res.error.description) || 'Payment failed' });
      });
      rzp.open();
      hideStatus();
      send({ type: 'opened' });
    })();
  </script>
</body>
</html>`;
}

export function CheckoutModal({
  visible,
  pkg,
  onClose,
  onSuccess,
}: {
  visible: boolean;
  pkg: ResolvedPackageInfo | null;
  onClose: () => void;
  onSuccess: () => void;
}) {
  const insets = useSafeAreaInsets();
  const { candidate, refreshProfile } = useAuth();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState(false);
  const [verifiedInvoice, setVerifiedInvoice] = useState<{
    id: string;
    invoiceNumber: string;
    totalAmount: number;
    emailStatus?: string;
    pdfUrl?: string;
  } | null>(null);
  const [serverQuote, setServerQuote] = useState<{
    planName: string;
    baseAmount: number;
    gstRate: number;
    gstAmount: number;
    discountAmount: number;
    totalAmount: number;
  } | null>(null);
  const [gatewayHtml, setGatewayHtml] = useState<string | null>(null);

  useEffect(() => {
    if (visible && pkg) {
      setError(null);
      setSuccess(false);
      setVerifiedInvoice(null);
      setGatewayHtml(null);
      setBusy(false);
      const qPkgId = encodeURIComponent(pkg.dbPackage?.id || pkg.item.defaultPackageId);
      const qPlan = encodeURIComponent(pkg.dbPackage?.name || pkg.item.checkoutPlanName);
      api<{
        planName: string;
        baseAmount: number;
        gstRate: number;
        gstAmount: number;
        discountAmount: number;
        totalAmount: number;
      }>(`/api/candidate/checkout/quote?packageId=${qPkgId}&planName=${qPlan}`)
        .then((q) => {
          if (q && typeof q.totalAmount === 'number') setServerQuote(q);
        })
        .catch(() => {
          setServerQuote(null);
        });
    }
  }, [visible, pkg?.item.key]);

  if (!pkg) return null;

  const basePrice = serverQuote?.baseAmount ?? pkg.dbPackage?.price ?? pkg.item.knownPrice;
  const gstRate = serverQuote?.gstRate ?? pkg.dbPackage?.gstRate ?? pkg.item.knownGstRate;
  const discountAmount = serverQuote?.discountAmount ?? 0;
  const gstAmount = serverQuote?.gstAmount ?? Math.round(basePrice * (gstRate / 100));
  const totalAmount = serverQuote?.totalAmount ?? (basePrice - discountAmount + gstAmount);
  const planName = serverQuote?.planName || pkg.dbPackage?.name || pkg.item.checkoutPlanName;
  const packageId = pkg.dbPackage?.id || pkg.item.defaultPackageId;

  const verifyServerPayment = async (payload: {
    razorpay_payment_id: string;
    razorpay_order_id: string;
    razorpay_signature: string;
  }) => {
    setBusy(true);
    try {
      const res = await api<{
        success: boolean;
        error?: string;
        packageKey?: string | null;
        invoice?: {
          id: string;
          invoiceNumber: string;
          totalAmount: number;
          emailStatus?: string;
          pdfUrl?: string;
        };
      }>(
        '/api/candidate/checkout/verify-payment',
        {
          method: 'POST',
          body: {
            ...payload,
            candidateId: candidate?.id,
          },
        }
      );
      if (!res?.success) {
        throw new Error(res?.error || 'Payment verification failed.');
      }
      await refreshProfile().catch(() => { });
      setGatewayHtml(null);
      setVerifiedInvoice(res.invoice || null);
      setSuccess(true);
      const isPortfolioPurchase =
        res.packageKey === 'portfolio_generator' || pkg.item.key === 'portfolio_generator';
      if (isPortfolioPurchase) {
        openAuthenticatedCareerPath('/careers/portfolio').catch(() => { });
      }
    } catch (e: any) {
      setGatewayHtml(null);
      setError(e?.message || 'Payment verification failed.');
    } finally {
      setBusy(false);
    }
  };

  const startPayment = async () => {
    if (busy || !candidate) return;
    setError(null);
    setBusy(true);

    try {
      const order = await api<{
        orderId: string;
        amount: number;
        keyId: string;
        planName?: string;
        baseAmount?: number;
        gstRate?: number;
        gstAmount?: number;
        discountAmount?: number;
        totalAmount?: number;
      }>(
        '/api/candidate/checkout/create-order',
        {
          method: 'POST',
          body: {
            planName,
            candidateId: candidate.id,
            packageId,
          },
        }
      );

      if (!order?.orderId || !order?.keyId) {
        throw new Error('Could not initialize Razorpay order.');
      }

      if (typeof order.totalAmount === 'number' && typeof order.baseAmount === 'number') {
        setServerQuote({
          planName: order.planName || planName,
          baseAmount: order.baseAmount,
          gstRate: order.gstRate ?? gstRate,
          gstAmount: order.gstAmount ?? gstAmount,
          discountAmount: order.discountAmount ?? 0,
          totalAmount: order.totalAmount,
        });
      }

      if (Platform.OS === 'web' && typeof window !== 'undefined') {
        const loaded = await new Promise<boolean>((resolve) => {
          if ((window as any).Razorpay) return resolve(true);
          const s = document.createElement('script');
          s.src = 'https://checkout.razorpay.com/v1/checkout.js';
          s.onload = () => resolve(true);
          s.onerror = () => resolve(false);
          document.body.appendChild(s);
        });
        if (!loaded || !(window as any).Razorpay) {
          throw new Error('Razorpay checkout SDK failed to load.');
        }

        const rzp = new (window as any).Razorpay({
          key: order.keyId,
          amount: order.amount,
          currency: 'INR',
          name: 'GoJobSync',
          description: planName,
          order_id: order.orderId,
          prefill: {
            name: candidate.name || '',
            email: candidate.email || '',
            contact: candidate.phone || '',
          },
          theme: { color: NAVY },
          handler: (res: any) => {
            verifyServerPayment({
              razorpay_payment_id: res.razorpay_payment_id,
              razorpay_order_id: res.razorpay_order_id,
              razorpay_signature: res.razorpay_signature,
            });
          },
          modal: {
            ondismiss: () => {
              setError('Payment was cancelled. You can retry whenever you are ready.');
              setBusy(false);
            },
          },
        });
        rzp.on('payment.failed', (res: any) => {
          setError(`Payment Failed: ${res?.error?.description || 'Transaction declined'}`);
          setBusy(false);
        });
        rzp.open();
        return;
      }

      setGatewayHtml(
        buildRazorpayCheckoutHtml({
          keyId: order.keyId,
          amount: order.amount,
          orderId: order.orderId,
          planName,
          name: candidate.name || '',
          email: candidate.email || '',
          phone: candidate.phone || '',
        })
      );
      setBusy(false);
    } catch (e: any) {
      setError(e?.message || 'Unable to start Razorpay checkout.');
      setBusy(false);
    }
  };

  const handleModalRequestClose = () => {
    if (gatewayHtml) {
      setGatewayHtml(null);
      setBusy(false);
      setError('Payment was cancelled. You can retry whenever you are ready.');
      return;
    }
    setBusy(false);
    onClose();
  };

  return (
    <Modal visible={visible} animationType="slide" onRequestClose={handleModalRequestClose}>
      <View style={{ flex: 1, backgroundColor: LIGHT_AQUA, paddingTop: insets.top, paddingBottom: insets.bottom }}>
        {gatewayHtml ? (
          <View style={{ flex: 1 }}>
            <View style={[styles.webHeader, { backgroundColor: NAVY }]}>
              <Text style={styles.webHeaderTitle}>GoJobSync Secure Payment</Text>
              <Pressable
                onPress={() => {
                  setGatewayHtml(null);
                  setBusy(false);
                  setError('Payment was cancelled. You can retry whenever you are ready.');
                }}
                accessibilityLabel="Close"
              >
                <Ionicons name="close" size={24} color="#FFFFFF" />
              </Pressable>
            </View>
            <RNWebView
              originWhitelist={['*']}
              source={{ html: gatewayHtml }}
              javaScriptEnabled
              onMessage={(ev: any) => {
                try {
                  const msg = JSON.parse(ev.nativeEvent.data);
                  if (msg.type === 'opened') {
                    setBusy(false);
                  } else if (msg.type === 'success') {
                    verifyServerPayment({
                      razorpay_payment_id: msg.razorpay_payment_id,
                      razorpay_order_id: msg.razorpay_order_id,
                      razorpay_signature: msg.razorpay_signature,
                    });
                  } else if (msg.type === 'dismissed') {
                    setGatewayHtml(null);
                    setBusy(false);
                    setError('Payment was cancelled. You can retry whenever you are ready.');
                  } else if (msg.type === 'failed' || msg.type === 'error') {
                    setGatewayHtml(null);
                    setBusy(false);
                    setError(msg.error || 'Payment failed. Please try again.');
                  }
                } catch {
                  /* ignore */
                }
              }}
              style={{ flex: 1 }}
            />
          </View>
        ) : (
          <ScrollView contentContainerStyle={{ paddingBottom: 28 }}>
            <View style={{ backgroundColor: NAVY, padding: 20, paddingBottom: 24 }}>
              <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 18 }}>
                <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
                  <View style={styles.logoWrap}>
                    <Image source={require('../assets/logo-mark.png')} style={{ width: 28, height: 28 }} resizeMode="contain" />
                  </View>
                  <View>
                    <Text style={{ fontSize: 18, fontWeight: '800', color: '#FFFFFF' }}>
                      GoJob<Text style={{ color: TURQUOISE }}>Sync</Text>
                    </Text>
                    <Text style={{ fontSize: 11, color: '#CBD5E1' }}>Secure Candidate Checkout</Text>
                  </View>
                </View>
                <Pressable onPress={onClose} hitSlop={8}>
                  <Ionicons name="close" size={24} color="#FFFFFF" />
                </Pressable>
              </View>

              <Text style={{ fontSize: 22, fontWeight: '800', color: '#FFFFFF' }}>Complete your purchase</Text>
              <Text style={{ fontSize: 13, color: '#E2E8F0', marginTop: 4 }}>
                Subscribing to <Text style={{ color: TURQUOISE, fontWeight: '700' }}>{pkg.item.title}</Text>
              </Text>

              <View style={{ backgroundColor: DEEP_BLUE, borderRadius: 16, padding: 16, marginTop: 18 }}>
                <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12, marginBottom: 12 }}>
                  <View style={styles.pkgIconBox}>
                    <Ionicons name={pkg.item.icon} size={20} color={TURQUOISE} />
                  </View>
                  <View style={{ flex: 1 }}>
                    <Text style={{ fontSize: 16, fontWeight: '700', color: '#FFFFFF' }}>{pkg.item.title}</Text>
                    <Text style={{ fontSize: 12, color: TURQUOISE }}>
                      {pkg.durationDays ? `Valid for ${pkg.durationDays} days` : 'Unlock premium features'}
                    </Text>
                  </View>
                </View>
                {(pkg.item.benefits || []).slice(0, 5).map((b: string, i: number) => (
                  <View key={i} style={{ flexDirection: 'row', alignItems: 'flex-start', gap: 8, marginTop: 6 }}>
                    <Ionicons name="checkmark-circle" size={16} color={TURQUOISE} />
                    <Text style={{ color: '#F1F5F9', fontSize: 13, flex: 1 }}>{b}</Text>
                  </View>
                ))}
              </View>
            </View>

            <View style={{ padding: 20, gap: 16 }}>
              <View style={styles.summaryCard}>
                <Text style={{ fontSize: 17, fontWeight: '700', color: NAVY, marginBottom: 12 }}>Order Summary</Text>
                <View style={styles.summaryRow}>
                  <Text style={styles.summaryLabel}>{planName}</Text>
                  <Text style={styles.summaryValue}>₹{basePrice}</Text>
                </View>
                {discountAmount > 0 ? (
                  <View style={styles.summaryRow}>
                    <Text style={styles.summaryLabel}>Discount</Text>
                    <Text style={[styles.summaryValue, { color: '#15803D' }]}>-₹{discountAmount}</Text>
                  </View>
                ) : null}
                {gstRate > 0 ? (
                  <View style={styles.summaryRow}>
                    <Text style={styles.summaryLabel}>GST ({gstRate}%)</Text>
                    <Text style={styles.summaryValue}>₹{gstAmount}</Text>
                  </View>
                ) : null}
                <View style={styles.totalRow}>
                  <Text style={{ fontSize: 16, fontWeight: '700', color: NAVY }}>Total Amount</Text>
                  <Text style={{ fontSize: 22, fontWeight: '800', color: NAVY }}>₹{totalAmount}</Text>
                </View>
              </View>

              {error ? (
                <View style={styles.errBox}>
                  <Ionicons name="alert-circle" size={18} color="#DC2626" />
                  <Text style={{ color: '#B91C1C', fontSize: 13, flex: 1 }}>{error}</Text>
                </View>
              ) : null}

              {success ? (
                <View style={[styles.okBox, { flexDirection: 'column', alignItems: 'stretch', gap: 10 }]}>
                  <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
                    <Ionicons name="checkmark-circle" size={22} color={TURQUOISE} />
                    <View style={{ flex: 1 }}>
                      <Text style={{ color: NAVY, fontSize: 15, fontWeight: '800' }}>
                        Payment Successful
                      </Text>
                      <Text style={{ color: '#475569', fontSize: 12, marginTop: 2 }}>
                        {pkg.item.title} is now active in your GoJobSync account.
                      </Text>
                    </View>
                  </View>

                  {verifiedInvoice ? (
                    <View
                      style={{
                        backgroundColor: '#FFFFFF',
                        borderRadius: 10,
                        padding: 10,
                        borderWidth: 1,
                        borderColor: '#CBECEB',
                        gap: 4,
                      }}
                    >
                      <Text style={{ color: NAVY, fontSize: 12, fontWeight: '700' }}>
                        Invoice: {verifiedInvoice.invoiceNumber} • ₹{Number(verifiedInvoice.totalAmount).toFixed(2)}
                      </Text>
                      <Text style={{ color: '#475569', fontSize: 11 }}>
                        {verifiedInvoice.emailStatus === 'sent'
                          ? 'Confirmation email with PDF invoice sent to your registered email.'
                          : 'Invoice is ready to download below.'}
                      </Text>
                    </View>
                  ) : null}

                  <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
                    {verifiedInvoice ? (
                      <Pressable
                        onPress={() =>
                          openAuthenticatedCareerPath(
                            verifiedInvoice.pdfUrl || `/api/candidate/invoices/${verifiedInvoice.id}/pdf`
                          ).catch(() => { })
                        }
                        style={{
                          backgroundColor: TURQUOISE,
                          paddingHorizontal: 14,
                          paddingVertical: 9,
                          borderRadius: 8,
                          flexDirection: 'row',
                          alignItems: 'center',
                          gap: 6,
                        }}
                      >
                        <Ionicons name="document-text-outline" size={16} color="#FFFFFF" />
                        <Text style={{ color: '#FFFFFF', fontSize: 13, fontWeight: '700' }}>
                          Download Invoice
                        </Text>
                      </Pressable>
                    ) : null}

                    {pkg.item.key === 'portfolio_generator' ? (
                      <Pressable
                        onPress={() => openAuthenticatedCareerPath('/careers/portfolio').catch(() => { })}
                        style={{
                          backgroundColor: NAVY,
                          paddingHorizontal: 14,
                          paddingVertical: 9,
                          borderRadius: 8,
                          flexDirection: 'row',
                          alignItems: 'center',
                          gap: 6,
                        }}
                      >
                        <Ionicons name="globe-outline" size={16} color={LIGHT_AQUA} />
                        <Text style={{ color: '#FFFFFF', fontSize: 13, fontWeight: '700' }}>
                          View Portfolio
                        </Text>
                      </Pressable>
                    ) : null}

                    <Pressable
                      onPress={onSuccess}
                      style={{
                        backgroundColor: '#FFFFFF',
                        borderWidth: 1,
                        borderColor: NAVY,
                        paddingHorizontal: 14,
                        paddingVertical: 9,
                        borderRadius: 8,
                      }}
                    >
                      <Text style={{ color: NAVY, fontSize: 13, fontWeight: '700' }}>Done</Text>
                    </Pressable>
                  </View>
                </View>
              ) : null}

              <Pressable
                onPress={startPayment}
                disabled={busy || success}
                style={({ pressed }) => [
                  styles.payBtn,
                  { backgroundColor: busy ? brand.navy700 : TURQUOISE, opacity: pressed ? 0.9 : 1 },
                ]}
              >
                {busy ? (
                  <ActivityIndicator color="#FFFFFF" />
                ) : (
                  <>
                    <Ionicons name="lock-closed" size={18} color={TURQUOISE} />
                    <Text style={{ color: '#FFFFFF', fontSize: 16, fontWeight: '800' }}>
                      Pay ₹{totalAmount} Securely
                    </Text>
                  </>
                )}
              </Pressable>
            </View>
          </ScrollView>
        )}
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  webHeader: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', padding: 14 },
  webHeaderTitle: { color: '#FFFFFF', fontSize: 15, fontWeight: '700' },
  logoWrap: { width: 40, height: 40, borderRadius: 10, backgroundColor: '#FFFFFF', alignItems: 'center', justifyContent: 'center' },
  pkgIconBox: { width: 40, height: 40, borderRadius: 10, backgroundColor: 'rgba(37,183,179,0.2)', alignItems: 'center', justifyContent: 'center' },
  summaryCard: { backgroundColor: '#FFFFFF', borderRadius: 16, padding: 18, borderWidth: 1, borderColor: '#CBECEB' },
  summaryRow: { flexDirection: 'row', justifyContent: 'space-between', marginBottom: 10 },
  summaryLabel: { color: '#475569', fontSize: 14 },
  summaryValue: { color: NAVY, fontSize: 14, fontWeight: '600' },
  totalRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingTop: 12, borderTopWidth: 1, borderTopColor: '#E2E8F0' },
  errBox: { flexDirection: 'row', alignItems: 'center', gap: 8, backgroundColor: '#FEE2E2', borderRadius: 12, padding: 12, borderWidth: 1, borderColor: '#FECACA' },
  okBox: { flexDirection: 'row', alignItems: 'center', gap: 8, backgroundColor: '#FFFFFF', borderRadius: 12, padding: 14, borderWidth: 1, borderColor: TURQUOISE },
  payBtn: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8, paddingVertical: 15, borderRadius: 14 },
});
