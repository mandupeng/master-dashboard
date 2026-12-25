import { Flex, Spinner, Text } from '@chakra-ui/react';
import { useEffect, useMemo, useState } from 'react';
import {
  computeDeadlines,
  computeGoalStats,
  computeOverallPct,
  diffDaysYmd,
  todayYmd,
} from '../shared/calculations';
import { PinGate } from './components/auth/PinGate';
import { AppShell } from './components/layout/AppShell';
import { BackupModals, type BackupModalType } from './components/modals/BackupModals';
import { DailyView } from './components/views/DailyView';
import { MilestoneView } from './components/views/MilestoneView';
import { RoutineView } from './components/views/RoutineView';
import { SettingsView } from './components/views/SettingsView';
import { WeeklyView } from './components/views/WeeklyView';
import { useDashboard } from './hooks/useDashboard';

export default function App() {
  const {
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
  } = useDashboard();

  const [backupModal, setBackupModal] = useState<BackupModalType>(null);
  const [todayStr, setTodayStr] = useState(() => todayYmd());

  // Automatically roll over at midnight without requiring page reload
  useEffect(() => {
    const timer = setInterval(() => {
      const next = todayYmd();
      setTodayStr((prev) => (prev === next ? prev : next));
    }, 30_000);
    return () => clearInterval(timer);
  }, []);

  const stats = useMemo(() => (state ? computeGoalStats(state) : []), [state]);
  const overallPct = useMemo(() => computeOverallPct(stats), [stats]);
  const deadlines = useMemo(() => (state ? computeDeadlines(state) : []), [state]);

  useEffect(() => {
    if (state?.meta.title) {
      document.title = state.meta.title;
    }
  }, [state?.meta.title]);

  if (authPhase === 'checking') {
    return (
      <Flex minH="100vh" align="center" justify="center" direction="column" gap={3} bg="dash.canvas">
        <Spinner size="md" color="dash.accent" />
        <Text fontSize="13.5px" color="dash.muted">
          대시보드를 불러오는 중이에요…
        </Text>
      </Flex>
    );
  }

  if (authPhase === 'locked' || !state) {
    return <PinGate initialized={pinInitialized} onUnlock={unlockWithPin} />;
  }

  const dd = diffDaysYmd(state.meta.end, todayStr);
  const ddayText = dd >= 0 ? `D-${dd}` : `D+${-dd}`;

  return (
    <>
      <AppShell
        meta={state.meta}
        activeTab={ui.tab}
        theme={ui.theme}
        ddayText={ddayText}
        overallPct={overallPct}
        syncStatus={syncStatus}
        onSelectTab={setTab}
        onToggleTheme={toggleTheme}
        onOpenExport={() => setBackupModal('export')}
        onOpenImport={() => setBackupModal('import')}
      >
        {ui.tab === 'daily' && (
          <DailyView
            state={state}
            todayStr={todayStr}
            filter={ui.filter}
            stats={stats}
            overallPct={overallPct}
            deadlines={deadlines}
            onFilterChange={setFilter}
            onMutate={mutate}
            onOpenWeeklyTab={() => setTab('weekly')}
          />
        )}

        {ui.tab === 'milestone' && (
          <MilestoneView
            state={state}
            todayStr={todayStr}
            filter={ui.filter}
            stats={stats}
            openMap={ui.open}
            onFilterChange={setFilter}
            onToggleAccordion={toggleAccordion}
            onMutate={mutate}
          />
        )}

        {ui.tab === 'routine' && (
          <RoutineView
            state={state}
            todayStr={todayStr}
            filter={ui.filter}
            stats={stats}
            openMap={ui.open}
            onFilterChange={setFilter}
            onToggleAccordion={toggleAccordion}
            onMutate={mutate}
          />
        )}

        {ui.tab === 'weekly' && (
          <WeeklyView state={state} todayStr={todayStr} onMutate={mutate} />
        )}

        {ui.tab === 'settings' && (
          <SettingsView
            state={state}
            stats={stats}
            overallPct={overallPct}
            theme={ui.theme}
            syncStatus={syncStatus}
            lastSyncedAt={lastSyncedAt}
            onSetTheme={setTheme}
            onOpenExport={() => setBackupModal('export')}
            onOpenImport={() => setBackupModal('import')}
            onOpenReset={() => setBackupModal('reset')}
            onMutate={mutate}
            onChangePin={updatePin}
            onLockDevice={lockDevice}
          />
        )}
      </AppShell>

      <BackupModals
        modalType={backupModal}
        state={state}
        onClose={() => setBackupModal(null)}
        onOpenExport={() => setBackupModal('export')}
        onImport={importJson}
        onReset={resetAll}
      />
    </>
  );
}
