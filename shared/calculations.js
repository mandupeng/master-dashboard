/**
 * Pure SSOT calculation, formatting, and state-normalization utilities.
 * Shared identically by frontend UI and backend Express/Firestore layer.
 */
import { DEFAULTS } from './constants.js';
import { createSampleSeed } from './sampleSeed.js';

export function pad(n) {
  return String(n).padStart(2, '0');
}

export function toYmd(date) {
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
}

export function todayYmd() {
  return toYmd(new Date());
}

export function isValidYmd(str) {
  return typeof str === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(str);
}

/**
 * Timezone-safe UTC day index from YYYY-MM-DD so server (UTC) and client (KST/etc.) never drift.
 */
function ymdToUtcMs(ymdStr) {
  if (!isValidYmd(ymdStr)) return NaN;
  const [y, m, d] = ymdStr.split('-').map(Number);
  return Date.UTC(y, m - 1, d);
}

export function diffDaysYmd(aYmd, bYmd) {
  const a = ymdToUtcMs(aYmd);
  const b = ymdToUtcMs(bYmd);
  if (Number.isNaN(a) || Number.isNaN(b)) return 0;
  return Math.round((a - b) / 86400000);
}

export function addDaysYmd(ymdStr, deltaDays) {
  const ms = ymdToUtcMs(ymdStr);
  if (Number.isNaN(ms)) return ymdStr;
  const d = new Date(ms + deltaDays * 86400000);
  return `${d.getUTCFullYear()}-${pad(d.getUTCMonth() + 1)}-${pad(d.getUTCDate())}`;
}

export function getDayOfWeekYmd(ymdStr) {
  const ms = ymdToUtcMs(ymdStr);
  if (Number.isNaN(ms)) return new Date().getDay();
  return new Date(ms).getUTCDay();
}

export function formatMmDd(ymdStr) {
  if (!isValidYmd(ymdStr)) return '';
  return ymdStr.slice(5).replace('-', '/');
}

export function formatDotDate(ymdStr) {
  if (!isValidYmd(ymdStr)) return ymdStr || '';
  return ymdStr.replaceAll('-', '.');
}

export function pctOf(done, total) {
  return total > 0 ? Math.round((done / total) * 100) : 0;
}

export function formatMan(n) {
  const rounded = Math.round(Number(n) || 0);
  const sign = rounded < 0 ? '-' : '';
  const abs = Math.abs(rounded);
  const eok = Math.floor(abs / 10000);
  const man = abs % 10000;
  if (eok && man) return `${sign}${eok}억 ${man.toLocaleString('ko-KR')}만`;
  if (eok) return `${sign}${eok}억`;
  return `${sign}${man.toLocaleString('ko-KR')}만`;
}

export function getWeekNo(currentYmd, startYmd, totalWeeks) {
  const safeWeeks = Math.max(1, Number(totalWeeks) || 32);
  const n = Math.floor(diffDaysYmd(currentYmd, startYmd) / 7) + 1;
  return Math.min(Math.max(n, 1), safeWeeks);
}

export function getWeekRange(weekNo, startYmd) {
  const start = addDaysYmd(startYmd, 7 * (Math.max(1, weekNo) - 1));
  const end = addDaysYmd(start, 6);
  return [start, end];
}

export function getPhaseOfWeek(weekNo, startYmd, phases) {
  const list = Array.isArray(phases) && phases.length > 0 ? phases : [];
  if (list.length === 0) return { id: 'default', label: '-', rule: '', until: '' };
  const [, endYmd] = getWeekRange(weekNo, startYmd);
  for (const ph of list) {
    if (ph.until && endYmd <= ph.until) return ph;
  }
  return list[list.length - 1];
}

export function getDBadge(dueYmd, currentYmd) {
  const dd = diffDaysYmd(dueYmd, currentYmd);
  if (dd === 0) return 'D-DAY';
  return dd > 0 ? `D-${dd}` : `D+${-dd}`;
}

export function getDueTone(dueYmd, done, currentYmd) {
  if (done || !isValidYmd(dueYmd)) return 'neutral';
  const dd = diffDaysYmd(dueYmd, currentYmd);
  if (dd < 0) return 'late';
  if (dd <= 14) return 'soon';
  return 'neutral';
}

