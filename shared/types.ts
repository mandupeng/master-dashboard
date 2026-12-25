import type { DailyIconId, FilterId, TabId, ThemeMode } from './constants';

export interface MetaConfig {
  title: string;
  start: string;
  end: string;
  weeks: number;
  weeklyLimitKRW: number;
}

export interface DailyItem {
  id: string;
  icon: DailyIconId | string;
  title: string;
  desc: string;
}

export interface QuickTodo {
  id: string;
  title: string;
  done: boolean;
}

export interface WeeklyScheduleDay {
  dow: number;
  name: string;
  company: string;
  deep: string;
  workout: string;
  english: string;
}

export interface TaskItem {
  id: string;
  title: string;
  due: string;
  done: boolean;
}

export interface Trunk {
  id: string;
  title: string;
  range: string;
  tasks: TaskItem[];
}

export interface GoalA {
  id: string;
  no: number;
  shortName: string;
  title: string;
  sub: string;
  revenueTarget?: number;
  trunks: Trunk[];
}

export interface AssetLine {
  id: string;
  label: string;
  value: number;
}

export interface AssetsConfig {
  existing: AssetLine[];
  retirement: AssetLine[];
  goal: number;
  gapNote: string;
}

export interface EnglishPhase {
  id: string;
  label: string;
  rule: string;
  until: string;
}

export interface QaItem {
  id: string;
  q: string;
  a: string;
}

export interface EnglishWeekRecord {
  rec: boolean;
  res: 'O' | 'X' | null;
}

export interface EnglishGoal {
  no: number;
  shortName: string;
  title: string;
  sub: string;
  targetNote: string;
  phases: EnglishPhase[];
  framework: string;
  qa: QaItem[];
  weeks: Record<string, EnglishWeekRecord>;
}

export interface HyroxField {
  key: string;
  label: string;
  ph: string;
}

export interface HyroxRecord {
  id: string;
  date: string;
  [fieldKey: string]: string;
}

export interface HyroxGoal {
  no: number;
  shortName: string;
  title: string;
  sub: string;
  targetSec: number;
  targetLabel: string;
  fields: HyroxField[];
  bench: TaskItem[];
  records: HyroxRecord[];
}

export interface BadmintonFocusItem {
  id: string;
  week: number;
  text: string;
  ok: boolean;
}

export interface BadmintonNote {
  id: string;
  date: string;
  cause: string;
  memo: string;
}

export interface BadmintonGoal {
  no: number;
  shortName: string;
  title: string;
  sub: string;
  scheduleNote: string;
  targetRate: number;
  causes: string[];
  milestones: TaskItem[];
  focus: BadmintonFocusItem[];
  notes: BadmintonNote[];
}

export interface TherapyGoal {
  no: number;
  shortName: string;
  title: string;
  sub: string;
  sessions: TaskItem[];
}

export interface HairConsumable {
  id: string;
  label: string;
  done: boolean;
}

export interface HairGoal {
  no: number;
  shortName: string;
  title: string;
  sub: string;
  routineItemId: string;
  consumables: HairConsumable[];
  photos: TaskItem[];
}

export interface DashboardState {
  v: number;
  updatedAt: string;
  meta: MetaConfig;
  dailyItems: DailyItem[];
  weekly: WeeklyScheduleDay[];
  revenue: number;
  goalsA: GoalA[];
  assets: AssetsConfig;
  daily: Record<string, Record<string, boolean>>;
  quick: QuickTodo[];
  english: EnglishGoal;
  hyrox: HyroxGoal;
  badminton: BadmintonGoal;
  therapy: TherapyGoal;
  hair: HairGoal;
}

export interface UiPrefs {
  theme: ThemeMode;
  filter: FilterId;
  tab: TabId;
  open: Record<string, boolean>;
}

export interface GoalStat {
  no: number;
  shortName: string;
  done: number;
  total: number;
  pct: number;
  ratio: number;
}

export interface DeadlineItem {
  id: string;
  title: string;
  due: string;
  no: number;
  shortName: string;
  done: boolean;
}

export interface AssetsSummary {
  existingTotal: number;
  retirementTotal: number;
  currentTotal: number;
  goal: number;
  gap: number;
  pct: number;
}

export interface HyroxSummary {
  bestSec: number | null;
  targetSec: number;
  gapSec: number | null;
  achieved: boolean;
}

export interface BadmintonSummary {
  focusOkCount: number;
  focusTotal: number;
  focusRate: number;
  causeCounts: Record<string, number>;
  maxCauseCount: number;
}

export type DueTone = 'late' | 'soon' | 'neutral';

