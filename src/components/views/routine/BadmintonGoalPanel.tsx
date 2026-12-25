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
import { Plus, Settings2, Trash2 } from 'lucide-react';
import { useState, type FormEvent } from 'react';
import type { FilterId } from '../../../../shared/constants';
import {
  computeBadmintonSummary,
  formatMmDd,
  getWeekNo,
  passesFilter,
} from '../../../../shared/calculations';
import type { DashboardState, MutationAction, TaskItem } from '../../../../shared/types';
import { GridCard, GridSectionHeader, ProgressBar, StatusChip } from '../../layout/GridPrimitives';
import { CheckRow } from '../../shared/CheckRow';
import { TaskEditorModal } from '../../shared/TaskEditorModal';

interface BadmintonGoalPanelProps {
  state: DashboardState;
  todayStr: string;
  filter: FilterId;
  onMutate: (action: MutationAction, opts?: { successToast?: string }) => Promise<boolean>;
}

export function BadmintonGoalPanel({ state, todayStr, filter, onMutate }: BadmintonGoalPanelProps) {
  const B = state.badminton;
  const summary = computeBadmintonSummary(B);
  const wnow = getWeekNo(todayStr, state.meta.start, state.meta.weeks);

  const [newMilTitle, setNewMilTitle] = useState('');
  const [newMilDue, setNewMilDue] = useState('');
  const [editingMil, setEditingMil] = useState<TaskItem | null>(null);

  const [focusText, setFocusText] = useState('');
  const [noteDate, setNoteDate] = useState(todayStr);
  const [noteCause, setNoteCause] = useState(B.causes[0] || '');
  const [noteMemo, setNoteMemo] = useState('');

  const [configOpen, setConfigOpen] = useState(false);
  const [targetRateInput, setTargetRateInput] = useState(String(B.targetRate));
  const [scheduleNoteInput, setScheduleNoteInput] = useState(B.scheduleNote);
  const [newCauseInput, setNewCauseInput] = useState('');

  const visibleMilestones = B.milestones.filter((m) => passesFilter(m.done, filter));
  const sortedNotes = [...B.notes].sort((a, b) => (a.date < b.date ? 1 : -1));
  const reversedFocus = [...B.focus].reverse();

  const handleAddMilestone = async (e: FormEvent) => {
    e.preventDefault();
    if (!newMilTitle.trim()) return;
    const ok = await onMutate({
      type: 'badminton.addMilestone',
      payload: { title: newMilTitle.trim(), due: newMilDue },
    });
    if (ok) {
      setNewMilTitle('');
      setNewMilDue('');
    }
  };

  const handleAddFocus = async (e: FormEvent) => {
    e.preventDefault();
    if (!focusText.trim()) return;
    const ok = await onMutate({
      type: 'badminton.addFocus',
      payload: { week: wnow, text: focusText.trim() },
    });
    if (ok) setFocusText('');
  };

  const handleAddNote = async (e: FormEvent) => {
    e.preventDefault();
    const ok = await onMutate({
      type: 'badminton.addNote',
      payload: {
        date: noteDate || todayStr,
        cause: noteCause || B.causes[0] || '기타',
        memo: noteMemo.trim(),
      },
    });
    if (ok) setNoteMemo('');
  };

  return (
    <Stack spacing={2.5}>
      {/* Milestones */}
      <GridCard subtle>
        <GridSectionHeader
          title="마일스톤"
          subtitle={B.scheduleNote}
          mb={2}
          right={
            <IconButton
              aria-label="배드민턴 기준 설정"
              size="xs"
              variant="dashOutline"
              h="26px"
              minW="26px"
              icon={<Settings2 size={13} />}
              onClick={() => {
                setTargetRateInput(String(B.targetRate));
                setScheduleNoteInput(B.scheduleNote);
                setConfigOpen(true);
              }}
            />
          }
        />
        {visibleMilestones.length === 0 ? (
          <Text py={3} textAlign="center" fontSize="13px" color="dash.muted">
            표시할 항목이 없어요
          </Text>
        ) : (
          visibleMilestones.map((m, idx) => (
            <CheckRow
              key={m.id}
              title={m.title}
              due={m.due}
              todayStr={todayStr}
              done={m.done}
              isFirst={idx === 0}
              onToggle={() => void onMutate({ type: 'task.toggle', payload: { id: m.id } })}
              onEdit={() => setEditingMil(m)}
              onDelete={() => void onMutate({ type: 'badminton.deleteMilestone', payload: { id: m.id } })}
            />
          ))
        )}
        <Flex as="form" onSubmit={handleAddMilestone} gap={2} mt={2.5} flexWrap={{ base: 'wrap', sm: 'nowrap' }}>
          <Input
            placeholder="마일스톤 추가"
            value={newMilTitle}
            onChange={(e) => setNewMilTitle(e.target.value)}
            flex={{ base: '1 1 100%', sm: '1 1 auto' }}
            minW={0}
            size="sm"
            h="38px"
            required
          />
          <Input
            type="date"
            value={newMilDue}
            onChange={(e) => setNewMilDue(e.target.value)}
            flex={{ base: '1 1 0', sm: '0 0 146px' }}
            minW={0}
            size="sm"
            h="38px"
          />
          <IconButton type="submit" aria-label="마일스톤 추가" variant="dashOutline" h="38px" minW="38px" flexShrink={0} icon={<Plus size={15} />} />
        </Flex>
      </GridCard>

      {/* Weekly Focus Rate */}
      <GridCard subtle>
        <GridSectionHeader title="주간 집중 과제 성공률" mb={2} />
        <Flex align="center" gap={2.5} mb={2} flexWrap="wrap">
          <Text fontSize="22px" fontWeight="800">{summary.focusRate}%</Text>
          <Text fontSize="12.5px" color="dash.muted">
            목표 {B.targetRate}% · {summary.focusOkCount}/{summary.focusTotal}
          </Text>
          <Box flex={1} />
          <StatusChip tone={summary.focusTotal > 0 && summary.focusRate >= B.targetRate ? 'accent' : 'neutral'}>
            {summary.focusTotal === 0
              ? '기록 없음'
              : summary.focusRate >= B.targetRate
                ? '목표 달성'
                : `${B.targetRate}%까지 ${B.targetRate - summary.focusRate}%p`}
          </StatusChip>
        </Flex>
        <Box mb={2.5}>
          <ProgressBar value={summary.focusRate} tone={summary.focusRate >= B.targetRate ? 'ok' : 'accent'} />
        </Box>

        {reversedFocus.map((f, idx) => (
          <CheckRow
            key={f.id}
            prefixBadge={`W${f.week}`}
            title={f.text}
            done={f.ok}
            isFirst={idx === 0}
            onToggle={() => void onMutate({ type: 'badminton.toggleFocus', payload: { id: f.id } })}
            onDelete={() => void onMutate({ type: 'badminton.deleteFocus', payload: { id: f.id } })}
          />
        ))}

        <Flex as="form" onSubmit={handleAddFocus} gap={2} mt={2.5}>
          <Input
            placeholder="이번 주 집중 과제 (예: 서브 리턴 낮게)"
            value={focusText}
            onChange={(e) => setFocusText(e.target.value)}
            flex={1}
            size="sm"
            h="38px"
            required
          />
          <IconButton type="submit" aria-label="집중 과제 추가" variant="dashOutline" h="38px" minW="38px" icon={<Plus size={15} />} />
        </Flex>
      </GridCard>

      {/* Error Notes */}
      <GridCard subtle>
        <GridSectionHeader title="오답노트" subtitle="실점 원인 1개" mb={2.5} />
        <Grid as="form" onSubmit={handleAddNote} templateColumns={{ base: '1fr', sm: 'repeat(2, minmax(0, 1fr))' }} gap={2}>
          <FormControl minW={0}>
            <FormLabel fontSize="12px" color="dash.muted" mb={1}>날짜</FormLabel>
            <Input type="date" value={noteDate} onChange={(e) => setNoteDate(e.target.value)} />
          </FormControl>
          <FormControl minW={0}>
            <FormLabel fontSize="12px" color="dash.muted" mb={1}>실점 원인</FormLabel>
            <Select value={noteCause || B.causes[0] || ''} onChange={(e) => setNoteCause(e.target.value)}>
              {B.causes.map((c) => (
                <option key={c} value={c}>{c}</option>
              ))}
            </Select>
          </FormControl>
          <Input
            gridColumn="1 / -1"
            placeholder="메모 (선택) 예: 백핸드 리턴 늦음"
            value={noteMemo}
            onChange={(e) => setNoteMemo(e.target.value)}
          />
          <Button type="submit" gridColumn="1 / -1" variant="dashPrimary" size="sm" h="38px" leftIcon={<Plus size={15} />}>
            오답노트 추가
          </Button>
        </Grid>

        {/* Cause Breakdown */}
        <Stack spacing={2} my={3.5}>
          {B.causes.map((c) => {
            const cnt = summary.causeCounts[c] || 0;
            return (
              <Box key={c}>
                <Flex justify="space-between" fontSize="12px" color="dash.muted" mb={1}>
                  <Text>{c}</Text>
                  <Text color="dash.ink" fontWeight="700">{cnt}</Text>
                </Flex>
                <ProgressBar value={Math.round((cnt / summary.maxCauseCount) * 100)} />
              </Box>
            );
          })}
        </Stack>

        {sortedNotes.length === 0 ? (
          <Text py={3} textAlign="center" fontSize="13px" color="dash.muted">
            오답노트가 비어 있어요
          </Text>
        ) : (
          sortedNotes.map((n, idx) => (
            <Box
              key={n.id}
              py={2.5}
              borderTopWidth={idx === 0 ? '0' : '1px'}
              borderColor="dash.border"
              fontSize="13.5px"
            >
              <Flex align="center" gap={2}>
                <Box px={1.5} py="1px" borderRadius="5px" bg="dash.subtle" fontSize="12px" fontWeight="700" color="dash.muted">
                  {formatMmDd(n.date)}
                </Box>
                <Text fontWeight="700" flex={1}>{n.cause}</Text>
                <IconButton
                  aria-label="삭제"
                  size="xs"
                  variant="ghost"
                  color="dash.muted"
                  _hover={{ bg: 'dash.badSoft', color: 'dash.bad' }}
                  icon={<Trash2 size={13} />}
                  onClick={() => void onMutate({ type: 'badminton.deleteNote', payload: { id: n.id } })}
                />
              </Flex>
              {n.memo && (
                <Text color="dash.muted" mt={0.5}>{n.memo}</Text>
              )}
            </Box>
          ))
        )}
      </GridCard>

      {/* Edit Milestone Modal */}
      <TaskEditorModal
        isOpen={Boolean(editingMil)}
        modalTitle="배드민턴 마일스톤 수정"
        initialTitle={editingMil?.title || ''}
        initialDue={editingMil?.due || ''}
        onClose={() => setEditingMil(null)}
        onSave={async (title, due) => {
          if (!editingMil) return;
          await onMutate({ type: 'badminton.updateMilestone', payload: { id: editingMil.id, title, due } });
        }}
      />

      {/* Config Causes & Target Rate Modal */}
      <Modal isOpen={configOpen} onClose={() => setConfigOpen(false)} isCentered>
        <ModalOverlay />
        <ModalContent>
          <ModalHeader fontSize="16px">배드민턴 설정 · 실점 원인 관리</ModalHeader>
          <ModalCloseButton />
          <ModalBody>
            <Stack spacing={4}>
              <Stack p={3} borderRadius="12px" bg="dash.canvas" borderWidth="1px" borderColor="dash.border" spacing={2.5}>
                <FormControl>
                  <FormLabel fontSize="12px" color="dash.muted">고정 훈련 일정 문구</FormLabel>
                  <Input value={scheduleNoteInput} onChange={(e) => setScheduleNoteInput(e.target.value)} />
                </FormControl>
                <FormControl>
                  <FormLabel fontSize="12px" color="dash.muted">집중 과제 목표 성공률 (%)</FormLabel>
                  <Input type="number" min={1} max={100} value={targetRateInput} onChange={(e) => setTargetRateInput(e.target.value)} />
                </FormControl>
                <Button
                  size="sm"
                  variant="dashPrimary"
                  alignSelf="flex-end"
                  onClick={() =>
                    void onMutate(
                      {
                        type: 'badminton.updateMeta',
                        payload: {
                          scheduleNote: scheduleNoteInput,
                          targetRate: Number(targetRateInput) || 70,
                        },
                      },
                      { successToast: '배드민턴 설정을 저장했어요' }
                    )
                  }
                >
                  저장
                </Button>
              </Stack>

              <Box>
                <Text fontSize="13px" fontWeight="700" mb={2}>실점 원인 목록</Text>
                {B.causes.map((c, idx) => (
                  <Flex key={c} align="center" justify="space-between" py={1.5} borderTopWidth={idx === 0 ? '0' : '1px'} borderColor="dash.border">
                    <Text fontSize="13.5px">{c}</Text>
                    <IconButton
                      aria-label="삭제"
                      size="xs"
                      variant="ghost"
                      color="dash.bad"
                      isDisabled={B.causes.length <= 1}
                      icon={<Trash2 size={13} />}
                      onClick={() => void onMutate({ type: 'badminton.deleteCause', payload: { cause: c } })}
                    />
                  </Flex>
                ))}
                <Flex gap={2} mt={2.5}>
                  <Input
                    placeholder="새 실점 원인 추가"
                    value={newCauseInput}
                    onChange={(e) => setNewCauseInput(e.target.value)}
                  />
                  <Button
                    variant="dashPrimary"
                    onClick={async () => {
                      if (!newCauseInput.trim()) return;
                      const ok = await onMutate({ type: 'badminton.addCause', payload: { cause: newCauseInput.trim() } });
                      if (ok) setNewCauseInput('');
                    }}
                  >
                    추가
                  </Button>
                </Flex>
              </Box>
            </Stack>
          </ModalBody>
          <ModalFooter>
            <Button variant="dashOutline" onClick={() => setConfigOpen(false)}>닫기</Button>
          </ModalFooter>
        </ModalContent>
      </Modal>
    </Stack>
  );
}