export function parseDurationToSec(str) {
  if (!str) return null;
  const parts = String(str).trim().split(':').map(Number);
  if (!parts.length || parts.some((x) => Number.isNaN(x) || x < 0)) return null;
  if (parts.length === 3) return parts[0] * 3600 + parts[1] * 60 + parts[2];
  if (parts.length === 2) return parts[0] * 60 + parts[1];
  return null;
}

export function formatSecToHms(sec) {
  const s = Math.max(0, Math.round(Number(sec) || 0));
  const h = Math.floor(s / 3600);
  const m = Math.floor((s % 3600) / 60);
  const rem = s % 60;
  return `${h}:${pad(m)}:${pad(rem)}`;
}

export function countDone(list) {
  return Array.isArray(list) ? list.filter((t) => Boolean(t?.done)).length : 0;
}

export function getGoalATasks(goal) {
  if (!goal || !Array.isArray(goal.trunks)) return [];
  return goal.trunks.reduce((acc, t) => acc.concat(Array.isArray(t.tasks) ? t.tasks : []), []);
}

export function computeGoalStats(state) {
  const out = [];
  for (const g of state.goalsA || []) {
    const tasks = getGoalATasks(g);
    out.push({
      no: g.no,
      shortName: g.shortName || g.title,
      done: countDone(tasks),
      total: tasks.length,
    });
  }

  const weeksMap = state.english?.weeks || {};
  const englishDone = Object.keys(weeksMap).filter((k) => weeksMap[k]?.res === 'O').length;
  const totalWeeks = Math.max(1, Number(state.meta?.weeks) || 32);
  out.push({
    no: state.english?.no || 5,
    shortName: state.english?.shortName || '영어',
    done: englishDone,
    total: totalWeeks,
  });

  const hyroxBench = state.hyrox?.bench || [];
  out.push({
    no: state.hyrox?.no || 6,
    shortName: state.hyrox?.shortName || 'Hyrox',
    done: countDone(hyroxBench),
    total: hyroxBench.length,
  });

  const badMilestones = state.badminton?.milestones || [];
  out.push({
    no: state.badminton?.no || 7,
    shortName: state.badminton?.shortName || '배드민턴',
    done: countDone(badMilestones),
    total: badMilestones.length,
  });

  const therapySessions = state.therapy?.sessions || [];
  out.push({
    no: state.therapy?.no || 8,
    shortName: state.therapy?.shortName || '테라피',
    done: countDone(therapySessions),
    total: therapySessions.length,
  });

  const consumables = state.hair?.consumables || [];
  const photos = state.hair?.photos || [];
  out.push({
    no: state.hair?.no || 9,
    shortName: state.hair?.shortName || '헤어살리',
    done: countDone(consumables) + countDone(photos),
    total: consumables.length + photos.length,
  });

  return out.map((s) => ({
    ...s,
    pct: pctOf(s.done, s.total),
    ratio: s.total > 0 ? s.done / s.total : 0,
  }));
}

export function computeOverallPct(stats) {
  if (!Array.isArray(stats) || stats.length === 0) return 0;
  const sum = stats.reduce((acc, s) => acc + (s.ratio || 0), 0);
  return Math.round((sum / stats.length) * 100);
}

export function computeDeadlines(state) {
  const items = [];
  for (const g of state.goalsA || []) {
    for (const t of getGoalATasks(g)) {
      items.push({
        id: t.id,
        title: t.title,
        due: t.due,
        no: g.no,
        shortName: g.shortName || g.title,
        done: Boolean(t.done),
      });
    }
  }
  for (const t of state.hyrox?.bench || []) {
    items.push({
      id: t.id,
      title: `${state.hyrox?.shortName || 'Hyrox'} · ${t.title}`,
      due: t.due,
      no: state.hyrox?.no || 6,
      shortName: state.hyrox?.shortName || 'Hyrox',
      done: Boolean(t.done),
    });
  }
  for (const t of state.badminton?.milestones || []) {
    items.push({
      id: t.id,
      title: `${state.badminton?.shortName || '배드민턴'} · ${t.title}`,
      due: t.due,
      no: state.badminton?.no || 7,
      shortName: state.badminton?.shortName || '배드민턴',
      done: Boolean(t.done),
    });
  }
  for (const t of state.therapy?.sessions || []) {
    items.push({
      id: t.id,
      title: `${state.therapy?.shortName || '테라피'} ${t.title}`,
      due: t.due,
      no: state.therapy?.no || 8,
      shortName: state.therapy?.shortName || '테라피',
      done: Boolean(t.done),
    });
  }
  for (const t of state.hair?.photos || []) {
    items.push({
      id: t.id,
      title: `${state.hair?.shortName || '헤어살리'} · ${t.title}`,
      due: t.due,
      no: state.hair?.no || 9,
      shortName: state.hair?.shortName || '헤어살리',
      done: Boolean(t.done),
    });
  }

  return items
    .filter((i) => isValidYmd(i.due) && !i.done)
    .sort((a, b) => (a.due < b.due ? -1 : a.due > b.due ? 1 : a.no - b.no));
}