export type MutationAction =
  | { type: 'meta.update'; payload: Partial<MetaConfig> }
  | { type: 'daily.toggle'; payload: { date: string; itemId: string } }
  | { type: 'daily.reset'; payload: { date: string } }
  | { type: 'dailyItem.add'; payload: { icon: string; title: string; desc: string } }
  | { type: 'dailyItem.update'; payload: { id: string; icon?: string; title?: string; desc?: string } }
  | { type: 'dailyItem.delete'; payload: { id: string } }
  | { type: 'quick.add'; payload: { title: string } }
  | { type: 'quick.toggle'; payload: { id: string } }
  | { type: 'quick.update'; payload: { id: string; title: string } }
  | { type: 'quick.delete'; payload: { id: string } }
  | { type: 'weekly.updateDay'; payload: { dow: number; company: string; deep: string; workout: string; english: string } }
  | { type: 'revenue.set'; payload: { value: number } }
  | { type: 'goalA.update'; payload: { id: string; title?: string; sub?: string; shortName?: string; revenueTarget?: number } }
  | { type: 'trunk.add'; payload: { goalId: string; title: string; range: string } }
  | { type: 'trunk.update'; payload: { goalId: string; trunkId: string; title: string; range: string } }
  | { type: 'trunk.delete'; payload: { goalId: string; trunkId: string } }
  | { type: 'task.add'; payload: { trunkId: string; title: string; due: string } }
  | { type: 'task.toggle'; payload: { id: string } }
  | { type: 'task.update'; payload: { id: string; title: string; due: string } }
  | { type: 'task.delete'; payload: { id: string } }
  | { type: 'assets.updateMeta'; payload: { goal?: number; gapNote?: string } }
  | { type: 'assets.addLine'; payload: { group: 'existing' | 'retirement'; label: string; value: number } }
  | { type: 'assets.updateLine'; payload: { group: 'existing' | 'retirement'; id: string; label: string; value: number } }
  | { type: 'assets.deleteLine'; payload: { group: 'existing' | 'retirement'; id: string } }
  | { type: 'english.updateMeta'; payload: { title?: string; sub?: string; shortName?: string; targetNote?: string } }
  | { type: 'english.setFramework'; payload: { framework: string } }
  | { type: 'english.addPhase'; payload: { label: string; rule: string; until: string } }
  | { type: 'english.updatePhase'; payload: { id: string; label: string; rule: string; until: string } }
  | { type: 'english.deletePhase'; payload: { id: string } }
  | { type: 'english.addQa'; payload: { q: string; a: string } }
  | { type: 'english.updateQa'; payload: { id: string; q: string; a: string } }
  | { type: 'english.deleteQa'; payload: { id: string } }
  | { type: 'english.toggleWeekRec'; payload: { week: number } }
  | { type: 'english.setWeekRes'; payload: { week: number; res: 'O' | 'X' } }
  | { type: 'hyrox.updateMeta'; payload: { title?: string; sub?: string; shortName?: string; targetLabel?: string; targetSec?: number } }
  | { type: 'hyrox.addField'; payload: { label: string; ph: string } }
  | { type: 'hyrox.updateField'; payload: { key: string; label: string; ph: string } }
  | { type: 'hyrox.deleteField'; payload: { key: string } }
  | { type: 'hyrox.addBench'; payload: { title: string; due: string } }
  | { type: 'hyrox.updateBench'; payload: { id: string; title: string; due: string } }
  | { type: 'hyrox.deleteBench'; payload: { id: string } }
  | { type: 'hyrox.addRecord'; payload: { date: string; values: Record<string, string> } }
  | { type: 'hyrox.updateRecord'; payload: { id: string; date: string; values: Record<string, string> } }
  | { type: 'hyrox.deleteRecord'; payload: { id: string } }
  | { type: 'badminton.updateMeta'; payload: { title?: string; sub?: string; shortName?: string; scheduleNote?: string; targetRate?: number } }
  | { type: 'badminton.addCause'; payload: { cause: string } }
  | { type: 'badminton.deleteCause'; payload: { cause: string } }
  | { type: 'badminton.addMilestone'; payload: { title: string; due: string } }
  | { type: 'badminton.updateMilestone'; payload: { id: string; title: string; due: string } }
  | { type: 'badminton.deleteMilestone'; payload: { id: string } }
  | { type: 'badminton.addFocus'; payload: { week: number; text: string } }
  | { type: 'badminton.toggleFocus'; payload: { id: string } }
  | { type: 'badminton.updateFocus'; payload: { id: string; week: number; text: string } }
  | { type: 'badminton.deleteFocus'; payload: { id: string } }
  | { type: 'badminton.addNote'; payload: { date: string; cause: string; memo: string } }
  | { type: 'badminton.updateNote'; payload: { id: string; date: string; cause: string; memo: string } }
  | { type: 'badminton.deleteNote'; payload: { id: string } }
  | { type: 'therapy.updateMeta'; payload: { title?: string; sub?: string; shortName?: string } }
  | { type: 'therapy.addSession'; payload: { title: string; due: string } }
  | { type: 'therapy.updateSession'; payload: { id: string; title: string; due: string } }
  | { type: 'therapy.deleteSession'; payload: { id: string } }
  | { type: 'hair.updateMeta'; payload: { title?: string; sub?: string; shortName?: string; routineItemId?: string } }
  | { type: 'hair.addConsumable'; payload: { label: string } }
  | { type: 'hair.toggleConsumable'; payload: { id: string } }
  | { type: 'hair.updateConsumable'; payload: { id: string; label: string } }
  | { type: 'hair.deleteConsumable'; payload: { id: string } }
  | { type: 'hair.addPhoto'; payload: { title: string; due: string } }
  | { type: 'hair.updatePhoto'; payload: { id: string; title: string; due: string } }
  | { type: 'hair.deletePhoto'; payload: { id: string } };
