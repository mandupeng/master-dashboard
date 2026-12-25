import {
  Box,
  Button,
  Flex,
  FormControl,
  FormLabel,
  Grid,
  IconButton,
  Input,
  Modal,
  ModalBody,
  ModalCloseButton,
  ModalContent,
  ModalFooter,
  ModalHeader,
  ModalOverlay,
  Select,
  Stack,
  Text,
} from '@chakra-ui/react';
import { Flame, Pencil, Plus, Settings2, Trash2 } from 'lucide-react';
import { useState, type FormEvent } from 'react';
import { DAILY_ICONS, DOW_LABELS, type FilterId } from '../../../shared/constants';
import {
  computeAllDoneStreak,
  computeDailyStreak,
  getDayOfWeekYmd,
  isDayItemDone,
  passesFilter,
  pctOf,
} from '../../../shared/calculations';
import type {
  DailyItem,
  DashboardState,
  DeadlineItem,
  GoalStat,
  MutationAction,
  QuickTodo,
  WeeklyScheduleDay,
} from '../../../shared/types';
import { HeaderSummary } from '../dashboard/HeaderSummary';
import { GridCard, GridSectionHeader, ModularCell, ModularGrid, ProgressBar, StatusChip } from '../layout/GridPrimitives';
import { CheckRow } from '../shared/CheckRow';
import { FilterBar } from '../shared/FilterBar';
import { TaskEditorModal } from '../shared/TaskEditorModal';

interface DailyViewProps {
  state: DashboardState;
  todayStr: string;
  filter: FilterId;
  stats: GoalStat[];
  overallPct: number;
  deadlines: DeadlineItem[];
  onFilterChange: (f: FilterId) => void;
  onMutate: (action: MutationAction, opts?: { successToast?: string }) => Promise<boolean>;
  onOpenWeeklyTab: () => void;
}

