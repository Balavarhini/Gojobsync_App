import React, { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import { AppState, Platform } from 'react-native';
import { api, ApiError, Application, Candidate, Job, loadToken, Message, parseSkills, saveToken } from './api';
import { authenticateWithBiometrics, disableBiometricLogin } from './biometrics';
import { registerForPushNotificationsAfterLogin, unregisterPushTokenBeforeLogout } from './notifications';

export type LoginResult =
  | { requires2FA: false }
  | { requires2FA: true; candidateId: string; maskedEmail: string; cooldownSeconds: number };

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
  refreshUnreadMessages: () => Promise<void>;
  login: (email: string, password: string) => Promise<LoginResult>;
  verify2FA: (candidateId: string, otp: string) => Promise<void>;
  loginWithBiometrics: () => Promise<void>;
  register: (v: { name: string; email: string; phone: string; password: string }) => Promise<RegisterResult>;
  logout: () => Promise<void>;
  toggleSave: (jobId: string) => Promise<void>;
  apply: (jobId: string, coverNote?: string) => Promise<void>;
  saveProfile: (patch: Record<string, unknown>) => Promise<void>;
  refreshProfile: () => Promise<void>;
  refreshLists: () => Promise<void>;
  profileComplete: boolean;
};

const AuthCtx = createContext<Ctx>(null as any);
export const useAuth = () => useContext(AuthCtx);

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
  const candidateRef = useRef<Candidate | null>(null);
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
    try {
      const list = await api<Message[]>('/api/mobile/messages');
      const count = Array.isArray(list)
        ? list.filter((m) => m.sender !== 'candidate' && !m.isRead).length
        : 0;
      setUnreadMessages(count);
    } catch {
      /* non-fatal */
    }
  }, []);

  const refreshLists = useCallback(async () => {
    try {
      const [saved, apps] = await Promise.all([
        api<Job[]>('/api/mobile/saved'),
        api<Application[]>('/api/mobile/applications'),
      ]);
      setSavedIds(new Set(saved.map((j) => j.id)));
      setAppliedIds(new Set(apps.map((a) => a.requirementId).filter(Boolean) as string[]));
      refreshUnreadMessages();
    } catch { /* non-fatal */ }
  }, [refreshUnreadMessages]);

  const refreshProfile = useCallback(async () => {
    setCandidate(await api<Candidate>('/api/mobile/me'));
  }, []);

  const initializeApp = useCallback(async () => {
    setBooting(true);
    setInitError(null);
    try {
      const t = await loadToken();
      if (t) {
        try {
          setCandidate(await api<Candidate>('/api/mobile/me'));
          refreshLists();
        } catch (e: any) {
          if (e instanceof ApiError && (e.status === 401 || e.status === 403)) {
            await saveToken(null);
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

    const appSub = AppState.addEventListener('change', (nextState) => {
      if (nextState === 'active' && active) {
        refreshProfile().catch(() => {});
        refreshUnreadMessages().catch(() => {});
      }
    });

    let bc: BroadcastChannel | null = null;
    if (Platform.OS === 'web' && typeof BroadcastChannel !== 'undefined') {
      try {
        bc = new BroadcastChannel('jobsync_profile_sync');
        bc.onmessage = (ev) => {
          if (active && ev?.data?.type === 'profile_updated' && ev?.data?.candidateId === candidate.id) {
            refreshProfile().catch(() => {});
          }
        };
      } catch {
        /* ignore */
      }
    }

    const timer = setInterval(() => {
      if (active) refreshProfile().catch(() => {});
    }, 15000);

    return () => {
      active = false;
      appSub.remove();
      clearInterval(timer);
      try {
        bc?.close();
      } catch {
        /* ignore */
      }
    };
  }, [candidate?.id, refreshProfile]);

  const login = useCallback(async (email: string, password: string): Promise<LoginResult> => {
    const r = await api<any>('/api/mobile/auth/login', {
      method: 'POST', body: { email: email.trim(), password },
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
    setCandidate(r.candidate);
    refreshLists();
    registerForPushNotificationsAfterLogin();
    return { requires2FA: false };
  }, [refreshLists]);

  const verify2FA = useCallback(async (candidateId: string, otp: string) => {
    const r = await api<{ token: string; candidate: Candidate }>('/api/mobile/auth/verify-2fa', {
      method: 'POST',
      body: { candidateId, otp: otp.trim() },
    });
    await saveToken(r.token);
    setCandidate(r.candidate);
    refreshLists();
    registerForPushNotificationsAfterLogin();
  }, [refreshLists]);

  const loginWithBiometrics = useCallback(async () => {
    const res = await authenticateWithBiometrics();
    if (!res.ok) throw new Error(res.error);
    await saveToken(res.token);
    try {
      const me = await api<Candidate>('/api/mobile/me');
      setCandidate(me);
      refreshLists();
      registerForPushNotificationsAfterLogin();
    } catch {
      await saveToken(null);
      await disableBiometricLogin();
      throw new Error('Your saved session has expired. Please log in with email and password.');
    }
  }, [refreshLists]);

  const register: Ctx['register'] = useCallback(async (v) => {
    const res = await api<any>('/api/candidate-auth/register', { method: 'POST', body: v });
    if (res?.requiresEmailVerification) {
      return {
        requiresEmailVerification: true,
        email: res.email || v.email,
        message: res.message,
      };
    }
    await login(v.email, v.password);
    return { requiresEmailVerification: false, email: v.email };
  }, [login]);

  const logout = useCallback(async () => {
    await unregisterPushTokenBeforeLogout();
    await saveToken(null);
    setCandidate(null); setSavedIds(new Set()); setAppliedIds(new Set()); setUnreadMessages(0);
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
      setCandidate(updated);
      broadcastSync(updated);
    } catch (err) {
      setCandidate(prev); // rollback on backend error
      throw err;
    }
  }, [broadcastSync]);

  const value = useMemo<Ctx>(() => ({
    candidate, booting, initError, retryInit: initializeApp, savedIds, appliedIds, unreadMessages, refreshUnreadMessages, login, verify2FA, loginWithBiometrics,
    register, logout, toggleSave, apply, saveProfile, refreshProfile, refreshLists,
    profileComplete: isProfileComplete(candidate),
  }), [candidate, booting, initError, initializeApp, savedIds, appliedIds, unreadMessages, refreshUnreadMessages, login, verify2FA, loginWithBiometrics, register, logout, toggleSave, apply, saveProfile, refreshProfile, refreshLists]);

  return <AuthCtx.Provider value={value}>{children}</AuthCtx.Provider>;
}
