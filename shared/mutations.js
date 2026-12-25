/**
 * Pure SSOT mutation reducer shared by BOTH:
 * - Backend Express Firestore transaction (`server.js`)
 * - Frontend optimistic state updates (`useDashboard.ts`)
 */
import { LIMITS } from './constants.js';
import { isValidYmd, parseDurationToSec } from './calculations.js';

function genId(prefix = 'u') {
  return `${prefix}_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 7)}`;
}

function cleanStr(v, max = LIMITS.MAX_TITLE_LEN) {
  return String(v ?? '').trim().slice(0, max);
}

function cleanLongStr(v, max = LIMITS.MAX_FRAMEWORK_LEN) {
  return String(v ?? '').slice(0, max);
}

function cleanDue(v) {
  const s = String(v ?? '').trim();
  return isValidYmd(s) ? s : '';
}

function cleanNonNegNum(v, fallback = 0) {
  const n = Number(v);
  return Number.isFinite(n) && n >= 0 ? n : fallback;
}

function allTaskLists(state) {
  const lists = [];
  for (const g of state.goalsA) {
    for (const t of g.trunks) {
      lists.push(t.tasks);
    }
  }
  lists.push(state.hyrox.bench, state.badminton.milestones, state.therapy.sessions, state.hair.photos);
  return lists;
}

function findTaskById(state, id) {
  for (const list of allTaskLists(state)) {
    const found = list.find((t) => t.id === id);
    if (found) return found;
  }
  return null;
}

/**
 * Returns a new DashboardState with the mutation applied, or throws an Error on invalid input.
 */
