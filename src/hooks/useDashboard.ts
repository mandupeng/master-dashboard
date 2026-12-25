import { useCallback, useEffect, useRef, useState } from 'react';
import { useColorMode, useToast } from '@chakra-ui/react';
import { DEFAULTS, SSE_EVENTS, STORAGE_KEYS, type FilterId, type TabId, type ThemeMode } from '../../shared/constants';
import { applyDashboardMutation } from '../../shared/mutations';
import type { DashboardState, MutationAction, UiPrefs } from '../../shared/types';
import {
  changePin,
  createDashboardEventSource,
  fetchAuthStatus,
  fetchDashboard,
  importDashboardJson,
  logoutDevice,
  mutateDashboard,
  resetDashboard,
  verifyPin,
} from '../lib/api';

export type AuthPhase = 'checking' | 'locked' | 'ready';
export type SyncStatus = 'connecting' | 'live' | 'reconnecting';

function loadUiPrefs(): UiPrefs {
  const fallback: UiPrefs = {
    theme: DEFAULTS.DEFAULT_THEME,
    filter: DEFAULTS.DEFAULT_FILTER,
    tab: DEFAULTS.DEFAULT_TAB,
    open: {},
  };
  try {
    const raw = window.localStorage.getItem(STORAGE_KEYS.UI_PREFS);
    if (!raw) return fallback;
    const parsed = JSON.parse(raw) as Partial<UiPrefs>;
    return {
      theme: parsed.theme === 'light' ? 'light' : 'dark',
      filter: parsed.filter === 'open' || parsed.filter === 'done' ? parsed.filter : 'all',
      tab:
        parsed.tab === 'milestone' ||
        parsed.tab === 'routine' ||
        parsed.tab === 'weekly' ||
        parsed.tab === 'settings'
          ? parsed.tab
          : 'daily',
      open: parsed.open && typeof parsed.open === 'object' ? parsed.open : {},
    };
  } catch {
    return fallback;
  }
}

function saveUiPrefs(prefs: UiPrefs): void {
  try {
    window.localStorage.setItem(STORAGE_KEYS.UI_PREFS, JSON.stringify(prefs));
  } catch {
    // Ignore storage errors
  }
}