export function isDayItemDone(daily, dateYmd, itemId) {
  return Boolean(daily && daily[dateYmd] && daily[dateYmd][itemId]);
}

function streakFromPredicate(predicate, currentYmd) {
  let cursor = currentYmd;
  if (!predicate(cursor)) {
    cursor = addDaysYmd(cursor, -1);
  }
  let streak = 0;
  while (predicate(cursor) && streak < 400) {
    streak += 1;
    cursor = addDaysYmd(cursor, -1);
  }
  return streak;
}

export function computeDailyStreak(daily, itemId, currentYmd) {
  return streakFromPredicate((d) => isDayItemDone(daily, d, itemId), currentYmd);
}

export function computeAllDoneStreak(daily, dailyItems, currentYmd) {
  if (!Array.isArray(dailyItems) || dailyItems.length === 0) return 0;
  return streakFromPredicate(
    (d) => dailyItems.every((item) => isDayItemDone(daily, d, item.id)),
    currentYmd
  );
}

export function computeAssetsSummary(assets) {
  const existingTotal = (assets?.existing || []).reduce((acc, x) => acc + (Number(x.value) || 0), 0);
  const retirementTotal = (assets?.retirement || []).reduce((acc, x) => acc + (Number(x.value) || 0), 0);
  const currentTotal = existingTotal + retirementTotal;
  const goal = Math.max(0, Number(assets?.goal) || 0);
  const gap = Math.max(0, goal - currentTotal);
  const pct = goal > 0 ? Math.min(100, Math.round((currentTotal / goal) * 100)) : 0;
  return { existingTotal, retirementTotal, currentTotal, goal, gap, pct };
}

export function computeHyroxSummary(hyrox) {
  const targetSec = Number(hyrox?.targetSec) || parseDurationToSec(hyrox?.targetLabel) || 5399;
  const totals = (hyrox?.records || [])
    .map((r) => parseDurationToSec(r.total))
    .filter((v) => v !== null);
  const bestSec = totals.length > 0 ? Math.min(...totals) : null;
  const achieved = bestSec !== null && bestSec <= targetSec;
  const gapSec = bestSec !== null ? Math.max(0, bestSec - targetSec) : null;
  return { bestSec, targetSec, gapSec, achieved };
}

export function computeBadmintonSummary(badminton) {
  const causes = Array.isArray(badminton?.causes) ? badminton.causes : [];
  const causeCounts = {};
  for (const c of causes) causeCounts[c] = 0;
  for (const n of badminton?.notes || []) {
    if (!n?.cause) continue;
    causeCounts[n.cause] = (causeCounts[n.cause] || 0) + 1;
  }
  const vals = Object.values(causeCounts);
  const maxCauseCount = Math.max(1, ...vals);
  const focus = Array.isArray(badminton?.focus) ? badminton.focus : [];
  const focusOkCount = focus.filter((f) => Boolean(f.ok)).length;
  const focusTotal = focus.length;
  const focusRate = pctOf(focusOkCount, focusTotal);
  return { focusOkCount, focusTotal, focusRate, causeCounts, maxCauseCount };
}

export function passesFilter(done, filter) {
  if (filter === 'all') return true;
  return filter === 'done' ? Boolean(done) : !done;
}

/**
 * Normalizes any partial, v1 legacy, or v2 state object into a guaranteed valid DashboardState.
 */
