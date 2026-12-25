export type TabId = 'daily' | 'milestone' | 'routine' | 'weekly' | 'settings';
export type FilterId = 'all' | 'open' | 'done';
export type ThemeMode = 'dark' | 'light';
export type DailyIconId =
  | 'coffee'
  | 'code'
  | 'mic'
  | 'sparkles'
  | 'wallet'
  | 'flame'
  | 'book'
  | 'heart'
  | 'target'
  | 'dumbbell';

export declare const DEFAULTS: {
  readonly FIRESTORE_DATABASE_ID: string;
  readonly DASHBOARD_DOC_PATH: string;
  readonly SEED_SNAPSHOT_DOC_PATH: string;
  readonly AUTH_DOC_PATH: string;
  readonly COOKIE_NAME: string;
  readonly DEFAULT_THEME: ThemeMode;
  readonly DEFAULT_FILTER: FilterId;
  readonly DEFAULT_TAB: TabId;
  readonly APP_EXPORT_NAME: string;
  readonly SCHEMA_VERSION: number;
};

export declare const LIMITS: {
  readonly MAX_TITLE_LEN: number;
  readonly MAX_SHORT_LEN: number;
  readonly MAX_TEXT_LEN: number;
  readonly MAX_FRAMEWORK_LEN: number;
  readonly MAX_LIST_ITEMS: number;
  readonly PIN_MIN_LEN: number;
  readonly PIN_MAX_LEN: number;
  readonly AUTH_MAX_ATTEMPTS: number;
  readonly AUTH_WINDOW_MS: number;
  readonly SSE_PING_INTERVAL_MS: number;
  readonly COOKIE_MAX_AGE_SECONDS: number;
};

export declare const API_PATHS: {
  readonly healthz: string;
  readonly authStatus: string;
  readonly authVerify: string;
  readonly authChangePin: string;
  readonly authLogout: string;
  readonly dashboard: string;
  readonly dashboardStream: string;
  readonly dashboardMutate: string;
  readonly dashboardImport: string;
  readonly dashboardReset: string;
};

export declare const SSE_EVENTS: {
  readonly SNAPSHOT: 'snapshot';
  readonly PING: 'ping';
};

export declare const TABS: ReadonlyArray<{
  readonly id: TabId;
  readonly label: string;
  readonly shortLabel: string;
  readonly icon: string;
}>;

export declare const FILTERS: ReadonlyArray<{
  readonly id: FilterId;
  readonly label: string;
}>;

export declare const DOW_LABELS: readonly string[];

export declare const DAILY_ICONS: ReadonlyArray<{
  readonly id: DailyIconId;
  readonly label: string;
}>;

export declare const STORAGE_KEYS: {
  readonly UI_PREFS: string;
  readonly DEVICE_TOKEN: string;
};
