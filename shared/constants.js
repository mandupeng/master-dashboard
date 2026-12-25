/**
 * Single Source of Truth (SSOT) shared between frontend (React/TS) and backend (Express/Firestore).
 */

export const DEFAULTS = Object.freeze({
  FIRESTORE_DATABASE_ID: 'master-dashboard-db',
  DASHBOARD_DOC_PATH: 'dashboards/primary',
  SEED_SNAPSHOT_DOC_PATH: '_system/seed_snapshot',
  AUTH_DOC_PATH: '_system/auth',
  COOKIE_NAME: 'md_session',
  DEFAULT_THEME: 'dark',
  DEFAULT_FILTER: 'all',
  DEFAULT_TAB: 'daily',
  APP_EXPORT_NAME: 'master-dashboard',
  SCHEMA_VERSION: 2,
});

export const LIMITS = Object.freeze({
  MAX_TITLE_LEN: 300,
  MAX_SHORT_LEN: 80,
  MAX_TEXT_LEN: 1000,
  MAX_FRAMEWORK_LEN: 20000,
  MAX_LIST_ITEMS: 300,
  PIN_MIN_LEN: 4,
  PIN_MAX_LEN: 12,
  AUTH_MAX_ATTEMPTS: 12,
  AUTH_WINDOW_MS: 15 * 60 * 1000,
  SSE_PING_INTERVAL_MS: 25 * 1000,
  COOKIE_MAX_AGE_SECONDS: 365 * 24 * 60 * 60,
});

export const API_PATHS = Object.freeze({
  healthz: '/healthz',
  authStatus: '/api/auth/status',
  authVerify: '/api/auth/verify',
  authChangePin: '/api/auth/change-pin',
  authLogout: '/api/auth/logout',
  dashboard: '/api/dashboard',
  dashboardStream: '/api/dashboard/stream',
  dashboardMutate: '/api/dashboard/mutate',
  dashboardImport: '/api/dashboard/import',
  dashboardReset: '/api/dashboard/reset',
});

export const SSE_EVENTS = Object.freeze({
  SNAPSHOT: 'snapshot',
  PING: 'ping',
});

export const TABS = Object.freeze([
  { id: 'daily', label: '오늘', shortLabel: '오늘', icon: 'sun' },
  { id: 'milestone', label: '마일스톤 (A)', shortLabel: '마일스톤', icon: 'flag' },
  { id: 'routine', label: '루틴·테스트 (B)', shortLabel: '루틴', icon: 'activity' },
  { id: 'weekly', label: '주간 시간표', shortLabel: '주간', icon: 'calendar' },
  { id: 'settings', label: '설정 · 동기화', shortLabel: '설정', icon: 'settings' },
]);

export const FILTERS = Object.freeze([
  { id: 'all', label: '전체' },
  { id: 'open', label: '미완료' },
  { id: 'done', label: '완료' },
]);

export const DOW_LABELS = Object.freeze(['일', '월', '화', '수', '목', '금', '토']);

export const DAILY_ICONS = Object.freeze([
  { id: 'coffee', label: '작업' },
  { id: 'code', label: '개발' },
  { id: 'mic', label: '스피킹' },
  { id: 'sparkles', label: '케어' },
  { id: 'wallet', label: '재무' },
  { id: 'flame', label: '운동' },
  { id: 'book', label: '학습' },
  { id: 'heart', label: '건강' },
  { id: 'target', label: '집중' },
  { id: 'dumbbell', label: '트레이닝' },
]);

export const STORAGE_KEYS = Object.freeze({
  UI_PREFS: 'master_dashboard_ui_prefs_v2',
  DEVICE_TOKEN: 'master_dashboard_device_token_v2',
});
