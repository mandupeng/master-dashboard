import { describe, expect, test } from 'bun:test';
import {
  computeAllDoneStreak,
  computeAssetsSummary,
  computeBadmintonSummary,
  computeDailyStreak,
  computeDeadlines,
  computeGoalStats,
  computeHyroxSummary,
  computeOverallPct,
  diffDaysYmd,
  exportDashboardJson,
  formatMan,
  formatSecToHms,
  getDBadge,
  getPhaseOfWeek,
  getWeekNo,
  parseDurationToSec,
  parseImportedJson,
} from '../shared/calculations.js';
import { applyDashboardMutation } from '../shared/mutations.js';
import { createSampleSeed } from '../shared/sampleSeed.js';
import {
  createRateLimiter,
  hashPin,
  signDeviceToken,
  verifyDeviceToken,
  verifyPinHash,
} from '../server/auth.js';

describe('SSOT Calculations', () => {
  test('date math and week numbers are timezone-independent', () => {
    expect(diffDaysYmd('2027-08-01', '2026-12-21')).toBe(223);
    expect(getWeekNo('2026-12-21', '2026-12-21', 32)).toBe(1);
    expect(getWeekNo('2026-12-28', '2026-12-21', 32)).toBe(2);
    expect(getWeekNo('2028-01-01', '2026-12-21', 32)).toBe(32);
    expect(getDBadge('2027-01-01', '2027-01-01')).toBe('D-DAY');
    expect(getDBadge('2027-01-10', '2027-01-01')).toBe('D-9');
    expect(getDBadge('2026-12-25', '2027-01-01')).toBe('D+7');
  });

  test('currency and duration formatters match specification', () => {
    expect(formatMan(0)).toBe('0만');
    expect(formatMan(3380)).toBe('3,380만');
    expect(formatMan(10000)).toBe('1억');
    expect(formatMan(15000)).toBe('1억 5,000만');
    expect(parseDurationToSec('1:29:59')).toBe(5399);
    expect(parseDurationToSec('5:10')).toBe(310);
    expect(formatSecToHms(5399)).toBe('1:29:59');
  });

  test('goal stats, overall progress, and deadlines compute accurately', () => {
    const seed = createSampleSeed();
    const stats = computeGoalStats(seed);
    expect(stats.length).toBe(9);
    expect(computeOverallPct(stats)).toBe(0);

    const next = applyDashboardMutation(seed, { type: 'task.toggle', payload: { id: 'g1t1a' } });
    const nextStats = computeGoalStats(next);
    expect(nextStats[0].pct).toBe(100);
    expect(computeOverallPct(nextStats)).toBe(11);

    const deadlines = computeDeadlines(next);
    expect(deadlines.some((d) => d.id === 'g1t1a')).toBe(false);
    expect(deadlines.length).toBeGreaterThan(0);
    for (let i = 1; i < deadlines.length; i += 1) {
      expect(deadlines[i - 1].due <= deadlines[i].due).toBe(true);
    }
  });

  test('daily streaks count consecutive days including ongoing streak before today check', () => {
    const seed = createSampleSeed();
    const daily = {
      '2026-12-23': { focus: true, project: true, english: true, care: true, budget: true },
      '2026-12-24': { focus: true, project: true, english: true, care: true, budget: true },
    };
    expect(computeDailyStreak(daily, 'focus', '2026-12-25')).toBe(2);
    expect(computeAllDoneStreak(daily, seed.dailyItems, '2026-12-25')).toBe(2);
  });

  test('assets, hyrox, and badminton summaries compute accurately', () => {
    const seed = createSampleSeed();
    const as = computeAssetsSummary(seed.assets);
    expect(as.existingTotal).toBe(1500);
    expect(as.retirementTotal).toBe(500);
    expect(as.currentTotal).toBe(2000);
    expect(as.gap).toBe(3000);

    const withRec = applyDashboardMutation(seed, {
      type: 'hyrox.addRecord',
      payload: { date: '2027-02-01', values: { total: '1:32:10', run: '5:05' } },
    });
    const hyx = computeHyroxSummary(withRec.hyrox);
    expect(hyx.bestSec).toBe(5530);
    expect(hyx.achieved).toBe(false);
    expect(hyx.gapSec).toBe(131);

    let badState = applyDashboardMutation(seed, {
      type: 'badminton.addFocus',
      payload: { week: 2, text: '서브 리턴' },
    });
    const focusId = badState.badminton.focus[0].id;
    badState = applyDashboardMutation(badState, {
      type: 'badminton.toggleFocus',
      payload: { id: focusId },
    });
    badState = applyDashboardMutation(badState, {
      type: 'badminton.addNote',
      payload: { date: '2027-01-10', cause: '풋워크', memo: '반응 느림' },
    });
    const bs = computeBadmintonSummary(badState.badminton);
    expect(bs.focusRate).toBe(100);
    expect(bs.causeCounts['풋워크']).toBe(1);
  });

  test('phase lookup matches week end date', () => {
    const seed = createSampleSeed();
    expect(getPhaseOfWeek(1, seed.meta.start, seed.english.phases).id).toBe('p1');
    expect(getPhaseOfWeek(15, seed.meta.start, seed.english.phases).id).toBe('p2');
    expect(getPhaseOfWeek(25, seed.meta.start, seed.english.phases).id).toBe('p3');
  });
});

