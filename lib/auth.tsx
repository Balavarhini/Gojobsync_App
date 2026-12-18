import React, { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import { AppState, Platform } from 'react-native';
import * as Device from 'expo-device';
import { router } from 'expo-router';
import {
  api,
  ApiError,
  Application,
  Candidate,
  clearAllAuthStorage,
  decodeTokenCandidateId,
  isSessionInactiveExpired,
  Job,
  loadToken,
  Message,
  notifySessionExpired,
  parseSkills,
  resolveMediaUrl,
  saveRefreshToken,
  saveToken,
  touchSessionActivity,
} from './api';
import { authenticateWithBiometrics, disableBiometricLogin } from './biometrics';
import {
  initPurchasesForUser,
  UserEntitlementsPayload,
} from './purchases';
import { registerForPushNotificationsAfterLogin, unregisterPushTokenBeforeLogout } from './notifications';
import { prefetchHomeAndJobs, queryClient } from './queryClient';
import { getItem, saveItem, STORAGE_KEYS } from './secureStorage';

export type LoginResult =
  | { requires2FA: false; email: string; emailVerified: boolean }
  | { requires2FA: true; candidateId: string; maskedEmail: string; cooldownSeconds: number };
export type VerificationStatus = { email: string; emailVerified: boolean };

export type RegisterResult = {
  requiresEmailVerification: boolean;
  email: string;
  message?: string;
};

type Ctx = {
  candidate: Candidate | null;
  booting: boolean;
  initError: string | null;
  retryInit: () => Promise<void>;
  savedIds: Set<string>;
  appliedIds: Set<string>;
  unreadMessages: number;
  readMessageIds: Set<string>;
  refreshUnreadMessages: () => Promise<void>;
  markMessageRead: (messageId: string) => Promise<void>;
  markAllMessagesRead: () => Promise<void>;
  verifyEmailOtp: (email: string, otp: string) => Promise<void>;
  completeAlreadyVerified: (opts?: { token?: string; user?: Candidate | null }) => Promise<boolean>;
  login: (email: string, password: string) => Promise<LoginResult>;
  verify2FA: (candidateId: string, otp: string) => Promise<VerificationStatus>;
  loginWithBiometrics: () => Promise<VerificationStatus>;
  register: (v: { name: string; email: string; phone: string; password: string }) => Promise<RegisterResult>;
  logout: () => Promise<void>;
  toggleSave: (jobId: string) => Promise<void>;
  apply: (jobId: string, coverNote?: string) => Promise<void>;
  saveProfile: (patch: Record<string, unknown>) => Promise<void>;
  refreshProfile: () => Promise<void>;
  refreshLists: () => Promise<void>;
  entitlementsData: UserEntitlementsPayload | null;
  refreshEntitlements: () => Promise<UserEntitlementsPayload | null>;
  profileComplete: boolean;
};

const AuthCtx = createContext<Ctx>(null as any);
export const useAuth = () => useContext(AuthCtx);

async function loadReadMessageIds(candidateId: string): Promise<Set<string>> {
  const raw =
    Platform.OS === 'web' && typeof window !== 'undefined'
      ? window.localStorage.getItem(STORAGE_KEYS.READ_MESSAGES)
      : await getItem(STORAGE_KEYS.READ_MESSAGES);
  if (!raw) return new Set();
  try {
    const parsed: unknown = JSON.parse(raw);
    if (
      parsed &&
      typeof parsed === 'object' &&
      'candidateId' in parsed &&
      parsed.candidateId === candidateId &&
      'ids' in parsed &&
      Array.isArray(parsed.ids)
    ) {
      return new Set(parsed.ids.filter((id): id is string => typeof id === 'string'));
    }
  } catch {
    return new Set();
  }
  return new Set();
}

async function saveReadMessageIds(candidateId: string, ids: Set<string>): Promise<void> {
  const value = { candidateId, ids: [...ids] };
  if (Platform.OS === 'web' && typeof window !== 'undefined') {
    window.localStorage.setItem(STORAGE_KEYS.READ_MESSAGES, JSON.stringify(value));
  } else {
    await saveItem(STORAGE_KEYS.READ_MESSAGES, value);
  }
}

// Same completeness rule the website uses before allowing an application.
export function isProfileComplete(c: Candidate | null) {
  if (!c) return false;
  return !!c.location && parseSkills(c.skills).length > 0 && !!c.experience &&
    !!c.noticePeriod && !!c.expectedSalary;
}

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [candidate, setCandidate] = useState<Candidate | null>(null);
  const [booting, setBooting] = useState(true);
  const [initError, setInitError] = useState<string | null>(null);
  const [savedIds, setSavedIds] = useState<Set<string>>(new Set());
  const [appliedIds, setAppliedIds] = useState<Set<string>>(new Set());
  const [unreadMessages, setUnreadMessages] = useState(0);
  const [readMessageIds, setReadMessageIds] = useState<Set<string>>(new Set());
  const [entitlementsData, setEntitlementsData] = useState<UserEntitlementsPayload | null>(null);
  const candidateRef = useRef<Candidate | null>(null);
  const refreshListsRef = useRef<() => Promise<void>>(async () => { });
  candidateRef.current = candidate;

  const broadcastSync = useCallback((updated: Candidate) => {
    if (Platform.OS === 'web' && typeof BroadcastChannel !== 'undefined') {
      try {
        const ch = new BroadcastChannel('jobsync_profile_sync');
        ch.postMessage({ type: 'profile_updated', candidateId: updated.id, updatedAt: updated.updatedAt });
        ch.close();
      } catch {
        /* ignore */
      }
    }
  }, []);

  const refreshUnreadMessages = useCallback(async () => {
    if (!candidateRef.current || candidateRef.current.emailVerified === false) {
      setUnreadMessages(0);
      return;
    }
    try {
      const list = await api<Message[]>('/api/mobile/messages');
      const currentCandidate = candidateRef.current;
      const locallyRead = currentCandidate ? await loadReadMessageIds(currentCandidate.id) : new Set<string>();
      setReadMessageIds((current) => {
        if (current.size === locallyRead.size && [...current].every((id) => locallyRead.has(id))) {
          return current;
        }
        return locallyRead;
      });
      const count = Array.isArray(list)
        ? list.filter((m) => m.sender !== 'candidate' && !m.isRead && !locallyRead.has(m.id)).length
        : 0;
      setUnreadMessages(count);
    } catch {
      /* non-fatal */
    }
  }, []);

  const markMessageRead = useCallback(async (messageId: string) => {
    const currentCandidate = candidateRef.current;
    if (!currentCandidate) return;
    const locallyRead = await loadReadMessageIds(currentCandidate.id);
    if (locallyRead.has(messageId)) return;
    locallyRead.add(messageId);
    await saveReadMessageIds(currentCandidate.id, locallyRead);
    setReadMessageIds(locallyRead);
    setUnreadMessages((count) => Math.max(0, count - 1));
  }, []);

  const markAllMessagesRead = useCallback(async () => {
    if (!candidateRef.current || candidateRef.current.emailVerified === false) return;
    await api<Message[]>('/api/mobile/messages?markRead=true');
    setUnreadMessages(0);
  }, []);

  const verifyEmailOtp = useCallback(async (email: string, otp: string) => {
    const normalizedEmail = email.trim().toLowerCase();
    const result = await api<{ token?: string; candidate?: Candidate; user?: Candidate }>(
      '/api/mobile/auth/verify-email-otp',
      {
        method: 'POST',
        body: { email: normalizedEmail, otp: otp.trim() },
      }
    );
    if (result.token) {
      await saveToken(result.token);
    }
    try {
      const profile = await api<Candidate>('/api/mobile/me');
      const fresh = { ...profile, emailVerified: profile.emailVerified === true };
      candidateRef.current = fresh;
      setCandidate(fresh);
      refreshListsRef.current();
      registerForPushNotificationsAfterLogin();
    } catch (error) {
      const fallbackUser = result.user || result.candidate;
      if (result.token && fallbackUser) {
        const fresh = { ...fallbackUser, emailVerified: true };
        candidateRef.current = fresh;
        setCandidate(fresh);
        refreshListsRef.current();
        registerForPushNotificationsAfterLogin();
        return;
      }
      await saveToken(null);
      throw error;
    }
  }, []);

  const completeAlreadyVerified = useCallback(
    async (opts?: { token?: string; user?: Candidate | null }): Promise<boolean> => {
      if (opts?.token) {
        await saveToken(opts.token);
      }
      const existingToken = opts?.token || (await loadToken());
      if (!existingToken) {
        return false;
      }
      try {
        const profile = await api<Candidate>('/api/mobile/me');
        const fresh = { ...profile, emailVerified: profile.emailVerified === true };
        if (!fresh.emailVerified) return false;
        candidateRef.current = fresh;
        setCandidate(fresh);
        refreshListsRef.current();
        registerForPushNotificationsAfterLogin();
        return true;
      } catch {
        if (opts?.token && opts?.user) {
          const fresh = { ...opts.user, emailVerified: true };
          candidateRef.current = fresh;
          setCandidate(fresh);
          refreshListsRef.current();
          return true;
        }
        return false;
      }
    },
    []
  );

  const refreshEntitlements = useCallback(async () => {
    try {
      const data = await api<UserEntitlementsPayload>('/api/mobile/me/entitlements');
      setEntitlementsData(data);
      return data;
    } catch {
      return null;
    }
  }, []);

  const refreshLists = useCallback(async () => {
    if (!candidateRef.current) return;
    try {
      const [saved, apps] = await Promise.all([
        api<Job[]>('/api/mobile/saved').catch(() => [] as Job[]),
        api<Application[]>('/api/mobile/applications').catch(() => [] as Application[]),
      ]);
      setSavedIds(new Set(saved.map((j) => j.id)));
      setAppliedIds(new Set(apps.map((a) => a.requirementId).filter(Boolean) as string[]));
      if (candidateRef.current?.emailVerified !== false) {
        refreshUnreadMessages().catch(() => { });
      }
      if (candidateRef.current?.id) {
        refreshEntitlements().catch(() => { });
        initPurchasesForUser(candidateRef.current.id).catch(() => { });
      }
    } catch { /* non-fatal */ }
  }, [refreshUnreadMessages, refreshEntitlements]);
  refreshListsRef.current = refreshLists;

  const refreshProfile = useCallback(async () => {
    const profile = await api<Candidate>('/api/mobile/me');
    const next = {
      ...profile,
      photoUrl: resolveMediaUrl(profile.photoUrl),
      emailVerified: profile.emailVerified === true,
    };
    candidateRef.current = next;
    setCandidate(next);
    refreshEntitlements().catch(() => { });
  }, [refreshEntitlements]);

  const initializeApp = useCallback(async () => {
    setBooting(true);
    setInitError(null);
    try {
      const t = await loadToken();
      if (t && (await isSessionInactiveExpired())) {
        await clearAllAuthStorage();
        queryClient.clear();
        candidateRef.current = null;
        setCandidate(null);
        notifySessionExpired();
        return;
      }
      if (t) {
        try {
          const tokenUid = decodeTokenCandidateId(t);
          const profile = await api<Candidate>('/api/mobile/me');
          if (tokenUid && profile?.id && tokenUid !== profile.id) {
            await clearAllAuthStorage();
    queryClient.clear();
            candidateRef.current = null;
            setCandidate(null);
            return;
          }
          const next = {
            ...profile,
            photoUrl: resolveMediaUrl(profile.photoUrl),
            emailVerified: profile.emailVerified === true,
          };
          candidateRef.current = next;
          setCandidate(next);
          refreshLists();
        } catch (e: any) {
          if (e instanceof ApiError && (e.status === 401 || e.status === 403)) {
            await clearAllAuthStorage();
    queryClient.clear();
            candidateRef.current = null;
            setCandidate(null);
          } else {
            throw e;
          }
        }
      } else {
        await api('/api/mobile/jobs?limit=1');
      }
    } catch (e: any) {
      setInitError(e?.message || 'Unable to connect to GoJobSync. Please check your connection and try again.');
    } finally {
      setBooting(false);
    }
  }, [refreshLists]);

  useEffect(() => {
    initializeApp();
  }, [initializeApp]);

  // Real-time multi-device / cross-tab profile synchronization with clean teardown
  useEffect(() => {
    if (!candidate?.id) return;
    let active = true;

    let lastActiveSync = 0;
    const appSub = AppState.addEventListener('change', (nextState) => {
      if (nextState === 'active' && active && Date.now() - lastActiveSync > 60_000) {
        lastActiveSync = Date.now();
        refreshProfile().catch(() => { });
        if (candidate.emailVerified !== false) refreshUnreadMessages().catch(() => { });
      }
    });

    let bc: BroadcastChannel | null = null;
    if (Platform.OS === 'web' && typeof BroadcastChannel !== 'undefined') {
      try {
        bc = new BroadcastChannel('jobsync_profile_sync');
        bc.onmessage = (ev) => {
          if (active && ev?.data?.type === 'profile_updated' && ev?.data?.candidateId === candidate.id) {
            refreshProfile().catch(() => { });
          }
        };
      } catch {
        /* ignore */
      }
    }

    return () => {
      active = false;
      appSub.remove();
      try {
        bc?.close();
      } catch {
        /* ignore */
      }
    };
  }, [candidate?.id, candidate?.emailVerified, refreshProfile, refreshUnreadMessages]);

  const login = useCallback(async (email: string, password: string): Promise<LoginResult> => {
    await clearAllAuthStorage();
    queryClient.clear();
    candidateRef.current = null;
    setCandidate(null);
    setSavedIds(new Set());
    setAppliedIds(new Set());
    setUnreadMessages(0);
    setReadMessageIds(new Set());

    const deviceName = [Device.manufacturer, Device.modelName || Platform.OS].filter(Boolean).join(' ');
    const r = await api<any>('/api/mobile/auth/login', {
      method: 'POST', body: { email: email.trim().toLowerCase(), password, deviceName },
    });
    if (r?.requires2FA) {
      return {
        requires2FA: true,
        candidateId: r.candidateId,
        maskedEmail: r.maskedEmail,
        cooldownSeconds: r.cooldownSeconds || 60,
      };
    }
    await saveToken(r.token);
    if (r.refreshToken) await saveRefreshToken(r.refreshToken);
    await touchSessionActivity();
    const baseUser: Candidate = {
      ...(r.candidate || {}),
      photoUrl: resolveMediaUrl(r.candidate?.photoUrl),
      email: r.candidate?.email || email.trim().toLowerCase(),
      emailVerified: r.candidate?.emailVerified === true,
    };
    candidateRef.current = baseUser;
    setCandidate(baseUser);

    // Fetch full profile & lists in background with the new token; verify returned user matches token
    api<Candidate>('/api/mobile/me')
      .then((profile) => {
        if (baseUser.id && profile?.id && profile.id !== baseUser.id) return;
        const fresh = {
          ...profile,
          photoUrl: resolveMediaUrl(profile.photoUrl),
          emailVerified: profile.emailVerified === true,
        };
        candidateRef.current = fresh;
        setCandidate(fresh);
      })
      .catch(() => { });
    refreshLists().catch(() => { });
    prefetchHomeAndJobs();
    if (baseUser.emailVerified) {
      registerForPushNotificationsAfterLogin();
    } else {
      setUnreadMessages(0);
    }
    return { requires2FA: false, email: baseUser.email, emailVerified: Boolean(baseUser.emailVerified) };
  }, [refreshLists]);

  const verify2FA = useCallback(async (candidateId: string, otp: string): Promise<VerificationStatus> => {
    await clearAllAuthStorage();
    queryClient.clear();
    candidateRef.current = null;
    setCandidate(null);
    setSavedIds(new Set());
    setAppliedIds(new Set());
    setUnreadMessages(0);
    setReadMessageIds(new Set());

    const r = await api<{ token: string; refreshToken?: string; candidate: Candidate }>('/api/mobile/auth/verify-2fa', {
      method: 'POST',
      body: { candidateId, otp: otp.trim() },
    });
    await saveToken(r.token);
    if (r.refreshToken) await saveRefreshToken(r.refreshToken);
    await touchSessionActivity();
    const baseUser: Candidate = {
      ...(r.candidate || {}),
      emailVerified: r.candidate?.emailVerified === true,
    };
    candidateRef.current = baseUser;
    setCandidate(baseUser);
    api<Candidate>('/api/mobile/me')
      .then((profile) => {
        if (baseUser.id && profile?.id && profile.id !== baseUser.id) return;
        const fresh = { ...profile, emailVerified: profile.emailVerified === true };
        candidateRef.current = fresh;
        setCandidate(fresh);
      })
      .catch(() => { });
    refreshLists().catch(() => { });
    prefetchHomeAndJobs();
    if (baseUser.emailVerified) {
      registerForPushNotificationsAfterLogin();
    } else {
      setUnreadMessages(0);
    }
    return { email: baseUser.email, emailVerified: Boolean(baseUser.emailVerified) };
  }, [refreshLists]);

  const loginWithBiometrics = useCallback(async (): Promise<VerificationStatus> => {
    const res = await authenticateWithBiometrics();
    if (!res.ok) throw new Error(res.error);
    await saveToken(res.token);
    try {
      const me = await api<Candidate>('/api/mobile/me');
      const user = { ...me, emailVerified: me.emailVerified === true };
      candidateRef.current = user;
      setCandidate(user);
      if (user.emailVerified) {
        refreshLists();
        registerForPushNotificationsAfterLogin();
      } else {
        setUnreadMessages(0);
      }
      return { email: user.email, emailVerified: Boolean(user.emailVerified) };
    } catch {
      await saveToken(null);
      await disableBiometricLogin();
      throw new Error('Your saved session has expired. Please log in with email and password.');
    }
  }, [refreshLists]);

  const register: Ctx['register'] = useCallback(async (v) => {
    const res = await api<any>('/api/candidate-auth/register', { method: 'POST', body: v });
    await login(v.email, v.password);
    return {
      requiresEmailVerification: Boolean(res?.verified === false || res?.requiresEmailVerification || res?.emailVerified === false),
      email: String(res?.email || v.email).trim().toLowerCase(),
      message: res?.message,
    };
  }, [login]);

  const logout = useCallback(async () => {
    const rt = await getItem(STORAGE_KEYS.REFRESH_TOKEN).catch(() => null);
    await api('/api/mobile/auth/logout', {
      method: 'POST',
      body: { refreshToken: rt || undefined },
    }).catch(() => {});
    await unregisterPushTokenBeforeLogout();
    await clearAllAuthStorage();
    queryClient.clear();
    candidateRef.current = null;
    setCandidate(null);
    setSavedIds(new Set());
    setAppliedIds(new Set());
    setUnreadMessages(0);
    setReadMessageIds(new Set());
    router.replace('/login');
  }, []);

  const toggleSave = useCallback(async (jobId: string) => {
    const was = savedIds.has(jobId);
    setSavedIds((s) => { const n = new Set(s); was ? n.delete(jobId) : n.add(jobId); return n; }); // optimistic
    try {
      if (was) await api(`/api/mobile/saved?jobId=${encodeURIComponent(jobId)}`, { method: 'DELETE' });
      else await api('/api/mobile/saved', { method: 'POST', body: { jobId } });
    } catch (e) {
      setSavedIds((s) => { const n = new Set(s); was ? n.add(jobId) : n.delete(jobId); return n; }); // rollback
      throw e;
    }
  }, [savedIds]);

  const apply = useCallback(async (jobId: string, coverNote?: string) => {
    await api('/api/mobile/applications', { method: 'POST', body: { requirementId: jobId, coverNote } });
    setAppliedIds((s) => new Set(s).add(jobId));
  }, []);

  const saveProfile = useCallback(async (patch: Record<string, unknown>) => {
    const prev = candidateRef.current;
    if (prev && Object.keys(patch).length > 0) {
      setCandidate({ ...prev, ...patch } as Candidate); // optimistic UI update
    }
    try {
      const updated = await api<Candidate>('/api/mobile/me', { method: 'PUT', body: patch });
      const normalized = {
        ...updated,
        photoUrl: resolveMediaUrl(updated.photoUrl),
        emailVerified: updated.emailVerified === true,
      };
      candidateRef.current = normalized;
      setCandidate(normalized);
      broadcastSync(normalized);
    } catch (err) {
      setCandidate(prev); // rollback on backend error
      throw err;
    }
  }, [broadcastSync]);

  const value = useMemo<Ctx>(() => ({
    candidate, booting, initError, retryInit: initializeApp, savedIds, appliedIds, unreadMessages, readMessageIds,
    refreshUnreadMessages, markMessageRead, markAllMessagesRead, verifyEmailOtp, completeAlreadyVerified,
    login, verify2FA, loginWithBiometrics,
    register, logout, toggleSave, apply, saveProfile, refreshProfile, refreshLists,
    entitlementsData, refreshEntitlements,
    profileComplete: isProfileComplete(candidate),
  }), [candidate, booting, initError, initializeApp, savedIds, appliedIds, unreadMessages, readMessageIds, refreshUnreadMessages, markMessageRead, markAllMessagesRead, verifyEmailOtp, completeAlreadyVerified, login, verify2FA, loginWithBiometrics, register, logout, toggleSave, apply, saveProfile, refreshProfile, refreshLists, entitlementsData, refreshEntitlements]);

  return <AuthCtx.Provider value={value}>{children}</AuthCtx.Provider>;
}
