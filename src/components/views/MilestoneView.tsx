import {
  Box,
  Button,
  Collapse,
  Flex,
  FormControl,
  FormLabel,
  IconButton,
  Input,
  Modal,
  ModalBody,
  ModalCloseButton,
  ModalContent,
  ModalFooter,
  ModalHeader,
  ModalOverlay,
  Stack,
  Text,
} from '@chakra-ui/react';
import { ChevronDown, Pencil, Plus, Trash2 } from 'lucide-react';
import { useEffect, useRef, useState, type FormEvent } from 'react';
import type { FilterId } from '../../../shared/constants';
import {
  computeAssetsSummary,
  countDone,
  formatMan,
  passesFilter,
  pctOf,
} from '../../../shared/calculations';
import type {
  AssetLine,
  DashboardState,
  GoalA,
  GoalStat,
  MutationAction,
  TaskItem,
  Trunk,
} from '../../../shared/types';
import { GridCard, GridSectionHeader, ModularCell, ModularGrid, ProgressBar } from '../layout/GridPrimitives';
import { CheckRow } from '../shared/CheckRow';
import { FilterBar } from '../shared/FilterBar';
import { GoalAccordionCard } from '../shared/GoalAccordionCard';
import { TaskEditorModal } from '../shared/TaskEditorModal';

interface MilestoneViewProps {
  state: DashboardState;
  todayStr: string;
  filter: FilterId;
  stats: GoalStat[];
  openMap: Record<string, boolean>;
  onFilterChange: (f: FilterId) => void;
  onToggleAccordion: (key: string, forceOpen?: boolean) => void;
  onMutate: (action: MutationAction, opts?: { silent?: boolean; successToast?: string }) => Promise<boolean>;
}

function RevenueCard({
  revenue,
  target,
  onSaveRevenue,
}: {
  revenue: number;
  target: number;
  onSaveRevenue: (val: number) => void;
}) {
  const [valStr, setValStr] = useState(revenue ? String(revenue) : '');
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    setValStr(revenue ? String(revenue) : '');
  }, [revenue]);

  const numeric = Math.max(0, Number(valStr) || 0);
  const pct = target > 0 ? Math.min(100, Math.round((numeric / target) * 100)) : 0;

  const handleChange = (raw: string) => {
    setValStr(raw);
    if (timerRef.current) clearTimeout(timerRef.current);
    timerRef.current = setTimeout(() => {
      onSaveRevenue(Math.max(0, Math.round(Number(raw) || 0)));
    }, 450);
  };

  return (
    <GridCard subtle mb={3}>
      <Text fontSize="13.5px" fontWeight="700" mb={2.5}>
        현재 매출
      </Text>
      <Flex align="center" gap={2.5}>
        <Input
          type="number"
          inputMode="numeric"
          min={0}
          step={100}
          value={valStr}
          onChange={(e) => handleChange(e.target.value)}
          onBlur={() => {
            if (timerRef.current) clearTimeout(timerRef.current);
            onSaveRevenue(Math.max(0, Math.round(Number(valStr) || 0)));
          }}
          placeholder="0"
          aria-label="현재 매출(만 원)"
        />
        <Text color="dash.muted" fontSize="14px" whiteSpace="nowrap" fontWeight="600">
          만 원
        </Text>
      </Flex>
      <Flex align="center" justify="space-between" mt={2.5} mb={1.5}>
        <Text fontWeight="700" fontSize="14px">
          {formatMan(numeric)} / {formatMan(target)}
        </Text>
        <Text fontWeight="700" fontSize="14px">
          {pct}%
        </Text>
      </Flex>
      <ProgressBar value={pct} size="lg" tone={pct >= 100 ? 'ok' : 'accent'} />
    </GridCard>
  );
}