export function normalizeDashboardState(raw, fallback) {
  const base = fallback ? structuredClone(fallback) : createSampleSeed();
  if (!raw || typeof raw !== 'object') return base;

  const meta = {
    title: typeof raw.meta?.title === 'string' && raw.meta.title.trim() ? raw.meta.title.trim() : base.meta.title,
    start: isValidYmd(raw.meta?.start) ? raw.meta.start : base.meta.start,
    end: isValidYmd(raw.meta?.end) ? raw.meta.end : base.meta.end,
    weeks: Number.isFinite(Number(raw.meta?.weeks)) && Number(raw.meta.weeks) > 0 ? Math.round(Number(raw.meta.weeks)) : base.meta.weeks,
    weeklyLimitKRW:
      Number.isFinite(Number(raw.meta?.weeklyLimitKRW)) && Number(raw.meta.weeklyLimitKRW) >= 0
        ? Math.round(Number(raw.meta.weeklyLimitKRW))
        : base.meta.weeklyLimitKRW,
  };

  const dailyItems = Array.isArray(raw.dailyItems)
    ? raw.dailyItems.map((item, idx) => ({
        id: String(item.id || `di_${idx}`),
        icon: String(item.icon || 'coffee'),
        title: String(item.title || '').trim(),
        desc: String(item.desc || '').trim(),
      }))
    : base.dailyItems;

  const weekly = Array.isArray(raw.weekly) && raw.weekly.length > 0
    ? raw.weekly.map((w) => ({
        dow: Number(w.dow),
        name: String(w.name || ''),
        company: String(w.company || ''),
        deep: String(w.deep || ''),
        workout: String(w.workout || ''),
        english: String(w.english || ''),
      }))
    : base.weekly;

  const goalsA = Array.isArray(raw.goalsA)
    ? raw.goalsA.map((g, gi) => {
        const fb = base.goalsA[gi] || {};
        return {
          id: String(g.id || `g${gi + 1}`),
          no: Number(g.no || gi + 1),
          shortName: String(g.shortName || fb.shortName || g.title || `목표 ${gi + 1}`),
          title: String(g.title || fb.title || ''),
          sub: String(g.sub || ''),
          ...(g.revenueTarget !== undefined ? { revenueTarget: Math.max(0, Number(g.revenueTarget) || 0) } : fb.revenueTarget !== undefined ? { revenueTarget: fb.revenueTarget } : {}),
          trunks: Array.isArray(g.trunks)
            ? g.trunks.map((t, ti) => ({
                id: String(t.id || `${g.id || 'g'}t${ti + 1}`),
                title: String(t.title || ''),
                range: String(t.range || ''),
                tasks: Array.isArray(t.tasks)
                  ? t.tasks.map((k, ki) => ({
                      id: String(k.id || `${t.id || 't'}_${ki}`),
                      title: String(k.title || ''),
                      due: typeof k.due === 'string' ? k.due : '',
                      done: Boolean(k.done),
                    }))
                  : [],
              }))
            : [],
        };
      })
    : base.goalsA;

  const assets = raw.assets && typeof raw.assets === 'object'
    ? {
        existing: Array.isArray(raw.assets.existing)
          ? raw.assets.existing.map((a, i) => ({
              id: String(a.id || `ex_${i}`),
              label: String(a.label || ''),
              value: Number(a.value) || 0,
            }))
          : base.assets.existing,
        retirement: Array.isArray(raw.assets.retirement)
          ? raw.assets.retirement.map((a, i) => ({
              id: String(a.id || `rt_${i}`),
              label: String(a.label || ''),
              value: Number(a.value) || 0,
            }))
          : base.assets.retirement,
        goal: Number.isFinite(Number(raw.assets.goal)) ? Number(raw.assets.goal) : base.assets.goal,
        gapNote: typeof raw.assets.gapNote === 'string' ? raw.assets.gapNote : base.assets.gapNote,
      }
    : base.assets;

  const daily = raw.daily && typeof raw.daily === 'object' ? raw.daily : {};

  const quick = Array.isArray(raw.quick)
    ? raw.quick.map((q, i) => ({
        id: String(q.id || `q_${i}`),
        title: String(q.title || ''),
        done: Boolean(q.done),
      }))
    : base.quick;

  const rawEng = raw.english && typeof raw.english === 'object' ? raw.english : {};
  const english = {
    no: Number(rawEng.no || base.english.no || 5),
    shortName: String(rawEng.shortName || base.english.shortName),
    title: String(rawEng.title || base.english.title),
    sub: String(rawEng.sub || base.english.sub),
    targetNote: typeof rawEng.targetNote === 'string' ? rawEng.targetNote : base.english.targetNote,
    phases: Array.isArray(rawEng.phases)
      ? rawEng.phases.map((p, i) => ({
          id: String(p.id || `p${i + 1}`),
          label: String(p.label || ''),
          rule: String(p.rule || ''),
          until: String(p.until || ''),
        }))
      : base.english.phases,
    framework: typeof rawEng.framework === 'string' ? rawEng.framework : base.english.framework,
    qa: Array.isArray(rawEng.qa)
      ? rawEng.qa.map((x, i) => ({
          id: String(x.id || `qa_${i}`),
          q: String(x.q || ''),
          a: String(x.a || ''),
        }))
      : base.english.qa,
    weeks: rawEng.weeks && typeof rawEng.weeks === 'object' ? rawEng.weeks : base.english.weeks,
  };

  const rawHyx = raw.hyrox && typeof raw.hyrox === 'object' ? raw.hyrox : {};
  const targetLabel = typeof rawHyx.targetLabel === 'string' && rawHyx.targetLabel.trim()
    ? rawHyx.targetLabel.trim()
    : base.hyrox.targetLabel;
  const targetSec = Number.isFinite(Number(rawHyx.targetSec)) && Number(rawHyx.targetSec) > 0
    ? Number(rawHyx.targetSec)
    : parseDurationToSec(targetLabel) || base.hyrox.targetSec;
  const hyrox = {
    no: Number(rawHyx.no || base.hyrox.no || 6),
    shortName: String(rawHyx.shortName || base.hyrox.shortName),
    title: String(rawHyx.title || base.hyrox.title),
    sub: String(rawHyx.sub || base.hyrox.sub),
    targetSec,
    targetLabel,
    fields: Array.isArray(rawHyx.fields)
      ? rawHyx.fields.map((f, i) => ({
          key: String(f.key || `f_${i}`),
          label: String(f.label || ''),
          ph: String(f.ph || ''),
        }))
      : base.hyrox.fields,
    bench: Array.isArray(rawHyx.bench)
      ? rawHyx.bench.map((b, i) => ({
          id: String(b.id || `hb_${i}`),
          title: String(b.title || ''),
          due: String(b.due || ''),
          done: Boolean(b.done),
        }))
      : base.hyrox.bench,
    records: Array.isArray(rawHyx.records)
      ? rawHyx.records.map((r, i) => ({ ...r, id: String(r.id || `hr_${i}`), date: String(r.date || '') }))
      : base.hyrox.records,
  };

  const rawBad = raw.badminton && typeof raw.badminton === 'object' ? raw.badminton : {};
  const badminton = {
    no: Number(rawBad.no || base.badminton.no || 7),
    shortName: String(rawBad.shortName || base.badminton.shortName),
    title: String(rawBad.title || base.badminton.title),
    sub: String(rawBad.sub || base.badminton.sub),
    scheduleNote: typeof rawBad.scheduleNote === 'string' ? rawBad.scheduleNote : base.badminton.scheduleNote,
    targetRate: Number.isFinite(Number(rawBad.targetRate)) ? Math.min(100, Math.max(1, Number(rawBad.targetRate))) : base.badminton.targetRate,
    causes: Array.isArray(rawBad.causes) && rawBad.causes.length > 0
      ? rawBad.causes.map((c) => String(c))
      : base.badminton.causes,
    milestones: Array.isArray(rawBad.milestones)
      ? rawBad.milestones.map((m, i) => ({
          id: String(m.id || `bm_${i}`),
          title: String(m.title || ''),
          due: String(m.due || ''),
          done: Boolean(m.done),
        }))
      : base.badminton.milestones,
    focus: Array.isArray(rawBad.focus)
      ? rawBad.focus.map((f, i) => ({
          id: String(f.id || `bf_${i}`),
          week: Number(f.week || 1),
          text: String(f.text || ''),
          ok: Boolean(f.ok),
        }))
      : base.badminton.focus,
    notes: Array.isArray(rawBad.notes)
      ? rawBad.notes.map((n, i) => ({
          id: String(n.id || `bn_${i}`),
          date: String(n.date || ''),
          cause: String(n.cause || ''),
          memo: String(n.memo || ''),
        }))
      : base.badminton.notes,
  };

  // Support both legacy v1 array `therapy: TaskItem[]` and v2 object `therapy: { sessions: TaskItem[] }`
  let therapy;
  if (Array.isArray(raw.therapy)) {
    therapy = {
      ...base.therapy,
      sessions: raw.therapy.map((s, i) => ({
        id: String(s.id || `th${i}`),
        title: String(s.title || ''),
        due: String(s.due || ''),
        done: Boolean(s.done),
      })),
    };
  } else if (raw.therapy && typeof raw.therapy === 'object') {
    therapy = {
      no: Number(raw.therapy.no || base.therapy.no || 8),
      shortName: String(raw.therapy.shortName || base.therapy.shortName),
      title: String(raw.therapy.title || base.therapy.title),
      sub: String(raw.therapy.sub || base.therapy.sub),
      sessions: Array.isArray(raw.therapy.sessions)
        ? raw.therapy.sessions.map((s, i) => ({
            id: String(s.id || `th${i}`),
            title: String(s.title || ''),
            due: String(s.due || ''),
            done: Boolean(s.done),
          }))
        : base.therapy.sessions,
    };
  } else {
    therapy = base.therapy;
  }

  // Support both legacy v1 `{ shampoo, pack, photos }` and v2 `{ consumables, photos }`
  const rawHair = raw.hair && typeof raw.hair === 'object' ? raw.hair : {};
  let consumables;
  if (Array.isArray(rawHair.consumables)) {
    consumables = rawHair.consumables.map((c, i) => ({
      id: String(c.id || `hc_${i}`),
      label: String(c.label || ''),
      done: Boolean(c.done),
    }));
  } else if (typeof rawHair.shampoo === 'boolean' || typeof rawHair.pack === 'boolean') {
    consumables = [
      { id: 'shampoo', label: '기존 샴푸 소진', done: Boolean(rawHair.shampoo) },
      { id: 'pack', label: '기존 팩 소진', done: Boolean(rawHair.pack) },
    ];
  } else {
    consumables = base.hair.consumables;
  }

  const hair = {
    no: Number(rawHair.no || base.hair.no || 9),
    shortName: String(rawHair.shortName || base.hair.shortName),
    title: String(rawHair.title || base.hair.title),
    sub: String(rawHair.sub || base.hair.sub),
    routineItemId: String(rawHair.routineItemId || base.hair.routineItemId || 'hair'),
    consumables,
    photos: Array.isArray(rawHair.photos)
      ? rawHair.photos.map((p, i) => ({
          id: String(p.id || `hp${i}`),
          title: String(p.title || ''),
          due: String(p.due || ''),
          done: Boolean(p.done),
        }))
      : base.hair.photos,
  };

  return {
    v: DEFAULTS.SCHEMA_VERSION,
    updatedAt: typeof raw.updatedAt === 'string' ? raw.updatedAt : new Date().toISOString(),
    meta,
    dailyItems,
    weekly,
    revenue: Math.max(0, Number(raw.revenue) || 0),
    goalsA,
    assets,
    daily,
    quick,
    english,
    hyrox,
    badminton,
    therapy,
    hair,
  };
}

export function exportDashboardJson(state) {
  return JSON.stringify(
    {
      app: DEFAULTS.APP_EXPORT_NAME,
      version: DEFAULTS.SCHEMA_VERSION,
      exportedAt: new Date().toISOString(),
      state,
    },
    null,
    2
  );
}

export function parseImportedJson(text, fallback) {
  let obj;
  try {
    obj = JSON.parse(text);
  } catch {
    throw new Error('JSON 형식이 올바르지 않습니다.');
  }
  const st = obj && obj.app === DEFAULTS.APP_EXPORT_NAME ? obj.state : obj;
  if (!st || typeof st !== 'object' || !Array.isArray(st.goalsA) || typeof st.daily !== 'object') {
    throw new Error('이 앱에서 내보낸 JSON 파일이 아닙니다.');
  }
  return normalizeDashboardState(st, fallback);
}
