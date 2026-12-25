import type {
  AssetsConfig,
  AssetsSummary,
  BadmintonGoal,
  BadmintonSummary,
  DailyItem,
  DashboardState,
  DeadlineItem,
  DueTone,
  EnglishPhase,
  GoalA,
  GoalStat,
  HyroxGoal,
  HyroxSummary,
  TaskItem,
} from './types';
import type { FilterId } from './constants';

export declare function pad(n: number): string;
export declare function toYmd(date: Date): string;
export declare function todayYmd(): string;
export declare function isValidYmd(str: unknown): str is string;
export declare function diffDaysYmd(aYmd: string, bYmd: string): number;
export declare function addDaysYmd(ymdStr: string, deltaDays: number): string;
export declare function getDayOfWeekYmd(ymdStr: string): number;
export declare function formatMmDd(ymdStr: string): string;
export declare function formatDotDate(ymdStr: string): string;
export declare function pctOf(done: number, total: number): number;
export declare function formatMan(n: number): string;
export declare function getWeekNo(currentYmd: string, startYmd: string, totalWeeks: number): number;
export declare function getWeekRange(weekNo: number, startYmd: string): [string, string];
export declare function getPhaseOfWeek(
  weekNo: number,
  startYmd: string,
  phases: EnglishPhase[]
): EnglishPhase;
export declare function getDBadge(dueYmd: string, currentYmd: string): string;
export declare function getDueTone(dueYmd: string, done: boolean, currentYmd: string): DueTone;
export declare function parseDurationToSec(str?: string): number | null;
export declare function formatSecToHms(sec: number): string;
export declare function countDone(list?: ReadonlyArray<{ done: boolean }>): number;
export declare function getGoalATasks(goal: GoalA): TaskItem[];
export declare function computeGoalStats(state: DashboardState): GoalStat[];
export declare function computeOverallPct(stats: GoalStat[]): number;
export declare function computeDeadlines(state: DashboardState): DeadlineItem[];
export declare function isDayItemDone(
  daily: Record<string, Record<string, boolean>>,
  dateYmd: string,
  itemId: string
): boolean;
export declare function computeDailyStreak(
  daily: Record<string, Record<string, boolean>>,
  itemId: string,
  currentYmd: string
): number;
export declare function computeAllDoneStreak(
  daily: Record<string, Record<string, boolean>>,
  dailyItems: DailyItem[],
  currentYmd: string
): number;
export declare function computeAssetsSummary(assets: AssetsConfig): AssetsSummary;
export declare function computeHyroxSummary(hyrox: HyroxGoal): HyroxSummary;
export declare function computeBadmintonSummary(badminton: BadmintonGoal): BadmintonSummary;
export declare function passesFilter(done: boolean, filter: FilterId): boolean;
export declare function normalizeDashboardState(
  raw: unknown,
  fallback?: DashboardState
): DashboardState;
export declare function exportDashboardJson(state: DashboardState): string;
export declare function parseImportedJson(
  text: string,
  fallback?: DashboardState
): DashboardState;
