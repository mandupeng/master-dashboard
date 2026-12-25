/**
 * Generic non-personal template seed for public repository fallback.
 * Production personal data is seeded privately into Firestore and never committed to git.
 */
import { DEFAULTS } from './constants.js';

export function createSampleSeed() {
  return {
    v: DEFAULTS.SCHEMA_VERSION,
    updatedAt: new Date().toISOString(),
    meta: {
      title: '9개 목표 마스터 실행 대시보드',
      start: '2026-12-21',
      end: '2027-08-01',
      weeks: 32,
      weeklyLimitKRW: 200000,
    },
    dailyItems: [
      { id: 'focus', icon: 'coffee', title: '딥워크 블록', desc: '하루 1단위 핵심 작업 완료' },
      { id: 'project', icon: 'code', title: '사이드 프로젝트', desc: '커밋 / 배포 / 리서치 중 1개 실행' },
      { id: 'english', icon: 'mic', title: '스피킹 15분', desc: '핵심 문장 소리 내어 연습' },
      { id: 'care', icon: 'sparkles', title: '데일리 케어', desc: '매일 루틴 체크 완료' },
      { id: 'budget', icon: 'wallet', title: '지출 관리', desc: '주간 예산 한도 이내 유지' },
    ],
    quick: [
      { id: 'q1', title: '샘플 할 일 1', done: false },
      { id: 'q2', title: '샘플 할 일 2', done: false },
    ],
    weekly: [
      { dow: 1, name: '월', company: '본업 집중', deep: '프로젝트 개발(2h)', workout: '유산소', english: 'Q&A 1문장' },
      { dow: 2, name: '화', company: '본업 집중', deep: '프로젝트 개발(2h)', workout: '구기 운동', english: '표현 정리' },
      { dow: 3, name: '수', company: '본업 집중', deep: '마케팅·리서치', workout: '인터벌 트레이닝', english: '발표 연습 + 녹음' },
      { dow: 4, name: '목', company: '본업 집중', deep: '정기 세션(격주)', workout: '구기 운동', english: '표현 정리' },
      { dow: 5, name: '금', company: '본업 집중', deep: '주간 리포트 + 개발', workout: '인터벌 트레이닝', english: 'Q&A 1문장' },
      { dow: 6, name: '토', company: '휴식', deep: '집중 스프린트(3h)', workout: '러닝', english: '주간 녹음 리뷰' },
      { dow: 0, name: '일', company: '휴식', deep: '주간 리뷰(20분)', workout: '완전 휴식', english: '주간 테스트(20분)' },
    ],
    revenue: 0,
    goalsA: [
      {
        id: 'g1',
        no: 1,
        shortName: '목표 1',
        title: '사이드 프로젝트 매출 목표',
        sub: '목표 매출 달성',
        revenueTarget: 10000,
        trunks: [
          {
            id: 'g1t1',
            title: '트렁크 1 · 기획 및 검증',
            range: '2026.12.21 ~ 2027.01.31',
            tasks: [
              { id: 'g1t1a', title: '핵심 MVP 스펙 정의', due: '2027-01-15', done: false },
            ],
          },
        ],
      },
      {
        id: 'g2',
        no: 2,
        shortName: '목표 2',
        title: '핵심 마일스톤 프로젝트',
        sub: '단계별 준비 및 완료',
        trunks: [
          {
            id: 'g2t1',
            title: '트렁크 1 · 사전 준비',
            range: '2026.12.21 ~ 2027.02.28',
            tasks: [
              { id: 'g2t1a', title: '로드맵 문서 작성', due: '2027-01-20', done: false },
            ],
          },
        ],
      },
      {
        id: 'g3',
        no: 3,
        shortName: '목표 3',
        title: '재무·자산 목표',
        sub: '목표 자산 달성',
        trunks: [
          {
            id: 'g3t1',
            title: '트렁크 1 · 시스템 세팅',
            range: '2026.12.21 ~ 2027.01.31',
            tasks: [
              { id: 'g3t1a', title: '자동 저축 계좌 분리', due: '2027-01-10', done: false },
            ],
          },
        ],
      },
      {
        id: 'g4',
        no: 4,
        shortName: '목표 4',
        title: '커리어 핵심 프로젝트',
        sub: '메인 트랙 성과 달성',
        trunks: [
          {
            id: 'g4t1',
            title: '트렁크 1 · 가시성 확보',
            range: '2026.12.21 ~ 2027.02.28',
            tasks: [
              { id: 'g4t1a', title: '주간 리포트 루틴 정착', due: '2027-02-15', done: false },
            ],
          },
        ],
      },
    ],
    assets: {
      existing: [
        { id: 'as_ex_1', label: '저축', value: 1000 },
        { id: 'as_ex_2', label: '투자', value: 500 },
      ],
      retirement: [{ id: 'as_rt_1', label: '적립금', value: 500 }],
      goal: 5000,
      gapNote: '월별 적립 계획',
    },
    daily: {},
    english: {
      no: 5,
      shortName: '영어',
      title: '영어',
      sub: '주간 스피킹 발표 및 Q&A 루틴',
      targetNote: '목표: 15분 프리스타일 발표 + Q&A 5분',
      phases: [
        { id: 'p1', label: '1~2월', rule: '5분 녹음 · filler 10회 이하', until: '2027-02-28' },
        { id: 'p2', label: '3~4월', rule: '10분 녹음 + 회의 발언 1회', until: '2027-04-30' },
        { id: 'p3', label: '5~7월', rule: '15분 발표 + Q&A 5개 즉답', until: '2027-08-01' },
      ],
      framework: '',
      qa: [],
      weeks: {},
    },
    hyrox: {
      no: 6,
      shortName: '트레이닝',
      title: '피트니스 기록 목표',
      sub: '1:29:59 이하',
      targetSec: 5399,
      targetLabel: '1:29:59',
      fields: [
        { key: 'total', label: '총 기록', ph: '1:35:00' },
        { key: 'run', label: '1km 페이스', ph: '5:10' },
      ],
      bench: [
        { id: 'h1', title: '중간 벤치마크 1', due: '2027-02-28', done: false },
        { id: 'h2', title: '최종 목표 기록 달성', due: '2027-07-15', done: false },
      ],
      records: [],
    },
    badminton: {
      no: 7,
      shortName: '스포츠',
      title: '대회 입상 목표',
      sub: '주 2회 정기 훈련',
      scheduleNote: '화·목 19:00~21:00',
      targetRate: 70,
      causes: ['풋워크', '서브 리턴', '드라이브', '체력'],
      milestones: [
        { id: 'b1', title: '대회 접수', due: '2027-01-31', done: false },
        { id: 'b2', title: '최종 목표 대회', due: '2027-07-31', done: false },
      ],
      focus: [],
      notes: [],
    },
    therapy: {
      no: 8,
      shortName: '정기 세션',
      title: '격주 정기 세션',
      sub: '격주 목요일 12:00',
      sessions: [
        { id: 'th0', title: '1회차', due: '2027-01-07', done: false },
      ],
    },
    hair: {
      no: 9,
      shortName: '케어 루틴',
      title: '데일리 케어 루틴',
      sub: '소진 · 매일 루틴 · 월간 기록',
      routineItemId: 'care',
      consumables: [
        { id: 'hc1', label: '기존 제품 1 소진', done: false },
        { id: 'hc2', label: '기존 제품 2 소진', done: false },
      ],
      photos: [
        { id: 'hp0', title: '1월 1일 기록', due: '2027-01-01', done: false },
      ],
    },
  };
}
