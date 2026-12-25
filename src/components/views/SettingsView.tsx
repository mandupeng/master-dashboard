import {
  Box,
  Button,
  Flex,
  FormControl,
  FormLabel,
  Grid,
  Input,
  Stack,
  Text,
} from '@chakra-ui/react';
import { Download, Lock, RefreshCw, Upload } from 'lucide-react';
import { useEffect, useState, type FormEvent } from 'react';
import type { ThemeMode } from '../../../shared/constants';
import type { DashboardState, GoalStat, MutationAction } from '../../../shared/types';
import type { SyncStatus } from '../../hooks/useDashboard';
import { GridCard, GridSectionHeader, ModularCell, ModularGrid, StatusChip } from '../layout/GridPrimitives';

interface SettingsViewProps {
  state: DashboardState;
  stats: GoalStat[];
  overallPct: number;
  theme: ThemeMode;
  syncStatus: SyncStatus;
  lastSyncedAt: string;
  onSetTheme: (theme: ThemeMode) => void;
  onOpenExport: () => void;
  onOpenImport: () => void;
  onOpenReset: () => void;
  onMutate: (action: MutationAction, opts?: { successToast?: string }) => Promise<boolean>;
  onChangePin: (currentPin: string, newPin: string) => Promise<void>;
  onLockDevice: () => Promise<void>;
}