function AssetsSummaryCard({
  assets,
  onEditAssets,
}: {
  assets: DashboardState['assets'];
  onEditAssets: () => void;
}) {
  const summary = computeAssetsSummary(assets);

  return (
    <GridCard subtle mb={3}>
      <GridSectionHeader
        title="기본 자산 요약"
        mb={2}
        right={
          <Button size="xs" variant="dashOutline" h="26px" px={2.5} leftIcon={<Pencil size={12} />} onClick={onEditAssets}>
            편집
          </Button>
        }
      />
      <Stack spacing={1}>
        {assets.existing.map((line) => (
          <Flex key={line.id} justify="space-between" fontSize="13.5px" py={0.5}>
            <Text color="dash.muted">{line.label}</Text>
            <Text>{formatMan(line.value)}</Text>
          </Flex>
        ))}
        <Flex justify="space-between" fontSize="13.5px" fontWeight="700" borderTopWidth="1px" borderColor="dash.border" pt={2} mt={1}>
          <Text>기존 자산</Text>
          <Text>{formatMan(summary.existingTotal)}</Text>
        </Flex>
        {assets.retirement.map((line) => (
          <Flex key={line.id} justify="space-between" fontSize="13.5px" py={0.5}>
            <Text color="dash.muted">{line.label}</Text>
            <Text>{formatMan(line.value)}</Text>
          </Flex>
        ))}
        <Flex justify="space-between" fontSize="13.5px" fontWeight="700" borderTopWidth="1px" borderColor="dash.border" pt={2} mt={1}>
          <Text>현재 합계</Text>
          <Text>{formatMan(summary.currentTotal)}</Text>
        </Flex>
        <Flex justify="space-between" fontSize="13.5px" py={0.5}>
          <Text color="dash.muted">목표</Text>
          <Text>{formatMan(summary.goal)}</Text>
        </Flex>
        <Flex justify="space-between" fontSize="13.5px" py={0.5} gap={2}>
          <Text color="dash.muted">
            목표 갭{' '}
            {assets.gapNote && (
              <Text as="span" fontSize="12px">
                {assets.gapNote}
              </Text>
            )}
          </Text>
          <Text fontWeight="700" flexShrink={0}>
            {formatMan(summary.gap)}
          </Text>
        </Flex>
      </Stack>
    </GridCard>
  );
}

function TrunkBlock({
  goalId,
  trunk,
  todayStr,
  filter,
  isOpen,
  onToggleOpen,
  onMutate,
  onEditTrunk,
  onEditTask,
}: {
  goalId: string;
  trunk: Trunk;
  todayStr: string;
  filter: FilterId;
  isOpen: boolean;
  onToggleOpen: () => void;
  onMutate: (action: MutationAction, opts?: { successToast?: string }) => Promise<boolean>;
  onEditTrunk: () => void;
  onEditTask: (task: TaskItem) => void;
}) {
  const [title, setTitle] = useState('');
  const [due, setDue] = useState('');

  const done = countDone(trunk.tasks);
  const pct = pctOf(done, trunk.tasks.length);
  const visibleTasks = trunk.tasks.filter((t) => passesFilter(t.done, filter));

  const handleAddTask = async (e: FormEvent) => {
    e.preventDefault();
    if (!title.trim()) return;
    const ok = await onMutate({
      type: 'task.add',
      payload: { trunkId: trunk.id, title: title.trim(), due },
    });
    if (ok) {
      setTitle('');
      setDue('');
    }
  };

  return (
    <Box borderWidth="1px" borderColor="dash.border" borderRadius="12px" bg="dash.canvas" mt={2.5} overflow="hidden">
      <Flex align="center" gap={2} p={3} cursor="pointer" onClick={onToggleOpen}>
        <Box flex={1} minW={0}>
          <Text fontWeight="700" fontSize="14px" color="dash.ink">
            {trunk.title}
          </Text>
          <Text fontSize="12px" color="dash.muted">
            {trunk.range ? `${trunk.range} · ` : ''}
            {done}/{trunk.tasks.length}
          </Text>
        </Box>

        <IconButton
          aria-label="트렁크 수정"
          size="xs"
          variant="ghost"
          color="dash.muted"
          icon={<Pencil size={13} />}
          onClick={(e) => {
            e.stopPropagation();
            onEditTrunk();
          }}
        />
        <IconButton
          aria-label="트렁크 삭제"
          size="xs"
          variant="ghost"
          color="dash.muted"
          _hover={{ color: 'dash.bad', bg: 'dash.badSoft' }}
          icon={<Trash2 size={13} />}
          onClick={(e) => {
            e.stopPropagation();
            void onMutate({ type: 'trunk.delete', payload: { goalId, trunkId: trunk.id } });
          }}
        />

        <Text fontWeight="700" fontSize="12.5px" color="dash.ink">
          {pct}%
        </Text>
        <Box color="dash.muted" transition="transform 0.2s" transform={isOpen ? 'rotate(180deg)' : 'rotate(0deg)'}>
          <ChevronDown size={16} />
        </Box>
      </Flex>

      <Collapse in={isOpen} animateOpacity>
        <Box px={3} pb={3}>
          {visibleTasks.length === 0 ? (
            <Text py={3} textAlign="center" fontSize="13px" color="dash.muted">
              표시할 항목이 없어요
            </Text>
          ) : (
            visibleTasks.map((task, idx) => (
              <CheckRow
                key={task.id}
                title={task.title}
                due={task.due}
                todayStr={todayStr}
                done={task.done}
                isFirst={idx === 0}
                onToggle={() => void onMutate({ type: 'task.toggle', payload: { id: task.id } })}
                onEdit={() => onEditTask(task)}
                onDelete={() => void onMutate({ type: 'task.delete', payload: { id: task.id } })}
              />
            ))
          )}

          <Flex as="form" onSubmit={handleAddTask} gap={2} mt={2.5} flexWrap={{ base: 'wrap', sm: 'nowrap' }}>
            <Input
              placeholder="세부 태스크 추가"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              flex={{ base: '1 1 100%', sm: '1 1 auto' }}
              minW={0}
              size="sm"
              h="38px"
              required
            />
            <Input
              type="date"
              value={due}
              onChange={(e) => setDue(e.target.value)}
              flex={{ base: '1 1 0', sm: '0 0 146px' }}
              minW={0}
              size="sm"
              h="38px"
              aria-label="마감일"
            />
            <IconButton
              type="submit"
              aria-label="태스크 추가"
              variant="dashOutline"
              h="38px"
              minW="38px"
              flexShrink={0}
              icon={<Plus size={15} />}
            />
          </Flex>
        </Box>
      </Collapse>
    </Box>
  );
}