describe('SSOT Mutations & Legacy JSON Compatibility', () => {
  test('supports full CRUD on previously hardcoded entities (meta, dailyItems, weekly, assets, goals)', () => {
    let s = createSampleSeed();
    s = applyDashboardMutation(s, {
      type: 'meta.update',
      payload: { title: '업데이트 대시보드', weeks: 40, weeklyLimitKRW: 250000 },
    });
    expect(s.meta.title).toBe('업데이트 대시보드');
    expect(s.meta.weeks).toBe(40);
    expect(s.meta.weeklyLimitKRW).toBe(250000);

    s = applyDashboardMutation(s, {
      type: 'dailyItem.add',
      payload: { icon: 'book', title: '독서 20분', desc: '매일 자기 전' },
    });
    const addedDaily = s.dailyItems.find((i) => i.title === '독서 20분');
    expect(addedDaily).toBeTruthy();

    s = applyDashboardMutation(s, {
      type: 'weekly.updateDay',
      payload: { dow: 1, company: '재택', deep: '앱 집중 3h', workout: '러닝', english: '녹음' },
    });
    expect(s.weekly.find((d) => d.dow === 1)?.company).toBe('재택');

    s = applyDashboardMutation(s, {
      type: 'assets.addLine',
      payload: { group: 'existing', label: '비상금', value: 300 },
    });
    expect(s.assets.existing.some((a) => a.label === '비상금' && a.value === 300)).toBe(true);

    s = applyDashboardMutation(s, {
      type: 'trunk.add',
      payload: { goalId: 'g1', title: '트렁크 2', range: '2027.02 ~ 2027.03' },
    });
    expect(s.goalsA[0].trunks.length).toBe(2);
  });

  test('exports v2 JSON and imports both v2 and legacy v1 zip JSON cleanly', () => {
    const seed = createSampleSeed();
    const exported = exportDashboardJson(seed);
    const reimported = parseImportedJson(exported, seed);
    expect(reimported.meta.title).toBe(seed.meta.title);

    const legacyV1 = JSON.stringify({
      app: 'master-dashboard',
      version: 1,
      state: {
        v: 1,
        revenue: 3500,
        goalsA: seed.goalsA,
        daily: { '2026-12-25': { care: true } },
        quick: [{ id: 'q1', title: '레거시 할 일', done: true }],
        english: { framework: 'Intro -> Body', qa: [], weeks: { '1': { rec: true, res: 'O' } } },
        hyrox: { records: [], bench: seed.hyrox.bench },
        badminton: { notes: [], focus: [], milestones: seed.badminton.milestones },
        therapy: [{ id: 'th0', title: '1회차', due: '2026-12-24', done: true }],
        hair: { shampoo: true, pack: false, photos: seed.hair.photos },
      },
    });
    const migrated = parseImportedJson(legacyV1, seed);
    expect(migrated.revenue).toBe(3500);
    expect(migrated.therapy.sessions[0].done).toBe(true);
    expect(migrated.hair.consumables.find((c) => c.id === 'shampoo')?.done).toBe(true);
    expect(migrated.hair.consumables.find((c) => c.id === 'pack')?.done).toBe(false);
  });
});

describe('Passcode Auth & Rate Limiter', () => {
  test('scrypt PIN hashing and HMAC token version checks work correctly', () => {
    const { salt, hash } = hashPin('123456');
    expect(verifyPinHash('123456', salt, hash)).toBe(true);
    expect(verifyPinHash('654321', salt, hash)).toBe(false);

    const secret = 'test-secret-key-0123456789';
    const tokenV1 = signDeviceToken(secret, 1);
    expect(verifyDeviceToken(tokenV1, secret, 1)).toBe(true);
    expect(verifyDeviceToken(tokenV1, secret, 2)).toBe(false);
    expect(verifyDeviceToken(`${tokenV1}tamper`, secret, 1)).toBe(false);
  });

  test('rate limiter blocks after max failures and resets on clear', () => {
    const limiter = createRateLimiter(3, 60_000);
    expect(limiter.check('1.2.3.4').allowed).toBe(true);
    limiter.recordFailure('1.2.3.4');
    limiter.recordFailure('1.2.3.4');
    limiter.recordFailure('1.2.3.4');
    expect(limiter.check('1.2.3.4').allowed).toBe(false);
    limiter.clear('1.2.3.4');
    expect(limiter.check('1.2.3.4').allowed).toBe(true);
  });
});