export function DailyView({
  state,
  todayStr,
  filter,
  stats,
  overallPct,
  deadlines,
  onFilterChange,
  onMutate,
  onOpenWeeklyTab,
}: DailyViewProps) {
  const [quickInput, setQuickInput] = useState('');
  const [editingQuick, setEditingQuick] = useState<QuickTodo | null>(null);
  const [manageDailyOpen, setManageDailyOpen] = useState(false);
  const [editingDaily, setEditingDaily] = useState<DailyItem | null>(null);
  const [newIcon, setNewIcon] = useState('coffee');
  const [newTitle, setNewTitle] = useState('');
  const [newDesc, setNewDesc] = useState('');

  const dow = getDayOfWeekYmd(todayStr);
  const todaySchedule: WeeklyScheduleDay | undefined = state.weekly.find((w) => w.dow === dow) || state.weekly[0];
  const therapyToday = state.therapy.sessions.some((s) => s.due === todayStr);
  const items = state.dailyItems;
  const doneCount = items.filter((i) => isDayItemDone(state.daily, todayStr, i.id)).length;
  const overallStreak = computeAllDoneStreak(state.daily, items, todayStr);

  const visibleDailyItems = items.filter((i) => passesFilter(isDayItemDone(state.daily, todayStr, i.id), filter));
  const visibleQuick = state.quick.filter((q) => passesFilter(q.done, filter));
  const remainingQuick = state.quick.filter((q) => !q.done).length;

  const scheduleRows = todaySchedule
    ? [
        ['회사', todaySchedule.company],
        ['딥워크·개인', todaySchedule.deep],
        ['운동', todaySchedule.workout],
        ['영어', todaySchedule.english],
      ]
    : [];

  const handleQuickAdd = async (e: FormEvent) => {
    e.preventDefault();
    const title = quickInput.trim();
    if (!title) return;
    setQuickInput('');
    await onMutate({ type: 'quick.add', payload: { title } });
  };

  const handleDailyItemAdd = async (e: FormEvent) => {
    e.preventDefault();
    if (!newTitle.trim()) return;
    const ok = await onMutate(
      {
        type: 'dailyItem.add',
        payload: { icon: newIcon, title: newTitle.trim(), desc: newDesc.trim() },
      },
      { successToast: '일간 항목을 추가했어요' }
    );
    if (ok) {
      setNewTitle('');
      setNewDesc('');
    }
  };

  const handleDailyItemSave = async (e: FormEvent) => {
    e.preventDefault();
    if (!editingDaily || !editingDaily.title.trim()) return;
    const ok = await onMutate(
      {
        type: 'dailyItem.update',
        payload: {
          id: editingDaily.id,
          icon: editingDaily.icon,
          title: editingDaily.title.trim(),
          desc: editingDaily.desc.trim(),
        },
      },
      { successToast: '일간 항목을 수정했어요' }
    );
    if (ok) setEditingDaily(null);
  };

  return (
    <Stack spacing={4}>
      <HeaderSummary
        meta={state.meta}
        todayStr={todayStr}
        stats={stats}
        overallPct={overallPct}
        deadlines={deadlines}
      />

      <FilterBar value={filter} onChange={onFilterChange} />

      <ModularGrid>
        {/* Left column: Today's Schedule + Quick Todos */}
        <ModularCell colSpan={{ base: 4, md: 4, lg: 6 }}>
          <Stack spacing={4}>
            <GridCard>
              <GridSectionHeader
                title={`오늘 시간표 · ${DOW_LABELS[dow]}요일`}
                right={
                  <Flex align="center" gap={2}>
                    {therapyToday && <StatusChip tone="accent">오늘 테라피 12:00</StatusChip>}
                    <Button size="xs" variant="dashOutline" h="28px" px={2.5} onClick={onOpenWeeklyTab}>
                      편집
                    </Button>
                  </Flex>
                }
              />
              <Box>
                {scheduleRows.map(([k, v], idx) => (
                  <Grid
                    key={k}
                    templateColumns="84px 1fr"
                    gap={2.5}
                    py={2.5}
                    borderTopWidth={idx === 0 ? '0' : '1px'}
                    borderColor="dash.border"
                    alignItems="start"
                  >
                    <Text fontSize="12px" fontWeight="700" color="dash.muted" pt="2px">
                      {k}
                    </Text>
                    <Text fontSize="14.5px" fontWeight="500" color="dash.ink">
                      {v}
                    </Text>
                  </Grid>
                ))}
              </Box>
            </GridCard>

            <GridCard>
              <GridSectionHeader
                title="즉시 처리 자투리"
                right={<StatusChip>{remainingQuick}개 남음</StatusChip>}
              />
              {visibleQuick.length === 0 ? (
                <Text py={4} textAlign="center" fontSize="13.5px" color="dash.muted">
                  표시할 항목이 없어요
                </Text>
              ) : (
                <Box>
                  {visibleQuick.map((q, idx) => (
                    <CheckRow
                      key={q.id}
                      title={q.title}
                      done={q.done}
                      isFirst={idx === 0}
                      onToggle={() => void onMutate({ type: 'quick.toggle', payload: { id: q.id } })}
                      onEdit={() => setEditingQuick(q)}
                      onDelete={() => void onMutate({ type: 'quick.delete', payload: { id: q.id } })}
                    />
                  ))}
                </Box>
              )}

              <Flex as="form" onSubmit={handleQuickAdd} gap={2} mt={3}>
                <Input
                  placeholder="할 일 추가"
                  value={quickInput}
                  onChange={(e) => setQuickInput(e.target.value)}
                  flex={1}
                />
                <Button type="submit" variant="dashPrimary" leftIcon={<Plus size={15} />} flexShrink={0}>
                  추가
                </Button>
              </Flex>
            </GridCard>
          </Stack>
        </ModularCell>

        {/* Right column: Daily Checklist */}
        <ModularCell colSpan={{ base: 4, md: 4, lg: 6 }}>
          <GridCard>
            <GridSectionHeader
              title="일간 체크리스트"
              right={
                <Flex align="center" gap={1.5} flexWrap="wrap">
                  <StatusChip>
                    {doneCount} / {items.length}
                  </StatusChip>
                  <StatusChip tone="accent" title="모든 항목을 달성한 연속 일수">
                    <Flame size={13} />
                    연속 {overallStreak}일
                  </StatusChip>
                  <IconButton
                    aria-label="일간 항목 관리"
                    title="일간 항목 추가·수정·삭제"
                    size="xs"
                    variant="dashOutline"
                    h="28px"
                    minW="28px"
                    icon={<Settings2 size={14} />}
                    onClick={() => setManageDailyOpen(true)}
                  />
                </Flex>
              }
            />

            <ProgressBar
              value={pctOf(doneCount, items.length)}
              tone={items.length > 0 && doneCount === items.length ? 'ok' : 'accent'}
            />

            <Box mt={2}>
              {visibleDailyItems.length === 0 ? (
                <Text py={4} textAlign="center" fontSize="13.5px" color="dash.muted">
                  표시할 항목이 없어요
                </Text>
              ) : (
                visibleDailyItems.map((item, idx) => {
                  const done = isDayItemDone(state.daily, todayStr, item.id);
                  const streak = computeDailyStreak(state.daily, item.id, todayStr);
                  return (
                    <CheckRow
                      key={item.id}
                      title={item.title}
                      description={item.desc}
                      done={done}
                      streak={streak}
                      isFirst={idx === 0}
                      onToggle={() =>
                        void onMutate({
                          type: 'daily.toggle',
                          payload: { date: todayStr, itemId: item.id },
                        })
                      }
                    />
                  );
                })
              )}
            </Box>

            <Flex align="center" justify="space-between" gap={2} mt={3} pt={2}>
              <Text fontSize="12.5px" color="dash.muted">
                매일 자정에 자동으로 새로 시작돼요
              </Text>
              <Button
                size="sm"
                h="34px"
                variant="dashOutline"
                fontSize="12.5px"
                onClick={() =>
                  void onMutate(
                    { type: 'daily.reset', payload: { date: todayStr } },
                    { successToast: '오늘 체크를 초기화했어요' }
                  )
                }
              >
                오늘 초기화
              </Button>
            </Flex>
          </GridCard>
        </ModularCell>
      </ModularGrid>

      {/* Edit Quick Todo Modal */}
      <TaskEditorModal
        isOpen={Boolean(editingQuick)}
        modalTitle="할 일 수정"
        initialTitle={editingQuick?.title || ''}
        hideDue
        onClose={() => setEditingQuick(null)}
        onSave={async (title) => {
          if (!editingQuick) return;
          await onMutate({ type: 'quick.update', payload: { id: editingQuick.id, title } });
        }}
      />

      {/* Manage Daily Items Modal (DB CRUD) */}
      <Modal isOpen={manageDailyOpen} onClose={() => { setManageDailyOpen(false); setEditingDaily(null); }} size="lg" isCentered>
        <ModalOverlay />
        <ModalContent>
          <ModalHeader fontSize="16px">일간 체크리스트 항목 관리</ModalHeader>
          <ModalCloseButton />
          <ModalBody>
            <Stack spacing={4}>
              <Box>
                {items.map((item, idx) => (
                  <Flex
                    key={item.id}
                    align="center"
                    gap={2}
                    py={2.5}
                    borderTopWidth={idx === 0 ? '0' : '1px'}
                    borderColor="dash.border"
                  >
                    <Box flex={1} minW={0}>
                      <Text fontWeight="700" fontSize="14px">
                        {item.title}
                      </Text>
                      <Text fontSize="12.5px" color="dash.muted">
                        {item.desc}
                      </Text>
                    </Box>
                    <IconButton
                      aria-label="수정"
                      size="xs"
                      variant="ghost"
                      icon={<Pencil size={14} />}
                      onClick={() => setEditingDaily({ ...item })}
                    />
                    <IconButton
                      aria-label="삭제"
                      size="xs"
                      variant="ghost"
                      color="dash.bad"
                      icon={<Trash2 size={14} />}
                      onClick={() => void onMutate({ type: 'dailyItem.delete', payload: { id: item.id } })}
                    />
                  </Flex>
                ))}
              </Box>

              {editingDaily ? (
                <Box as="form" onSubmit={handleDailyItemSave} p={3.5} borderRadius="12px" bg="dash.canvas" borderWidth="1px" borderColor="dash.border">
                  <Text fontSize="13px" fontWeight="700" mb={2.5}>
                    항목 수정
                  </Text>
                  <Stack spacing={2.5}>
                    <Grid templateColumns={{ base: '1fr', sm: '120px minmax(0, 1fr)' }} gap={2}>
                      <Select value={editingDaily.icon} onChange={(e) => setEditingDaily({ ...editingDaily, icon: e.target.value })}>
                        {DAILY_ICONS.map((ic) => (
                          <option key={ic.id} value={ic.id}>{ic.label}</option>
                        ))}
                      </Select>
                      <Input
                        value={editingDaily.title}
                        onChange={(e) => setEditingDaily({ ...editingDaily, title: e.target.value })}
                        placeholder="항목 제목"
                        required
                      />
                    </Grid>
                    <Input
                      value={editingDaily.desc}
                      onChange={(e) => setEditingDaily({ ...editingDaily, desc: e.target.value })}
                      placeholder="설명"
                    />
                    <Flex gap={2} justify="flex-end">
                      <Button size="sm" variant="dashOutline" onClick={() => setEditingDaily(null)}>
                        취소
                      </Button>
                      <Button size="sm" type="submit" variant="dashPrimary">
                        저장
                      </Button>
                    </Flex>
                  </Stack>
                </Box>
              ) : (
                <Box as="form" onSubmit={handleDailyItemAdd} p={3.5} borderRadius="12px" bg="dash.canvas" borderWidth="1px" borderColor="dash.border">
                  <Text fontSize="13px" fontWeight="700" mb={2.5}>
                    새 일간 항목 추가
                  </Text>
                  <Stack spacing={2.5}>
                    <Grid templateColumns={{ base: '1fr', sm: '120px minmax(0, 1fr)' }} gap={2}>
                      <FormControl>
                        <FormLabel fontSize="11.5px" color="dash.muted" mb={1}>
                          아이콘
                        </FormLabel>
                        <Select value={newIcon} onChange={(e) => setNewIcon(e.target.value)}>
                          {DAILY_ICONS.map((ic) => (
                            <option key={ic.id} value={ic.id}>{ic.label}</option>
                          ))}
                        </Select>
                      </FormControl>
                      <FormControl isRequired>
                        <FormLabel fontSize="11.5px" color="dash.muted" mb={1}>
                          제목
                        </FormLabel>
                        <Input value={newTitle} onChange={(e) => setNewTitle(e.target.value)} placeholder="예: 독서 20분" />
                      </FormControl>
                    </Grid>
                    <FormControl>
                      <FormLabel fontSize="11.5px" color="dash.muted" mb={1}>
                        설명
                      </FormLabel>
                      <Input value={newDesc} onChange={(e) => setNewDesc(e.target.value)} placeholder="구체적 실행 기준" />
                    </FormControl>
                    <Button type="submit" variant="dashPrimary" size="sm" leftIcon={<Plus size={15} />}>
                      항목 추가
                    </Button>
                  </Stack>
                </Box>
              )}
            </Stack>
          </ModalBody>
          <ModalFooter>
            <Button variant="dashOutline" onClick={() => { setManageDailyOpen(false); setEditingDaily(null); }}>
              닫기
            </Button>
          </ModalFooter>
        </ModalContent>
      </Modal>
    </Stack>
  );
}