export function MilestoneView({
  state,
  todayStr,
  filter,
  stats,
  openMap,
  onFilterChange,
  onToggleAccordion,
  onMutate,
}: MilestoneViewProps) {
  const [editingGoal, setEditingGoal] = useState<GoalA | null>(null);
  const [editingTrunk, setEditingTrunk] = useState<{ goalId: string; trunk?: Trunk } | null>(null);
  const [trunkTitle, setTrunkTitle] = useState('');
  const [trunkRange, setTrunkRange] = useState('');
  const [editingTask, setEditingTask] = useState<TaskItem | null>(null);

  // Assets modal state
  const [assetsOpen, setAssetsOpen] = useState(false);
  const [assetGoal, setAssetGoal] = useState(String(state.assets.goal));
  const [assetGapNote, setAssetGapNote] = useState(state.assets.gapNote);
  const [newLineGroup, setNewLineGroup] = useState<'existing' | 'retirement'>('existing');
  const [newLineLabel, setNewLineLabel] = useState('');
  const [newLineValue, setNewLineValue] = useState('');
  const [editingLine, setEditingLine] = useState<{ group: 'existing' | 'retirement'; line: AssetLine } | null>(null);

  const openAssetsModal = () => {
    setAssetGoal(String(state.assets.goal));
    setAssetGapNote(state.assets.gapNote);
    setEditingLine(null);
    setAssetsOpen(true);
  };

  const openTrunkModal = (goalId: string, trunk?: Trunk) => {
    setEditingTrunk({ goalId, trunk });
    setTrunkTitle(trunk?.title || '');
    setTrunkRange(trunk?.range || '');
  };

  const handleGoalSave = async (e: FormEvent) => {
    e.preventDefault();
    if (!editingGoal) return;
    const ok = await onMutate(
      {
        type: 'goalA.update',
        payload: {
          id: editingGoal.id,
          title: editingGoal.title,
          sub: editingGoal.sub,
          shortName: editingGoal.shortName,
          revenueTarget: editingGoal.revenueTarget,
        },
      },
      { successToast: '목표 정보를 저장했어요' }
    );
    if (ok) setEditingGoal(null);
  };

  const handleTrunkSave = async (e: FormEvent) => {
    e.preventDefault();
    if (!editingTrunk || !trunkTitle.trim()) return;
    const ok = editingTrunk.trunk
      ? await onMutate({
          type: 'trunk.update',
          payload: {
            goalId: editingTrunk.goalId,
            trunkId: editingTrunk.trunk.id,
            title: trunkTitle.trim(),
            range: trunkRange.trim(),
          },
        })
      : await onMutate({
          type: 'trunk.add',
          payload: {
            goalId: editingTrunk.goalId,
            title: trunkTitle.trim(),
            range: trunkRange.trim(),
          },
        });
    if (ok) setEditingTrunk(null);
  };

  return (
    <Stack spacing={3}>
      <FilterBar value={filter} onChange={onFilterChange} />

      <ModularGrid>
        {state.goalsA.map((goal, idx) => {
          const stat = stats[idx] || { pct: 0 };
          const key = `goal:${goal.id}`;
          return (
            <ModularCell key={goal.id} colSpan={{ base: 4, md: 4, lg: 6 }}>
              <GoalAccordionCard
                no={goal.no}
                title={goal.title}
                subtitle={goal.sub}
                pct={stat.pct}
                isOpen={Boolean(openMap[key])}
                onToggle={() => onToggleAccordion(key)}
                onEditMeta={() => setEditingGoal({ ...goal })}
              >
                {goal.no === 1 && (
                  <RevenueCard
                    revenue={state.revenue}
                    target={goal.revenueTarget || 20000}
                    onSaveRevenue={(value) =>
                      void onMutate({ type: 'revenue.set', payload: { value } }, { silent: true })
                    }
                  />
                )}
                {goal.no === 3 && (
                  <AssetsSummaryCard assets={state.assets} onEditAssets={openAssetsModal} />
                )}

                {goal.trunks.map((trunk) => {
                  const tKey = `trunk:${trunk.id}`;
                  return (
                    <TrunkBlock
                      key={trunk.id}
                      goalId={goal.id}
                      trunk={trunk}
                      todayStr={todayStr}
                      filter={filter}
                      isOpen={Boolean(openMap[tKey])}
                      onToggleOpen={() => onToggleAccordion(tKey)}
                      onMutate={onMutate}
                      onEditTrunk={() => openTrunkModal(goal.id, trunk)}
                      onEditTask={(t) => setEditingTask(t)}
                    />
                  );
                })}

                <Button
                  mt={3}
                  w="full"
                  size="sm"
                  h="36px"
                  variant="dashOutline"
                  leftIcon={<Plus size={14} />}
                  onClick={() => openTrunkModal(goal.id)}
                >
                  트렁크 추가
                </Button>
              </GoalAccordionCard>
            </ModularCell>
          );
        })}
      </ModularGrid>

      {/* Edit Goal Metadata Modal */}
      <Modal isOpen={Boolean(editingGoal)} onClose={() => setEditingGoal(null)} isCentered>
        <ModalOverlay />
        <ModalContent as="form" onSubmit={handleGoalSave}>
          <ModalHeader fontSize="16px">목표 정보 편집</ModalHeader>
          <ModalCloseButton />
          <ModalBody>
            {editingGoal && (
              <Stack spacing={3}>
                <FormControl isRequired>
                  <FormLabel fontSize="12.5px" color="dash.muted">목표 제목</FormLabel>
                  <Input
                    value={editingGoal.title}
                    onChange={(e) => setEditingGoal({ ...editingGoal, title: e.target.value })}
                  />
                </FormControl>
                <FormControl>
                  <FormLabel fontSize="12.5px" color="dash.muted">부제목</FormLabel>
                  <Input
                    value={editingGoal.sub}
                    onChange={(e) => setEditingGoal({ ...editingGoal, sub: e.target.value })}
                  />
                </FormControl>
                <FormControl>
                  <FormLabel fontSize="12.5px" color="dash.muted">요약 짧은 이름 (헤더 표시)</FormLabel>
                  <Input
                    value={editingGoal.shortName}
                    onChange={(e) => setEditingGoal({ ...editingGoal, shortName: e.target.value })}
                  />
                </FormControl>
                {editingGoal.no === 1 && (
                  <FormControl>
                    <FormLabel fontSize="12.5px" color="dash.muted">매출 목표 (만 원)</FormLabel>
                    <Input
                      type="number"
                      value={editingGoal.revenueTarget ?? 20000}
                      onChange={(e) =>
                        setEditingGoal({ ...editingGoal, revenueTarget: Number(e.target.value) || 0 })
                      }
                    />
                  </FormControl>
                )}
              </Stack>
            )}
          </ModalBody>
          <ModalFooter gap={2}>
            <Button variant="dashOutline" onClick={() => setEditingGoal(null)}>취소</Button>
            <Button type="submit" variant="dashPrimary">저장</Button>
          </ModalFooter>
        </ModalContent>
      </Modal>

      {/* Add/Edit Trunk Modal */}
      <Modal isOpen={Boolean(editingTrunk)} onClose={() => setEditingTrunk(null)} isCentered>
        <ModalOverlay />
        <ModalContent as="form" onSubmit={handleTrunkSave}>
          <ModalHeader fontSize="16px">
            {editingTrunk?.trunk ? '트렁크 수정' : '새 트렁크 추가'}
          </ModalHeader>
          <ModalCloseButton />
          <ModalBody>
            <Stack spacing={3}>
              <FormControl isRequired>
                <FormLabel fontSize="12.5px" color="dash.muted">트렁크 제목</FormLabel>
                <Input
                  value={trunkTitle}
                  onChange={(e) => setTrunkTitle(e.target.value)}
                  placeholder="예: 트렁크 5 · 확장"
                  autoFocus
                />
              </FormControl>
              <FormControl>
                <FormLabel fontSize="12.5px" color="dash.muted">기간 메모</FormLabel>
                <Input
                  value={trunkRange}
                  onChange={(e) => setTrunkRange(e.target.value)}
                  placeholder="예: 2027.06.01 ~ 2027.08.01"
                />
              </FormControl>
            </Stack>
          </ModalBody>
          <ModalFooter gap={2}>
            <Button variant="dashOutline" onClick={() => setEditingTrunk(null)}>취소</Button>
            <Button type="submit" variant="dashPrimary">저장</Button>
          </ModalFooter>
        </ModalContent>
      </Modal>

      {/* Edit Task Modal */}
      <TaskEditorModal
        isOpen={Boolean(editingTask)}
        modalTitle="태스크 수정"
        initialTitle={editingTask?.title || ''}
        initialDue={editingTask?.due || ''}
        onClose={() => setEditingTask(null)}
        onSave={async (title, due) => {
          if (!editingTask) return;
          await onMutate({ type: 'task.update', payload: { id: editingTask.id, title, due } });
        }}
      />

      {/* Full Assets CRUD Modal */}
      <Modal isOpen={assetsOpen} onClose={() => setAssetsOpen(false)} size="lg" isCentered>
        <ModalOverlay />
        <ModalContent>
          <ModalHeader fontSize="16px">기본 자산 요약 편집 (단위: 만 원)</ModalHeader>
          <ModalCloseButton />
          <ModalBody>
            <Stack spacing={4}>
              {/* Goal & gapNote */}
              <Box p={3.5} borderRadius="12px" bg="dash.canvas" borderWidth="1px" borderColor="dash.border">
                <Stack spacing={2.5}>
                  <FormControl>
                    <FormLabel fontSize="12px" color="dash.muted">목표 자산 (만 원)</FormLabel>
                    <Input type="number" value={assetGoal} onChange={(e) => setAssetGoal(e.target.value)} />
                  </FormControl>
                  <FormControl>
                    <FormLabel fontSize="12px" color="dash.muted">목표 갭 계산 메모</FormLabel>
                    <Input value={assetGapNote} onChange={(e) => setAssetGapNote(e.target.value)} />
                  </FormControl>
                  <Button
                    size="sm"
                    variant="dashPrimary"
                    alignSelf="flex-end"
                    onClick={() =>
                      void onMutate(
                        {
                          type: 'assets.updateMeta',
                          payload: { goal: Number(assetGoal) || 0, gapNote: assetGapNote },
                        },
                        { successToast: '목표 자산 설정을 저장했어요' }
                      )
                    }
                  >
                    목표·메모 저장
                  </Button>
                </Stack>
              </Box>

              {/* Existing & Retirement Lists */}
              {(['existing', 'retirement'] as const).map((group) => (
                <Box key={group}>
                  <Text fontSize="13px" fontWeight="700" mb={1.5}>
                    {group === 'existing' ? '기존 자산 항목' : '은퇴금 / 추가 자산 항목'}
                  </Text>
                  {state.assets[group].map((line, i) => (
                    <Flex
                      key={line.id}
                      align="center"
                      gap={2}
                      py={2}
                      borderTopWidth={i === 0 ? '0' : '1px'}
                      borderColor="dash.border"
                    >
                      <Text flex={1} fontSize="13.5px">{line.label}</Text>
                      <Text fontWeight="700" fontSize="13.5px">{formatMan(line.value)}</Text>
                      <IconButton
                        aria-label="수정"
                        size="xs"
                        variant="ghost"
                        icon={<Pencil size={13} />}
                        onClick={() => setEditingLine({ group, line: { ...line } })}
                      />
                      <IconButton
                        aria-label="삭제"
                        size="xs"
                        variant="ghost"
                        color="dash.bad"
                        icon={<Trash2 size={13} />}
                        onClick={() => void onMutate({ type: 'assets.deleteLine', payload: { group, id: line.id } })}
                      />
                    </Flex>
                  ))}
                </Box>
              ))}

              {/* Edit Line OR Add Line */}
              {editingLine ? (
                <Box p={3.5} borderRadius="12px" bg="dash.canvas" borderWidth="1px" borderColor="dash.accent">
                  <Text fontSize="13px" fontWeight="700" mb={2}>항목 수정</Text>
                  <Flex gap={2} flexWrap="wrap">
                    <Input
                      flex={1}
                      value={editingLine.line.label}
                      onChange={(e) =>
                        setEditingLine({
                          ...editingLine,
                          line: { ...editingLine.line, label: e.target.value },
                        })
                      }
                    />
                    <Input
                      w="130px"
                      type="number"
                      value={editingLine.line.value}
                      onChange={(e) =>
                        setEditingLine({
                          ...editingLine,
                          line: { ...editingLine.line, value: Number(e.target.value) || 0 },
                        })
                      }
                    />
                    <Button
                      size="sm"
                      variant="dashPrimary"
                      onClick={async () => {
                        const ok = await onMutate({
                          type: 'assets.updateLine',
                          payload: {
                            group: editingLine.group,
                            id: editingLine.line.id,
                            label: editingLine.line.label,
                            value: editingLine.line.value,
                          },
                        });
                        if (ok) setEditingLine(null);
                      }}
                    >
                      저장
                    </Button>
                    <Button size="sm" variant="dashOutline" onClick={() => setEditingLine(null)}>취소</Button>
                  </Flex>
                </Box>
              ) : (
                <Box p={3.5} borderRadius="12px" bg="dash.canvas" borderWidth="1px" borderColor="dash.border">
                  <Text fontSize="13px" fontWeight="700" mb={2}>새 자산 항목 추가</Text>
                  <Stack spacing={2}>
                    <Flex gap={2}>
                      <Button
                        size="xs"
                        variant={newLineGroup === 'existing' ? 'dashPrimary' : 'dashOutline'}
                        onClick={() => setNewLineGroup('existing')}
                      >
                        기존 자산
                      </Button>
                      <Button
                        size="xs"
                        variant={newLineGroup === 'retirement' ? 'dashPrimary' : 'dashOutline'}
                        onClick={() => setNewLineGroup('retirement')}
                      >
                        은퇴금/추가
                      </Button>
                    </Flex>
                    <Flex gap={2}>
                      <Input
                        placeholder="항목명 (예: 예금)"
                        value={newLineLabel}
                        onChange={(e) => setNewLineLabel(e.target.value)}
                      />
                      <Input
                        w="130px"
                        type="number"
                        placeholder="만 원"
                        value={newLineValue}
                        onChange={(e) => setNewLineValue(e.target.value)}
                      />
                      <Button
                        variant="dashPrimary"
                        onClick={async () => {
                          if (!newLineLabel.trim()) return;
                          const ok = await onMutate({
                            type: 'assets.addLine',
                            payload: {
                              group: newLineGroup,
                              label: newLineLabel.trim(),
                              value: Number(newLineValue) || 0,
                            },
                          });
                          if (ok) {
                            setNewLineLabel('');
                            setNewLineValue('');
                          }
                        }}
                      >
                        추가
                      </Button>
                    </Flex>
                  </Stack>
                </Box>
              )}
            </Stack>
          </ModalBody>
          <ModalFooter>
            <Button variant="dashOutline" onClick={() => setAssetsOpen(false)}>닫기</Button>
          </ModalFooter>
        </ModalContent>
      </Modal>
    </Stack>
  );
}
