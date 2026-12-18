import { Platform } from 'react-native';

export type MobilePlanInfo = {
  planId: 'career_pro_bundle' | 'student_package' | 'ultimate_package';
  productId: string;
  planName: string;
  priceInr: number;
  gstRate: number;
  durationDays: number;
  mostPopular?: boolean;
  features: string[];
  limits: { mockInterviews: number; hrContacts: number };
};

export type UserEntitlementsPayload = {
  activePlanId: string | null;
  activePlanName: string | null;
  source: 'web' | 'google_play' | 'app_store' | null;
  startsAt: string | null;
  expiresAt: string | null;
  isActive: boolean;
  unlockedFeatures: {
    resumeBuilder: boolean;
    atsScore: boolean;
    portfolio: boolean;
    mockInterview: boolean;
    hrContacts: boolean;
    premiumProfile: boolean;
  };
  limits: {
    mockInterviewsLimit: number;
    mockInterviewsUsed: number;
    mockInterviewsLeft: number;
    hrContactsLimit: number;
    hrContactsUsed: number;
    hrContactsLeft: number;
  };
  plans: MobilePlanInfo[];
};

let configuredForUser: string | null = null;

function getPurchasesModule() {
  try {
    // eslint-disable-next-line @typescript-eslint/no-require-imports
    return require('react-native-purchases').default;
  } catch {
    return null;
  }
}

function getRevenueCatApiKey(): string {
  if (Platform.OS === 'ios') {
    return (process.env.EXPO_PUBLIC_REVENUECAT_IOS_KEY || '').trim();
  }
  return (process.env.EXPO_PUBLIC_REVENUECAT_ANDROID_KEY || '').trim();
}

export async function initPurchasesForUser(userId?: string | null): Promise<boolean> {
  if (Platform.OS === 'web' || !userId) return false;
  const Purchases = getPurchasesModule();
  const apiKey = getRevenueCatApiKey();
  if (!Purchases || !apiKey) return false;

  try {
    if (!configuredForUser) {
      await Purchases.configure({ apiKey, appUserID: userId });
      configuredForUser = userId;
    } else if (configuredForUser !== userId) {
      await Purchases.logIn(userId);
      configuredForUser = userId;
    }
    return true;
  } catch {
    return false;
  }
}

export type PurchaseResult =
  | { status: 'success' }
  | { status: 'cancelled' }
  | { status: 'pending' }
  | { status: 'unavailable'; message: string }
  | { status: 'error'; message: string };

export async function purchaseStoreProduct(
  userId: string,
  productId: string
): Promise<PurchaseResult> {
  const ready = await initPurchasesForUser(userId);
  const Purchases = getPurchasesModule();
  if (!ready || !Purchases) {
    return {
      status: 'unavailable',
      message:
        'In-app purchases require a store/preview build with RevenueCat API keys configured.',
    };
  }

  try {
    const products = await Purchases.getProducts([productId], 'INAPP');
    const product = products?.[0];
    if (!product) {
      return {
        status: 'unavailable',
        message: `Store product "${productId}" was not found. Configure it in Play Console / App Store Connect & RevenueCat.`,
      };
    }
    await Purchases.purchaseStoreProduct(product);
    return { status: 'success' };
  } catch (err: any) {
    if (err?.userCancelled) return { status: 'cancelled' };
    if (/pending|deferred/i.test(String(err?.message || ''))) return { status: 'pending' };
    return {
      status: 'error',
      message: err?.message || 'Could not complete purchase. Please try again.',
    };
  }
}

export async function restoreStorePurchases(userId: string): Promise<PurchaseResult> {
  const ready = await initPurchasesForUser(userId);
  const Purchases = getPurchasesModule();
  if (!ready || !Purchases) {
    return {
      status: 'unavailable',
      message: 'Restore purchases requires a store/preview build with RevenueCat configured.',
    };
  }
  try {
    await Purchases.restorePurchases();
    return { status: 'success' };
  } catch (err: any) {
    return {
      status: 'error',
      message: err?.message || 'Could not restore purchases.',
    };
  }
}

