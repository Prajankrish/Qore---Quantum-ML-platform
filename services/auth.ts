import { LearningTrackKey, User, UserProgressMap } from '../types';
import { CORE_CURRICULUM } from '../data/curriculum';
import { ApiError, apiFetch, getAccessToken, setAccessToken } from './backendClient';

const LEGACY_USERS_KEY = 'qore_users';
const SESSION_KEY = 'qore_session';
const TRACK_ORDER: LearningTrackKey[] = ['basics', 'gates', 'vqc', 'mitigation'];

const getDefaultProgress = (): UserProgressMap => ({
  basics: 'in-progress',
  gates: 'locked',
  vqc: 'locked',
  mitigation: 'locked',
});

export const computeProgressFromCompleted = (
  completedIds: string[],
  role?: User['role']
): UserProgressMap => {
  if (role === 'admin') {
    return { basics: 'completed', gates: 'completed', vqc: 'completed', mitigation: 'completed' };
  }

  const progress = getDefaultProgress();
  let previousCompleted = true;

  for (const track of TRACK_ORDER) {
    const trackModules = CORE_CURRICULUM.filter((m) => m.trackKey === track);
    const completedCount = trackModules.filter((m) => completedIds.includes(m.id)).length;

    if (trackModules.length > 0 && completedCount === trackModules.length) {
      progress[track] = 'completed';
      previousCompleted = true;
    } else if (previousCompleted || completedCount > 0) {
      progress[track] = 'in-progress';
      previousCompleted = false;
    } else {
      progress[track] = 'locked';
      previousCompleted = false;
    }
  }

  return progress;
};

const computeXp = (completedIds: string[], quizScores: Record<string, number>): number => {
  return CORE_CURRICULUM.reduce((total, mod) => {
    if (!completedIds.includes(mod.id)) return total;
    const quizBonus = quizScores[mod.id] === 100 ? 25 : 0;
    return total + mod.xpReward + quizBonus;
  }, 0);
};

const hydrateUser = (raw: any): User => {
  const completedModuleIds: string[] = Array.isArray(raw.completedModuleIds)
    ? raw.completedModuleIds
    : [];
  const quizScores: Record<string, number> = raw.quizScores || {};
  const role: User['role'] =
    raw.role === 'admin' || raw.role === 'researcher' ? raw.role : 'student';

  const user: User = {
    id: raw.id,
    email: raw.email,
    name: raw.name,
    role,
    avatar: raw.avatar,
    joinedAt: raw.joinedAt || new Date().toISOString(),
    streak: Number(raw.streak) || 1,
    lastLoginDate: raw.lastLoginDate || new Date().toISOString(),
    completedModuleIds,
    quizScores,
    learningInterests: Array.isArray(raw.learningInterests) ? raw.learningInterests : [],
    xp: typeof raw.xp === 'number' ? raw.xp : computeXp(completedModuleIds, quizScores),
    progress: raw.progress || computeProgressFromCompleted(completedModuleIds, role),
    subscription: raw.subscription || {
      planId: role === 'researcher' ? 'Researcher' : 'Starter',
      status: 'active',
      currentPeriodEnd: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000).toISOString(),
      cancelAtPeriodEnd: false,
      usage: {
        qpuSeconds: 0,
        qpuLimit: role === 'researcher' ? 500 * 3600 : 3600,
        storageUsedGB: 0,
        storageLimitGB: role === 'researcher' ? 100 : 5,
      },
    },
    savedPaperIds: raw.savedPaperIds || [],
  };

  if (Array.isArray(raw.labChallenges)) {
    localStorage.setItem(`qore_lab_challenges_${user.id}`, JSON.stringify(raw.labChallenges));
  }

  return user;
};

const persistProgressToBackend = async (user: User) => {
  if (!getAccessToken()) return;
  try {
    const labRaw = localStorage.getItem(`qore_lab_challenges_${user.id}`);
    const labChallenges = labRaw ? JSON.parse(labRaw) : [];
    await apiFetch('/api/learning/progress', {
      method: 'PUT',
      body: JSON.stringify({
        xp: user.xp || 0,
        completedModuleIds: user.completedModuleIds || [],
        quizScores: user.quizScores || {},
        learningInterests: user.learningInterests || [],
        labChallenges,
      }),
    });
  } catch (err) {
    console.warn('Could not sync learning progress to backend:', err);
  }
};