export function useDashboard() {
  const toast = useToast();
  const { setColorMode } = useColorMode();

  const [authPhase, setAuthPhase] = useState<AuthPhase>('checking');
  const [pinInitialized, setPinInitialized] = useState(true);
  const [state, setState] = useState<DashboardState | null>(null);
  const [syncStatus, setSyncStatus] = useState<SyncStatus>('connecting');
  const [lastSyncedAt, setLastSyncedAt] = useState<string>('');
  const [ui, setUi] = useState<UiPrefs>(() => loadUiPrefs());

  const pendingMutationsRef = useRef(0);
  const sseRef = useRef<EventSource | null>(null);

  useEffect(() => {
    setColorMode(ui.theme);
    saveUiPrefs(ui);
  }, [ui, setColorMode]);

  const updateUi = useCallback((updater: (prev: UiPrefs) => UiPrefs) => {
    setUi((prev) => updater(prev));
  }, []);

  const setTab = useCallback((tab: TabId) => {
    updateUi((prev) => ({ ...prev, tab }));
    window.scrollTo({ top: 0, behavior: 'instant' as ScrollBehavior });
  }, [updateUi]);

  const setFilter = useCallback((filter: FilterId) => {
    updateUi((prev) => ({ ...prev, filter }));
  }, [updateUi]);

  const setTheme = useCallback((theme: ThemeMode) => {
    updateUi((prev) => ({ ...prev, theme }));
  }, [updateUi]);

  const toggleTheme = useCallback(() => {
    updateUi((prev) => ({ ...prev, theme: prev.theme === 'dark' ? 'light' : 'dark' }));
  }, [updateUi]);

  const toggleAccordion = useCallback((key: string, forceOpen?: boolean) => {
    updateUi((prev) => ({
      ...prev,
      open: {
        ...prev.open,
        [key]: forceOpen !== undefined ? forceOpen : !prev.open[key],
      },
    }));
  }, [updateUi]);

  const refreshFromServer = useCallback(async () => {
    try {
      const { state: serverState } = await fetchDashboard();
      setState(serverState);
      setLastSyncedAt(new Date().toISOString());
    } catch (err) {
      const status = (err as { status?: number })?.status;
      if (status === 401) {
        setAuthPhase('locked');
        setState(null);
      }
    }
  }, []);

  // Initial auth check
  useEffect(() => {
    let active = true;
    (async () => {
      try {
        const res = await fetchAuthStatus();
        if (!active) return;
        setPinInitialized(res.initialized);
        if (res.authenticated) {
          const { state: loaded } = await fetchDashboard();
          if (!active) return;
          setState(loaded);
          setLastSyncedAt(new Date().toISOString());
          setAuthPhase('ready');
        } else {
          setAuthPhase('locked');
        }
      } catch {
        if (!active) return;
        setAuthPhase('locked');
      }
    })();
    return () => {
      active = false;
    };
  }, []);

  // Live Firestore SSE stream across all devices
  useEffect(() => {
    if (authPhase !== 'ready') return;

    let closed = false;
    let retryTimer: ReturnType<typeof setTimeout> | null = null;
    let attempt = 0;

    const connect = () => {
      if (closed) return;
      setSyncStatus(attempt === 0 ? 'connecting' : 'reconnecting');
      const es = createDashboardEventSource();
      sseRef.current = es;

      es.addEventListener(SSE_EVENTS.SNAPSHOT, (ev) => {
        try {
          const parsed = JSON.parse((ev as MessageEvent).data) as { state?: DashboardState };
          if (parsed?.state && pendingMutationsRef.current === 0) {
            setState(parsed.state);
          }
          setSyncStatus('live');
          setLastSyncedAt(new Date().toISOString());
          attempt = 0;
        } catch {
          // Ignore malformed event
        }
      });

      es.addEventListener(SSE_EVENTS.PING, () => {
        setSyncStatus('live');
      });

      es.onopen = () => {
        setSyncStatus('live');
        attempt = 0;
      };

      es.onerror = () => {
        es.close();
        if (closed) return;
        setSyncStatus('reconnecting');
        const delay = Math.min(15000, 1000 * 2 ** Math.min(attempt, 4));
        attempt += 1;
        retryTimer = setTimeout(connect, delay);
      };
    };

    connect();

    const onVisible = () => {
      if (document.visibilityState === 'visible') {
        void refreshFromServer();
      }
    };
    document.addEventListener('visibilitychange', onVisible);

    return () => {
      closed = true;
      document.removeEventListener('visibilitychange', onVisible);
      if (retryTimer) clearTimeout(retryTimer);
      sseRef.current?.close();
      sseRef.current = null;
    };
  }, [authPhase, refreshFromServer]);

  const unlockWithPin = useCallback(async (pin: string) => {
    await verifyPin(pin);
    const { state: loaded } = await fetchDashboard();
    setState(loaded);
    setPinInitialized(true);
    setLastSyncedAt(new Date().toISOString());
    setAuthPhase('ready');
  }, []);

  const updatePin = useCallback(
    async (currentPin: string, newPin: string) => {
      await changePin(currentPin, newPin);
      toast({ title: '패스코드를 변경했어요', status: 'success', duration: 2200, position: 'bottom' });
    },
    [toast]
  );

  const lockDevice = useCallback(async () => {
    sseRef.current?.close();
    await logoutDevice();
    setState(null);
    setAuthPhase('locked');
  }, []);

  const mutate = useCallback(
    async (action: MutationAction, options?: { silent?: boolean; successToast?: string }) => {
      let prevSnapshot: DashboardState | null = null;
      pendingMutationsRef.current += 1;
      setState((prev) => {
        if (!prev) return prev;
        prevSnapshot = prev;
        try {
          return applyDashboardMutation(prev, action);
        } catch {
          return prev;
        }
      });

      try {
        const { state: serverState } = await mutateDashboard(action);
        pendingMutationsRef.current = Math.max(0, pendingMutationsRef.current - 1);
        if (pendingMutationsRef.current === 0) {
          setState(serverState);
        }
        setLastSyncedAt(new Date().toISOString());
        if (options?.successToast) {
          toast({ title: options.successToast, status: 'success', duration: 2000, position: 'bottom' });
        }
        return true;
      } catch (err) {
        pendingMutationsRef.current = Math.max(0, pendingMutationsRef.current - 1);
        if (prevSnapshot) setState(prevSnapshot);
        const status = (err as { status?: number })?.status;
        if (status === 401) {
          setAuthPhase('locked');
          setState(null);
          return false;
        }
        if (!options?.silent) {
          toast({
            title: err instanceof Error ? err.message : '저장에 실패했어요',
            status: 'error',
            duration: 2800,
            position: 'bottom',
          });
        }
        return false;
      }
    },
    [toast]
  );

  const importJson = useCallback(
    async (text: string) => {
      const { state: next } = await importDashboardJson(text);
      setState(next);
      setLastSyncedAt(new Date().toISOString());
      toast({ title: '데이터를 불러왔어요', status: 'success', duration: 2200, position: 'bottom' });
    },
    [toast]
  );

  const resetAll = useCallback(async () => {
    const { state: fresh } = await resetDashboard();
    setState(fresh);
    setLastSyncedAt(new Date().toISOString());
    toast({ title: '초기화했어요', status: 'success', duration: 2200, position: 'bottom' });
  }, [toast]);

  return {
    authPhase,
    pinInitialized,
    state,
    ui,
    syncStatus,
    lastSyncedAt,
    setTab,
    setFilter,
    setTheme,
    toggleTheme,
    toggleAccordion,
    unlockWithPin,
    updatePin,
    lockDevice,
    mutate,
    importJson,
    resetAll,
  };
}