export function SettingsView({
  state,
  stats,
  overallPct,
  theme,
  syncStatus,
  lastSyncedAt,
  onSetTheme,
  onOpenExport,
  onOpenImport,
  onOpenReset,
  onMutate,
  onChangePin,
  onLockDevice,
}: SettingsViewProps) {
  const [title, setTitle] = useState(state.meta.title);
  const [start, setStart] = useState(state.meta.start);
  const [end, setEnd] = useState(state.meta.end);
  const [weeks, setWeeks] = useState(String(state.meta.weeks));
  const [weeklyLimit, setWeeklyLimit] = useState(String(state.meta.weeklyLimitKRW));

  const [currentPin, setCurrentPin] = useState('');
  const [newPin, setNewPin] = useState('');
  const [confirmPin, setConfirmPin] = useState('');
  const [pinError, setPinError] = useState('');
  const [pinBusy, setPinBusy] = useState(false);

  useEffect(() => {
    setTitle(state.meta.title);
    setStart(state.meta.start);
    setEnd(state.meta.end);
    setWeeks(String(state.meta.weeks));
    setWeeklyLimit(String(state.meta.weeklyLimitKRW));
  }, [state.meta]);

  const totalDone = stats.reduce((acc, s) => acc + s.done, 0);

  const handleMetaSave = async (e: FormEvent) => {
    e.preventDefault();
    await onMutate(
      {
        type: 'meta.update',
        payload: {
          title: title.trim(),
          start,
          end,
          weeks: Number(weeks) || 32,
          weeklyLimitKRW: Number(weeklyLimit) || 0,
        },
      },
      { successToast: '대시보드 기본 설정을 저장했어요' }
    );
  };

  const handlePinSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setPinError('');
    if (newPin.trim().length < 4) {
      setPinError('새 패스코드는 4자리 이상 입력해 주세요.');
      return;
    }
    if (newPin !== confirmPin) {
      setPinError('새 패스코드 확인이 일치하지 않아요.');
      return;
    }
    setPinBusy(true);
    try {
      await onChangePin(currentPin.trim(), newPin.trim());
      setCurrentPin('');
      setNewPin('');
      setConfirmPin('');
    } catch (err) {
      setPinError(err instanceof Error ? err.message : '패스코드 변경에 실패했어요.');
    } finally {
      setPinBusy(false);
    }
  };

  const syncTimeLabel = lastSyncedAt
    ? new Date(lastSyncedAt).toLocaleTimeString('ko-KR', { hour: '2-digit', minute: '2-digit', second: '2-digit' })
    : '-';

  return (
    <ModularGrid>
      {/* Sync & JSON Backup */}
      <ModularCell colSpan={{ base: 4, md: 4, lg: 6 }}>
        <GridCard>
          <GridSectionHeader
            title="데이터 동기화 · 백업"
            right={
              <StatusChip tone={syncStatus === 'live' ? 'ok' : 'warn'}>
                {syncStatus === 'live' ? '실시간 연결됨' : '재연결 중'}
              </StatusChip>
            }
          />
          <Text fontSize="13px" color="dash.muted" mb={3}>
            모든 변경사항은 즉시 저장되어 휴대폰·아이패드·노트북에 자동으로 실시간 반영돼요.
            (최근 동기화: {syncTimeLabel})
          </Text>
          <Flex gap={2} flexWrap="wrap">
            <Button variant="dashPrimary" size="sm" h="38px" leftIcon={<Download size={15} />} onClick={onOpenExport}>
              데이터 JSON 내보내기
            </Button>
            <Button variant="dashOutline" size="sm" h="38px" leftIcon={<Upload size={15} />} onClick={onOpenImport}>
              데이터 JSON 불러오기
            </Button>
          </Flex>
        </GridCard>
      </ModularCell>

      {/* Appearance & Overview */}
      <ModularCell colSpan={{ base: 4, md: 4, lg: 6 }}>
        <Stack spacing={4}>
          <GridCard>
            <GridSectionHeader title="화면" mb={2.5} />
            <Flex align="center" justify="space-between" gap={3}>
              <Text fontSize="14.5px">다크 모드</Text>
              <Flex
                p="3px"
                borderRadius="10px"
                bg="dash.subtle"
                borderWidth="1px"
                borderColor="dash.border"
              >
                {(['light', 'dark'] as const).map((mode) => (
                  <Button
                    key={mode}
                    size="sm"
                    h="30px"
                    px={3}
                    borderRadius="7px"
                    fontSize="13px"
                    bg={theme === mode ? 'dash.surface' : 'transparent'}
                    color={theme === mode ? 'dash.ink' : 'dash.muted'}
                    boxShadow={theme === mode ? 'dash.card' : 'none'}
                    onClick={() => onSetTheme(mode)}
                  >
                    {mode === 'light' ? '라이트' : '다크'}
                  </Button>
                ))}
              </Flex>
            </Flex>
          </GridCard>

          <GridCard>
            <GridSectionHeader title="현황" mb={2} />
            <Flex gap={6} flexWrap="wrap">
              <Box>
                <Text fontSize="22px" fontWeight="800" letterSpacing="-0.02em">
                  {overallPct}%
                </Text>
                <Text fontSize="12px" color="dash.muted">종합 달성률</Text>
              </Box>
              <Box>
                <Text fontSize="22px" fontWeight="800" letterSpacing="-0.02em">
                  {totalDone}
                </Text>
                <Text fontSize="12px" color="dash.muted">완료 항목</Text>
              </Box>
            </Flex>
          </GridCard>
        </Stack>
      </ModularCell>

      {/* Meta Config (DB Editable) */}
      <ModularCell colSpan={{ base: 4, md: 4, lg: 6 }}>
        <GridCard as="form" onSubmit={handleMetaSave}>
          <GridSectionHeader title="대시보드 기간 및 기본 설정" />
          <Stack spacing={3}>
            <FormControl isRequired>
              <FormLabel fontSize="12px" color="dash.muted">대시보드 제목</FormLabel>
              <Input value={title} onChange={(e) => setTitle(e.target.value)} />
            </FormControl>
            <Grid templateColumns={{ base: '1fr', sm: 'repeat(2, minmax(0, 1fr))' }} gap={2.5}>
              <FormControl isRequired minW={0}>
                <FormLabel fontSize="12px" color="dash.muted">시작일</FormLabel>
                <Input type="date" value={start} onChange={(e) => setStart(e.target.value)} />
              </FormControl>
              <FormControl isRequired minW={0}>
                <FormLabel fontSize="12px" color="dash.muted">종료일 (D-Day)</FormLabel>
                <Input type="date" value={end} onChange={(e) => setEnd(e.target.value)} />
              </FormControl>
            </Grid>
            <Grid templateColumns="repeat(2, minmax(0, 1fr))" gap={2.5}>
              <FormControl isRequired minW={0}>
                <FormLabel fontSize="12px" color="dash.muted">총 주차 (주)</FormLabel>
                <Input type="number" min={1} max={260} value={weeks} onChange={(e) => setWeeks(e.target.value)} />
              </FormControl>
              <FormControl minW={0}>
                <FormLabel fontSize="12px" color="dash.muted">주간 지출 한도 (원)</FormLabel>
                <Input type="number" min={0} step={10000} value={weeklyLimit} onChange={(e) => setWeeklyLimit(e.target.value)} />
              </FormControl>
            </Grid>
            <Button type="submit" variant="dashPrimary" size="sm" h="38px" alignSelf="flex-start">
              기본 설정 저장
            </Button>
          </Stack>
        </GridCard>
      </ModularCell>

      {/* Passcode PIN + Reset */}
      <ModularCell colSpan={{ base: 4, md: 4, lg: 6 }}>
        <Stack spacing={4}>
          <GridCard as="form" onSubmit={handlePinSubmit}>
            <GridSectionHeader
              title="기기 패스코드 (PIN) 보안"
              right={
                <Button size="xs" variant="dashOutline" h="28px" leftIcon={<Lock size={13} />} onClick={() => void onLockDevice()}>
                  이 기기 잠금
                </Button>
              }
            />
            <Stack spacing={2.5}>
              <Input
                type="password"
                inputMode="numeric"
                placeholder="현재 패스코드"
                value={currentPin}
                onChange={(e) => setCurrentPin(e.target.value)}
                required
              />
              <Grid templateColumns={{ base: '1fr', sm: 'repeat(2, minmax(0, 1fr))' }} gap={2}>
                <Input
                  type="password"
                  inputMode="numeric"
                  placeholder="새 패스코드"
                  value={newPin}
                  onChange={(e) => setNewPin(e.target.value)}
                  required
                />
                <Input
                  type="password"
                  inputMode="numeric"
                  placeholder="새 패스코드 확인"
                  value={confirmPin}
                  onChange={(e) => setConfirmPin(e.target.value)}
                  required
                />
              </Grid>
              {pinError && (
                <Text fontSize="12.5px" color="dash.bad" fontWeight="600">
                  {pinError}
                </Text>
              )}
              <Button type="submit" variant="dashOutline" size="sm" h="36px" alignSelf="flex-start" isLoading={pinBusy}>
                패스코드 변경
              </Button>
            </Stack>
          </GridCard>

          <GridCard>
            <GridSectionHeader title="초기화" mb={2} />
            <Text fontSize="13px" color="dash.muted" mb={3}>
              모든 체크·기록·메모를 지우고 처음 상태로 되돌려요.
            </Text>
            <Button variant="dashDanger" size="sm" h="38px" leftIcon={<RefreshCw size={14} />} onClick={onOpenReset}>
              전체 초기화…
            </Button>
          </GridCard>
        </Stack>
      </ModularCell>
    </ModularGrid>
  );
}