export const authService = {
  clearLegacyAuthData() {
    if (typeof window === 'undefined') return;
    localStorage.removeItem(LEGACY_USERS_KEY);
    Object.keys(localStorage)
      .filter((k) => k.startsWith('qore_pass_'))
      .forEach((k) => localStorage.removeItem(k));

    // If a stale session exists without a real JWT access token, clear it
    if (localStorage.getItem(SESSION_KEY) && !getAccessToken()) {
      localStorage.removeItem(SESSION_KEY);
    }
  },

  clearAllAuthData() {
    if (typeof window === 'undefined') return;
    this.clearLegacyAuthData();
    setAccessToken(null);
    localStorage.removeItem(SESSION_KEY);
  },

  getCurrentUser(): User | null {
    if (!getAccessToken()) return null;
    const sessionStr = localStorage.getItem(SESSION_KEY);
    if (!sessionStr) return null;
    try {
      return hydrateUser(JSON.parse(sessionStr));
    } catch {
      return null;
    }
  },

  async fetchAllUsers(): Promise<User[]> {
    try {
      const list = await apiFetch<any[]>('/api/admin/users');
      return list.map(hydrateUser);
    } catch {
      const current = this.getCurrentUser();
      return current ? [current] : [];
    }
  },

  async fetchCurrentUser(tokenOverride?: string): Promise<User | null> {
    if (tokenOverride) {
      setAccessToken(tokenOverride);
    }
    if (!getAccessToken()) {
      localStorage.removeItem(SESSION_KEY);
      return null;
    }

    try {
      const remoteUser = await apiFetch<any>('/auth/me');
      const hydrated = hydrateUser(remoteUser);
      localStorage.setItem(SESSION_KEY, JSON.stringify(hydrated));
      return hydrated;
    } catch (err) {
      if (err instanceof ApiError && (err.status === 401 || err.status === 404)) {
        this.logout();
        return null;
      }
      return this.getCurrentUser();
    }
  },

  async login(
    email: string,
    password: string
  ): Promise<{ success: boolean; message?: string; user?: User }> {
    this.clearLegacyAuthData();
    try {
      const data = await apiFetch<{ access_token: string; user: any }>('/auth/login', {
        method: 'POST',
        body: JSON.stringify({ email: email.trim().toLowerCase(), password }),
      });
      setAccessToken(data.access_token);
      const user = hydrateUser(data.user);
      localStorage.setItem(SESSION_KEY, JSON.stringify(user));
      return { success: true, user };
    } catch (err: any) {
      return {
        success: false,
        message: err?.message || 'Unable to sign in. Verify your credentials and backend server.',
      };
    }
  },

  loginWithProvider(
    provider: 'Google' | 'GitHub',
    role: 'student' | 'researcher'
  ): { success: boolean; user?: User } {
    // Only used when MockOAuth demo screen is explicitly triggered
    const socialEmail = `user@${provider.toLowerCase()}.com`;
    const user = hydrateUser({
      id: `user_${Date.now()}`,
      email: socialEmail,
      name: `${provider} User`,
      role,
      joinedAt: new Date().toISOString(),
      streak: 1,
      lastLoginDate: new Date().toISOString(),
      xp: 0,
      completedModuleIds: [],
      quizScores: {},
      learningInterests: [],
    });
    setAccessToken('demo_oauth_session');
    localStorage.setItem(SESSION_KEY, JSON.stringify(user));
    return { success: true, user };
  },

  async register(
    email: string,
    password: string,
    name: string,
    role: 'student' | 'researcher'
  ): Promise<{ success: boolean; message?: string; user?: User }> {
    this.clearLegacyAuthData();
    try {
      const data = await apiFetch<{ access_token: string; user: any }>('/auth/register', {
        method: 'POST',
        body: JSON.stringify({
          email: email.trim().toLowerCase(),
          password,
          name: name.trim(),
          role,
        }),
      });
      setAccessToken(data.access_token);
      const user = hydrateUser(data.user);
      localStorage.setItem(SESSION_KEY, JSON.stringify(user));
      return { success: true, user };
    } catch (err: any) {
      return {
        success: false,
        message: err?.message || 'Registration failed. Ensure the backend server is running.',
      };
    }
  },

  logout() {
    setAccessToken(null);
    localStorage.removeItem(SESSION_KEY);
  },

  updateProfile(updates: Partial<User>): User | null {
    const currentUser = this.getCurrentUser();
    if (!currentUser) return null;

    if (updates.role && currentUser.role !== 'admin') {
      delete updates.role;
    }

    const updatedUser = hydrateUser({ ...currentUser, ...updates });
    localStorage.setItem(SESSION_KEY, JSON.stringify(updatedUser));
    return updatedUser;
  },

  completeLearningModule(moduleId: string, quizScore?: number): User | null {
    const currentUser = this.getCurrentUser();
    if (!currentUser) return null;

    const completedModuleIds = Array.from(
      new Set([...(currentUser.completedModuleIds || []), moduleId])
    );
    const quizScores = { ...(currentUser.quizScores || {}) };
    if (typeof quizScore === 'number') {
      quizScores[moduleId] = Math.max(quizScores[moduleId] || 0, quizScore);
    }

    const xp = computeXp(completedModuleIds, quizScores);
    const progress = computeProgressFromCompleted(completedModuleIds, currentUser.role);

    const updated = this.updateProfile({
      completedModuleIds,
      quizScores,
      xp,
      progress,
    });

    if (updated) {
      void persistProgressToBackend(updated);
    }
    if (typeof window !== 'undefined') {
      window.dispatchEvent(new CustomEvent('qoreProgressUpdated'));
    }
    return updated;
  },

  saveLearningInterests(interests: string[]): User | null {
    const updated = this.updateProfile({ learningInterests: interests });
    if (updated) {
      void persistProgressToBackend(updated);
    }
    return updated;
  },

  saveLabChallenges(challenges: string[]): void {
    const currentUser = this.getCurrentUser();
    if (!currentUser) return;
    localStorage.setItem(`qore_lab_challenges_${currentUser.id}`, JSON.stringify(challenges));
    void persistProgressToBackend(currentUser);
  },
};