export function applyDashboardMutation(currentState, action) {
  if (!action || typeof action.type !== 'string') {
    throw new Error('유효하지 않은 요청입니다.');
  }
  const next = structuredClone(currentState);
  const p = action.payload || {};

  switch (action.type) {
    case 'meta.update': {
      if (p.title !== undefined) {
        const title = cleanStr(p.title, LIMITS.MAX_SHORT_LEN);
        if (!title) throw new Error('대시보드 제목을 입력해 주세요.');
        next.meta.title = title;
      }
      if (p.start !== undefined && isValidYmd(p.start)) next.meta.start = p.start;
      if (p.end !== undefined && isValidYmd(p.end)) next.meta.end = p.end;
      if (p.weeks !== undefined) {
        const w = Math.round(Number(p.weeks));
        if (Number.isFinite(w) && w >= 1 && w <= 260) next.meta.weeks = w;
      }
      if (p.weeklyLimitKRW !== undefined) {
        next.meta.weeklyLimitKRW = Math.round(cleanNonNegNum(p.weeklyLimitKRW, next.meta.weeklyLimitKRW));
      }
      break;
    }

    case 'daily.toggle': {
      const date = cleanDue(p.date);
      const itemId = cleanStr(p.itemId, 80);
      if (!date || !itemId) throw new Error('날짜와 항목 ID가 필요합니다.');
      if (!next.daily[date]) next.daily[date] = {};
      next.daily[date][itemId] = !next.daily[date][itemId];
      break;
    }

    case 'daily.reset': {
      const date = cleanDue(p.date);
      if (!date) throw new Error('날짜가 필요합니다.');
      delete next.daily[date];
      break;
    }

    case 'dailyItem.add': {
      if (next.dailyItems.length >= LIMITS.MAX_LIST_ITEMS) throw new Error('항목 한도를 초과했습니다.');
      const title = cleanStr(p.title, LIMITS.MAX_SHORT_LEN);
      if (!title) throw new Error('항목 제목을 입력해 주세요.');
      next.dailyItems.push({
        id: cleanStr(p.id, 40) || genId('di'),
        icon: cleanStr(p.icon, 30) || 'coffee',
        title,
        desc: cleanStr(p.desc, LIMITS.MAX_TITLE_LEN),
      });
      break;
    }

    case 'dailyItem.update': {
      const item = next.dailyItems.find((x) => x.id === p.id);
      if (!item) throw new Error('항목을 찾을 수 없습니다.');
      if (p.icon !== undefined) item.icon = cleanStr(p.icon, 30) || item.icon;
      if (p.title !== undefined) {
        const title = cleanStr(p.title, LIMITS.MAX_SHORT_LEN);
        if (!title) throw new Error('항목 제목을 입력해 주세요.');
        item.title = title;
      }
      if (p.desc !== undefined) item.desc = cleanStr(p.desc, LIMITS.MAX_TITLE_LEN);
      break;
    }

    case 'dailyItem.delete': {
      next.dailyItems = next.dailyItems.filter((x) => x.id !== p.id);
      break;
    }

    case 'quick.add': {
      if (next.quick.length >= LIMITS.MAX_LIST_ITEMS) throw new Error('항목 한도를 초과했습니다.');
      const title = cleanStr(p.title);
      if (!title) throw new Error('할 일을 입력해 주세요.');
      next.quick.push({ id: genId('q'), title, done: false });
      break;
    }

    case 'quick.toggle': {
      const q = next.quick.find((x) => x.id === p.id);
      if (!q) throw new Error('항목을 찾을 수 없습니다.');
      q.done = !q.done;
      break;
    }

    case 'quick.update': {
      const q = next.quick.find((x) => x.id === p.id);
      if (!q) throw new Error('항목을 찾을 수 없습니다.');
      const title = cleanStr(p.title);
      if (!title) throw new Error('할 일을 입력해 주세요.');
      q.title = title;
      break;
    }

    case 'quick.delete': {
      next.quick = next.quick.filter((x) => x.id !== p.id);
      break;
    }

    case 'weekly.updateDay': {
      const dow = Number(p.dow);
      const day = next.weekly.find((d) => d.dow === dow);
      if (!day) throw new Error('요일 정보를 찾을 수 없습니다.');
      day.company = cleanStr(p.company, LIMITS.MAX_TITLE_LEN);
      day.deep = cleanStr(p.deep, LIMITS.MAX_TITLE_LEN);
      day.workout = cleanStr(p.workout, LIMITS.MAX_TITLE_LEN);
      day.english = cleanStr(p.english, LIMITS.MAX_TITLE_LEN);
      break;
    }

    case 'revenue.set': {
      next.revenue = Math.round(cleanNonNegNum(p.value, 0));
      break;
    }

    case 'goalA.update': {
      const goal = next.goalsA.find((g) => g.id === p.id);
      if (!goal) throw new Error('목표를 찾을 수 없습니다.');
      if (p.title !== undefined) {
        const t = cleanStr(p.title, LIMITS.MAX_SHORT_LEN);
        if (t) goal.title = t;
      }
      if (p.sub !== undefined) goal.sub = cleanStr(p.sub, LIMITS.MAX_TITLE_LEN);
      if (p.shortName !== undefined) {
        const sn = cleanStr(p.shortName, 40);
        if (sn) goal.shortName = sn;
      }
      if (p.revenueTarget !== undefined && goal.no === 1) {
        goal.revenueTarget = Math.max(1, Math.round(cleanNonNegNum(p.revenueTarget, goal.revenueTarget || 20000)));
      }
      break;
    }

    case 'trunk.add': {
      const goal = next.goalsA.find((g) => g.id === p.goalId);
      if (!goal) throw new Error('목표를 찾을 수 없습니다.');
      const title = cleanStr(p.title);
      if (!title) throw new Error('트렁크 제목을 입력해 주세요.');
      goal.trunks.push({
        id: genId('tr'),
        title,
        range: cleanStr(p.range, 80),
        tasks: [],
      });
      break;
    }

    case 'trunk.update': {
      const goal = next.goalsA.find((g) => g.id === p.goalId);
      const trunk = goal?.trunks.find((t) => t.id === p.trunkId);
      if (!trunk) throw new Error('트렁크를 찾을 수 없습니다.');
      const title = cleanStr(p.title);
      if (!title) throw new Error('트렁크 제목을 입력해 주세요.');
      trunk.title = title;
      trunk.range = cleanStr(p.range, 80);
      break;
    }

    case 'trunk.delete': {
      const goal = next.goalsA.find((g) => g.id === p.goalId);
      if (!goal) throw new Error('목표를 찾을 수 없습니다.');
      goal.trunks = goal.trunks.filter((t) => t.id !== p.trunkId);
      break;
    }

    case 'task.add': {
      let targetTrunk = null;
      for (const g of next.goalsA) {
        const found = g.trunks.find((t) => t.id === p.trunkId);
        if (found) {
          targetTrunk = found;
          break;
        }
      }
      if (!targetTrunk) throw new Error('트렁크를 찾을 수 없습니다.');
      const title = cleanStr(p.title);
      if (!title) throw new Error('태스크 제목을 입력해 주세요.');
      targetTrunk.tasks.push({
        id: genId('tk'),
        title,
        due: cleanDue(p.due),
        done: false,
      });
      break;
    }

    case 'task.toggle': {
      const task = findTaskById(next, p.id);
      if (!task) throw new Error('태스크를 찾을 수 없습니다.');
      task.done = !task.done;
      break;
    }

    case 'task.update': {
      const task = findTaskById(next, p.id);
      if (!task) throw new Error('태스크를 찾을 수 없습니다.');
      const title = cleanStr(p.title);
      if (!title) throw new Error('태스크 제목을 입력해 주세요.');
      task.title = title;
      task.due = cleanDue(p.due);
      break;
    }

    case 'task.delete': {
      for (const g of next.goalsA) {
        for (const t of g.trunks) {
          t.tasks = t.tasks.filter((x) => x.id !== p.id);
        }
      }
      break;
    }

    case 'assets.updateMeta': {
      if (p.goal !== undefined) next.assets.goal = Math.round(cleanNonNegNum(p.goal, next.assets.goal));
      if (p.gapNote !== undefined) next.assets.gapNote = cleanStr(p.gapNote, LIMITS.MAX_TITLE_LEN);
      break;
    }

    case 'assets.addLine': {
      const group = p.group === 'retirement' ? 'retirement' : 'existing';
      const label = cleanStr(p.label, LIMITS.MAX_SHORT_LEN);
      if (!label) throw new Error('항목 이름을 입력해 주세요.');
      next.assets[group].push({
        id: genId('as'),
        label,
        value: Math.round(cleanNonNegNum(p.value, 0)),
      });
      break;
    }

    case 'assets.updateLine': {
      const group = p.group === 'retirement' ? 'retirement' : 'existing';
      const line = next.assets[group].find((x) => x.id === p.id);
      if (!line) throw new Error('자산 항목을 찾을 수 없습니다.');
      const label = cleanStr(p.label, LIMITS.MAX_SHORT_LEN);
      if (!label) throw new Error('항목 이름을 입력해 주세요.');
      line.label = label;
      line.value = Math.round(cleanNonNegNum(p.value, 0));
      break;
    }

    case 'assets.deleteLine': {
      const group = p.group === 'retirement' ? 'retirement' : 'existing';
      next.assets[group] = next.assets[group].filter((x) => x.id !== p.id);
      break;
    }

    case 'english.updateMeta': {
      if (p.title !== undefined && cleanStr(p.title, LIMITS.MAX_SHORT_LEN)) {
        next.english.title = cleanStr(p.title, LIMITS.MAX_SHORT_LEN);
      }
      if (p.sub !== undefined) next.english.sub = cleanStr(p.sub, LIMITS.MAX_TITLE_LEN);
      if (p.shortName !== undefined && cleanStr(p.shortName, 40)) {
        next.english.shortName = cleanStr(p.shortName, 40);
      }
      if (p.targetNote !== undefined) next.english.targetNote = cleanStr(p.targetNote, LIMITS.MAX_TITLE_LEN);
      break;
    }

    case 'english.setFramework': {
      next.english.framework = cleanLongStr(p.framework);
      break;
    }

    case 'english.addPhase': {
      const label = cleanStr(p.label, 40);
      const rule = cleanStr(p.rule);
      if (!label || !rule) throw new Error('구간과 기준을 입력해 주세요.');
      next.english.phases.push({
        id: genId('ep'),
        label,
        rule,
        until: cleanDue(p.until),
      });
      break;
    }

    case 'english.updatePhase': {
      const ph = next.english.phases.find((x) => x.id === p.id);
      if (!ph) throw new Error('단계를 찾을 수 없습니다.');
      ph.label = cleanStr(p.label, 40) || ph.label;
      ph.rule = cleanStr(p.rule) || ph.rule;
      ph.until = cleanDue(p.until);
      break;
    }

    case 'english.deletePhase': {
      next.english.phases = next.english.phases.filter((x) => x.id !== p.id);
      break;
    }

    case 'english.addQa': {
      const q = cleanStr(p.q);
      const a = cleanStr(p.a, LIMITS.MAX_TEXT_LEN);
      if (!q || !a) throw new Error('질문과 답변을 모두 입력해 주세요.');
      next.english.qa.push({ id: genId('qa'), q, a });
      break;
    }

    case 'english.updateQa': {
      const item = next.english.qa.find((x) => x.id === p.id);
      if (!item) throw new Error('Q&A를 찾을 수 없습니다.');
      const q = cleanStr(p.q);
      const a = cleanStr(p.a, LIMITS.MAX_TEXT_LEN);
      if (!q || !a) throw new Error('질문과 답변을 모두 입력해 주세요.');
      item.q = q;
      item.a = a;
      break;
    }

    case 'english.deleteQa': {
      next.english.qa = next.english.qa.filter((x) => x.id !== p.id);
      break;
    }

    case 'english.toggleWeekRec': {
      const k = String(Math.max(1, Math.round(Number(p.week) || 1)));
      const cur = next.english.weeks[k] || { rec: false, res: null };
      next.english.weeks[k] = { ...cur, rec: !cur.rec };
      break;
    }

    case 'english.setWeekRes': {
      const k = String(Math.max(1, Math.round(Number(p.week) || 1)));
      const val = p.res === 'O' || p.res === 'X' ? p.res : null;
      const cur = next.english.weeks[k] || { rec: false, res: null };
      next.english.weeks[k] = { ...cur, res: cur.res === val ? null : val };
      break;
    }

    case 'hyrox.updateMeta': {
      if (p.title !== undefined && cleanStr(p.title, LIMITS.MAX_SHORT_LEN)) {
        next.hyrox.title = cleanStr(p.title, LIMITS.MAX_SHORT_LEN);
      }
      if (p.sub !== undefined) next.hyrox.sub = cleanStr(p.sub, LIMITS.MAX_TITLE_LEN);
      if (p.shortName !== undefined && cleanStr(p.shortName, 40)) {
        next.hyrox.shortName = cleanStr(p.shortName, 40);
      }
      if (p.targetLabel !== undefined) {
        const lbl = cleanStr(p.targetLabel, 20);
        const sec = parseDurationToSec(lbl);
        if (sec !== null && sec > 0) {
          next.hyrox.targetLabel = lbl;
          next.hyrox.targetSec = sec;
        }
      }
      if (p.targetSec !== undefined && Number(p.targetSec) > 0) {
        next.hyrox.targetSec = Math.round(Number(p.targetSec));
      }
      break;
    }

    case 'hyrox.addField': {
      const label = cleanStr(p.label, 50);
      if (!label) throw new Error('항목명을 입력해 주세요.');
      const key = genId('hf');
      next.hyrox.fields.push({ key, label, ph: cleanStr(p.ph, 30) });
      break;
    }

    case 'hyrox.updateField': {
      const field = next.hyrox.fields.find((x) => x.key === p.key);
      if (!field) throw new Error('종목 필드를 찾을 수 없습니다.');
      const label = cleanStr(p.label, 50);
      if (!label) throw new Error('항목명을 입력해 주세요.');
      field.label = label;
      field.ph = cleanStr(p.ph, 30);
      break;
    }

    case 'hyrox.deleteField': {
      if (p.key === 'total') throw new Error('총 기록 필드는 삭제할 수 없습니다.');
      next.hyrox.fields = next.hyrox.fields.filter((x) => x.key !== p.key);
      break;
    }

    case 'hyrox.addBench': {
      const title = cleanStr(p.title);
      if (!title) throw new Error('벤치마크 제목을 입력해 주세요.');
      next.hyrox.bench.push({ id: genId('hb'), title, due: cleanDue(p.due), done: false });
      break;
    }

    case 'hyrox.updateBench': {
      const b = next.hyrox.bench.find((x) => x.id === p.id);
      if (!b) throw new Error('벤치마크를 찾을 수 없습니다.');
      const title = cleanStr(p.title);
      if (!title) throw new Error('벤치마크 제목을 입력해 주세요.');
      b.title = title;
      b.due = cleanDue(p.due);
      break;
    }

    case 'hyrox.deleteBench': {
      next.hyrox.bench = next.hyrox.bench.filter((x) => x.id !== p.id);
      break;
    }

    case 'hyrox.addRecord': {
      const date = cleanDue(p.date);
      if (!date) throw new Error('날짜를 입력해 주세요.');
      const rec = { id: genId('hr'), date };
      const values = p.values || {};
      for (const f of next.hyrox.fields) {
        const v = cleanStr(values[f.key], 40);
        if (v) rec[f.key] = v;
      }
      next.hyrox.records.push(rec);
      break;
    }

    case 'hyrox.updateRecord': {
      const rec = next.hyrox.records.find((x) => x.id === p.id);
      if (!rec) throw new Error('기록을 찾을 수 없습니다.');
      const date = cleanDue(p.date);
      if (date) rec.date = date;
      const values = p.values || {};
      for (const f of next.hyrox.fields) {
        const v = cleanStr(values[f.key], 40);
        if (v) rec[f.key] = v;
        else delete rec[f.key];
      }
      break;
    }

    case 'hyrox.deleteRecord': {
      next.hyrox.records = next.hyrox.records.filter((x) => x.id !== p.id);
      break;
    }

    case 'badminton.updateMeta': {
      if (p.title !== undefined && cleanStr(p.title, LIMITS.MAX_SHORT_LEN)) {
        next.badminton.title = cleanStr(p.title, LIMITS.MAX_SHORT_LEN);
      }
      if (p.sub !== undefined) next.badminton.sub = cleanStr(p.sub, LIMITS.MAX_TITLE_LEN);
      if (p.shortName !== undefined && cleanStr(p.shortName, 40)) {
        next.badminton.shortName = cleanStr(p.shortName, 40);
      }
      if (p.scheduleNote !== undefined) next.badminton.scheduleNote = cleanStr(p.scheduleNote, 80);
      if (p.targetRate !== undefined) {
        const r = Math.round(Number(p.targetRate));
        if (Number.isFinite(r) && r >= 1 && r <= 100) next.badminton.targetRate = r;
      }
      break;
    }

    case 'badminton.addCause': {
      const cause = cleanStr(p.cause, 40);
      if (!cause) throw new Error('원인 이름을 입력해 주세요.');
      if (!next.badminton.causes.includes(cause)) next.badminton.causes.push(cause);
      break;
    }

    case 'badminton.deleteCause': {
      if (next.badminton.causes.length <= 1) throw new Error('최소 1개의 실점 원인은 남겨야 합니다.');
      next.badminton.causes = next.badminton.causes.filter((c) => c !== p.cause);
      break;
    }

    case 'badminton.addMilestone': {
      const title = cleanStr(p.title);
      if (!title) throw new Error('마일스톤 제목을 입력해 주세요.');
      next.badminton.milestones.push({ id: genId('bm'), title, due: cleanDue(p.due), done: false });
      break;
    }

    case 'badminton.updateMilestone': {
      const m = next.badminton.milestones.find((x) => x.id === p.id);
      if (!m) throw new Error('마일스톤을 찾을 수 없습니다.');
      const title = cleanStr(p.title);
      if (!title) throw new Error('마일스톤 제목을 입력해 주세요.');
      m.title = title;
      m.due = cleanDue(p.due);
      break;
    }

    case 'badminton.deleteMilestone': {
      next.badminton.milestones = next.badminton.milestones.filter((x) => x.id !== p.id);
      break;
    }

    case 'badminton.addFocus': {
      const text = cleanStr(p.text);
      if (!text) throw new Error('집중 과제를 입력해 주세요.');
      next.badminton.focus.push({
        id: genId('bf'),
        week: Math.max(1, Math.round(Number(p.week) || 1)),
        text,
        ok: false,
      });
      break;
    }

    case 'badminton.toggleFocus': {
      const f = next.badminton.focus.find((x) => x.id === p.id);
      if (!f) throw new Error('집중 과제를 찾을 수 없습니다.');
      f.ok = !f.ok;
      break;
    }

    case 'badminton.updateFocus': {
      const f = next.badminton.focus.find((x) => x.id === p.id);
      if (!f) throw new Error('집중 과제를 찾을 수 없습니다.');
      const text = cleanStr(p.text);
      if (!text) throw new Error('집중 과제를 입력해 주세요.');
      f.text = text;
      if (p.week !== undefined) f.week = Math.max(1, Math.round(Number(p.week) || f.week));
      break;
    }

    case 'badminton.deleteFocus': {
      next.badminton.focus = next.badminton.focus.filter((x) => x.id !== p.id);
      break;
    }

    case 'badminton.addNote': {
      const date = cleanDue(p.date);
      const cause = cleanStr(p.cause, 40) || next.badminton.causes[0] || '기타';
      if (!date) throw new Error('날짜를 입력해 주세요.');
      next.badminton.notes.push({
        id: genId('bn'),
        date,
        cause,
        memo: cleanStr(p.memo, LIMITS.MAX_TEXT_LEN),
      });
      break;
    }

    case 'badminton.updateNote': {
      const n = next.badminton.notes.find((x) => x.id === p.id);
      if (!n) throw new Error('오답노트를 찾을 수 없습니다.');
      const date = cleanDue(p.date);
      if (date) n.date = date;
      if (p.cause !== undefined) n.cause = cleanStr(p.cause, 40) || n.cause;
      if (p.memo !== undefined) n.memo = cleanStr(p.memo, LIMITS.MAX_TEXT_LEN);
      break;
    }

    case 'badminton.deleteNote': {
      next.badminton.notes = next.badminton.notes.filter((x) => x.id !== p.id);
      break;
    }

    case 'therapy.updateMeta': {
      if (p.title !== undefined && cleanStr(p.title, LIMITS.MAX_SHORT_LEN)) {
        next.therapy.title = cleanStr(p.title, LIMITS.MAX_SHORT_LEN);
      }
      if (p.sub !== undefined) next.therapy.sub = cleanStr(p.sub, LIMITS.MAX_TITLE_LEN);
      if (p.shortName !== undefined && cleanStr(p.shortName, 40)) {
        next.therapy.shortName = cleanStr(p.shortName, 40);
      }
      break;
    }

    case 'therapy.addSession': {
      const title = cleanStr(p.title);
      if (!title) throw new Error('회차 제목을 입력해 주세요.');
      next.therapy.sessions.push({ id: genId('th'), title, due: cleanDue(p.due), done: false });
      break;
    }

    case 'therapy.updateSession': {
      const s = next.therapy.sessions.find((x) => x.id === p.id);
      if (!s) throw new Error('세션을 찾을 수 없습니다.');
      const title = cleanStr(p.title);
      if (!title) throw new Error('회차 제목을 입력해 주세요.');
      s.title = title;
      s.due = cleanDue(p.due);
      break;
    }

    case 'therapy.deleteSession': {
      next.therapy.sessions = next.therapy.sessions.filter((x) => x.id !== p.id);
      break;
    }

    case 'hair.updateMeta': {
      if (p.title !== undefined && cleanStr(p.title, LIMITS.MAX_SHORT_LEN)) {
        next.hair.title = cleanStr(p.title, LIMITS.MAX_SHORT_LEN);
      }
      if (p.sub !== undefined) next.hair.sub = cleanStr(p.sub, LIMITS.MAX_TITLE_LEN);
      if (p.shortName !== undefined && cleanStr(p.shortName, 40)) {
        next.hair.shortName = cleanStr(p.shortName, 40);
      }
      if (p.routineItemId !== undefined) next.hair.routineItemId = cleanStr(p.routineItemId, 40);
      break;
    }

    case 'hair.addConsumable': {
      const label = cleanStr(p.label, LIMITS.MAX_SHORT_LEN);
      if (!label) throw new Error('항목 이름을 입력해 주세요.');
      next.hair.consumables.push({ id: genId('hc'), label, done: false });
      break;
    }

    case 'hair.toggleConsumable': {
      const c = next.hair.consumables.find((x) => x.id === p.id);
      if (!c) throw new Error('항목을 찾을 수 없습니다.');
      c.done = !c.done;
      break;
    }

    case 'hair.updateConsumable': {
      const c = next.hair.consumables.find((x) => x.id === p.id);
      if (!c) throw new Error('항목을 찾을 수 없습니다.');
      const label = cleanStr(p.label, LIMITS.MAX_SHORT_LEN);
      if (!label) throw new Error('항목 이름을 입력해 주세요.');
      c.label = label;
      break;
    }

    case 'hair.deleteConsumable': {
      next.hair.consumables = next.hair.consumables.filter((x) => x.id !== p.id);
      break;
    }

    case 'hair.addPhoto': {
      const title = cleanStr(p.title);
      if (!title) throw new Error('사진 기록 제목을 입력해 주세요.');
      next.hair.photos.push({ id: genId('hp'), title, due: cleanDue(p.due), done: false });
      break;
    }

    case 'hair.updatePhoto': {
      const item = next.hair.photos.find((x) => x.id === p.id);
      if (!item) throw new Error('항목을 찾을 수 없습니다.');
      const title = cleanStr(p.title);
      if (!title) throw new Error('사진 기록 제목을 입력해 주세요.');
      item.title = title;
      item.due = cleanDue(p.due);
      break;
    }

    case 'hair.deletePhoto': {
      next.hair.photos = next.hair.photos.filter((x) => x.id !== p.id);
      break;
    }

    default:
      throw new Error(`지원하지 않는 작업입니다: ${action.type}`);
  }

  next.updatedAt = new Date().toISOString();
  return next;
}
