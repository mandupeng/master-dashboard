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
  Stack,
  Text,
  Textarea,
} from '@chakra-ui/react';
import { Mic, Pencil, Plus, Settings2, Trash2 } from 'lucide-react';
import { useEffect, useRef, useState, type FormEvent } from 'react';
import type { FilterId } from '../../../../shared/constants';
import {
  formatMmDd,
  getPhaseOfWeek,
  getWeekNo,
  getWeekRange,
  passesFilter,
} from '../../../../shared/calculations';
import type { DashboardState, EnglishPhase, MutationAction, QaItem } from '../../../../shared/types';
import { GridCard, GridSectionHeader, StatusChip } from '../../layout/GridPrimitives';

interface EnglishGoalPanelProps {
  state: DashboardState;
  todayStr: string;
  filter: FilterId;
  onMutate: (action: MutationAction, opts?: { silent?: boolean; successToast?: string }) => Promise<boolean>;
}

export function EnglishGoalPanel({ state, todayStr, filter, onMutate }: EnglishGoalPanelProps) {
  const E = state.english;
  const wnow = getWeekNo(todayStr, state.meta.start, state.meta.weeks);
  const currentPhase = getPhaseOfWeek(wnow, state.meta.start, E.phases);

  const [framework, setFramework] = useState(E.framework);
  const [fwSaved, setFwSaved] = useState(true);
  const fwTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const [qaQ, setQaQ] = useState('');
  const [qaA, setQaA] = useState('');
  const [editingQa, setEditingQa] = useState<QaItem | null>(null);

  const [phasesOpen, setPhasesOpen] = useState(false);
  const [targetNoteInput, setTargetNoteInput] = useState(E.targetNote);
  const [editingPhase, setEditingPhase] = useState<EnglishPhase | null>(null);
  const [newPhLabel, setNewPhLabel] = useState('');
  const [newPhRule, setNewPhRule] = useState('');
  const [newPhUntil, setNewPhUntil] = useState('');

  useEffect(() => {
    setFramework(E.framework);
  }, [E.framework]);

  useEffect(() => {
    setTargetNoteInput(E.targetNote);
  }, [E.targetNote]);

  const handleFrameworkChange = (val: string) => {
    setFramework(val);
    setFwSaved(false);
    if (fwTimerRef.current) clearTimeout(fwTimerRef.current);
    fwTimerRef.current = setTimeout(async () => {
      await onMutate({ type: 'english.setFramework', payload: { framework: val } }, { silent: true });
      setFwSaved(true);
    }, 500);
  };

  const handleQaAdd = async (e: FormEvent) => {
    e.preventDefault();
    if (!qaQ.trim() || !qaA.trim()) return;
    const ok = await onMutate({ type: 'english.addQa', payload: { q: qaQ.trim(), a: qaA.trim() } });
    if (ok) {
      setQaQ('');
      setQaA('');
    }
  };

  const handleQaSave = async (e: FormEvent) => {
    e.preventDefault();
    if (!editingQa || !editingQa.q.trim() || !editingQa.a.trim()) return;
    const ok = await onMutate({
      type: 'english.updateQa',
      payload: { id: editingQa.id, q: editingQa.q.trim(), a: editingQa.a.trim() },
    });
    if (ok) setEditingQa(null);
  };

  const recCount = Object.values(E.weeks).filter((w) => w?.rec).length;
  const oCount = Object.values(E.weeks).filter((w) => w?.res === 'O').length;

  const weekRows = [];
  for (let n = 1; n <= state.meta.weeks; n += 1) {
    const r = E.weeks[String(n)] || { rec: false, res: null };
    if (!passesFilter(r.res === 'O', filter)) continue;
    const [ws, we] = getWeekRange(n, state.meta.start);
    const ph = getPhaseOfWeek(n, state.meta.start, E.phases);
    weekRows.push({ n, r, ws, we, ph });
  }

  return (
    <Stack spacing={2.5}>
      {/* Phases */}
      <GridCard subtle>
        <GridSectionHeader
          title="단계별 주간 테스트 기준"
          mb={2}
          right={
            <IconButton
              aria-label="단계 기준 편집"
              size="xs"
              variant="dashOutline"
              h="26px"
              minW="26px"
              icon={<Settings2 size={13} />}
              onClick={() => setPhasesOpen(true)}
            />
          }
        />
        <Stack spacing={1.5}>
          {E.phases.map((p) => (
            <Flex key={p.id} justify="space-between" gap={3} fontSize="13.5px" py={0.5}>
              <Text fontWeight="700" flexShrink={0}>{p.label}</Text>
              <Text color="dash.muted" textAlign="right">{p.rule}</Text>
            </Flex>
          ))}
        </Stack>
        {E.targetNote && (
          <Text fontSize="12px" color="dash.muted" mt={2}>
            {E.targetNote}
          </Text>
        )}
      </GridCard>

      {/* Presentation Framework */}
      <GridCard subtle>
        <GridSectionHeader
          title="① 비즈니스 발표 만능 프레임 노트"
          mb={2}
          right={
            <Text fontSize="11.5px" color={fwSaved ? 'dash.muted' : 'dash.accent'} fontWeight="600">
              {fwSaved ? '저장됨' : '저장 중…'}
            </Text>
          }
        />
        <Textarea
          minH="120px"
          value={framework}
          onChange={(e) => handleFrameworkChange(e.target.value)}
          onBlur={() => {
            if (!fwSaved) {
              if (fwTimerRef.current) clearTimeout(fwTimerRef.current);
              void onMutate({ type: 'english.setFramework', payload: { framework } }, { silent: true }).then(() =>
                setFwSaved(true)
              );
            }
          }}
          placeholder={'Opening → Context → Key points (3) → Example → Recap → Close\n자주 쓰는 연결 표현과 문장을 자유롭게 정리하세요'}
        />
        <Text fontSize="12px" color="dash.muted" mt={1.5}>
          입력하면 즉시 자동 저장돼요
        </Text>
      </GridCard>

      {/* Q&A Bank */}
      <GridCard subtle>
        <GridSectionHeader title="② Q&A 뱅크" subtitle={`(${E.qa.length}개)`} mb={2} />
        {E.qa.length === 0 ? (
          <Text py={3} textAlign="center" fontSize="13px" color="dash.muted">
            질문과 원어민 1문장을 추가해 보세요
          </Text>
        ) : (
          <Box>
            {E.qa.map((item, idx) => (
              <Box
                key={item.id}
                py={2.5}
                borderTopWidth={idx === 0 ? '0' : '1px'}
                borderColor="dash.border"
                fontSize="13.5px"
              >
                <Flex align="center" gap={2}>
                  <Text fontWeight="700" flex={1}>{item.q}</Text>
                  <IconButton
                    aria-label="수정"
                    size="xs"
                    variant="ghost"
                    icon={<Pencil size={13} />}
                    onClick={() => setEditingQa({ ...item })}
                  />
                  <IconButton
                    aria-label="삭제"
                    size="xs"
                    variant="ghost"
                    color="dash.muted"
                    _hover={{ bg: 'dash.badSoft', color: 'dash.bad' }}
                    icon={<Trash2 size={13} />}
                    onClick={() => void onMutate({ type: 'english.deleteQa', payload: { id: item.id } })}
                  />
                </Flex>
                <Text color="dash.muted" mt={0.5}>{item.a}</Text>
              </Box>
            ))}
          </Box>
        )}

        <Stack as="form" onSubmit={handleQaAdd} spacing={2} mt={3}>
          <Input
            placeholder="질문 (예: What is your biggest risk?)"
            value={qaQ}
            onChange={(e) => setQaQ(e.target.value)}
            required
          />
          <Input
            placeholder="원어민 1문장"
            value={qaA}
            onChange={(e) => setQaA(e.target.value)}
            required
          />
          <Button type="submit" variant="dashPrimary" size="sm" h="38px" leftIcon={<Plus size={15} />}>
            추가
          </Button>
        </Stack>
      </GridCard>

      {/* 32-week Recording & Test O/X */}
      <GridCard subtle>
        <GridSectionHeader title="③ 주간 녹음 체크리스트 & 테스트 O/X" mb={2} />
        <Flex gap={5} mb={2.5}>
          <Box>
            <Text fontSize="20px" fontWeight="800">{recCount}</Text>
            <Text fontSize="12px" color="dash.muted">녹음 완료</Text>
          </Box>
          <Box>
            <Text fontSize="20px" fontWeight="800">{oCount}/{state.meta.weeks}</Text>
            <Text fontSize="12px" color="dash.muted">테스트 O</Text>
          </Box>
        </Flex>

        <StatusChip tone="accent" mb={2.5} whiteSpace="normal">
          이번 주 W{wnow} · {currentPhase.label} · {currentPhase.rule}
        </StatusChip>

        <Box maxH="400px" overflowY="auto" pr={1}>
          {weekRows.length === 0 ? (
            <Text py={4} textAlign="center" fontSize="13px" color="dash.muted">
              표시할 항목이 없어요
            </Text>
          ) : (
            weekRows.map(({ n, r, ws, we, ph }, idx) => (
              <Grid
                key={n}
                templateColumns="38px minmax(0, 1fr) auto auto"
                gap={{ base: 1.5, sm: 2 }}
                alignItems="center"
                py={2}
                px={n === wnow ? 2 : 0.5}
                borderRadius={n === wnow ? '8px' : '0'}
                bg={n === wnow ? 'dash.accentSoft' : 'transparent'}
                borderTopWidth={idx === 0 ? '0' : '1px'}
                borderColor="dash.border"
              >
                <Text fontWeight="800" fontSize="13px">W{n}</Text>
                <Text fontSize="12px" color="dash.muted" minW={0}>
                  {formatMmDd(ws)}~{formatMmDd(we)} · {ph.label}
                </Text>
                <IconButton
                  aria-label={`W${n} 녹음`}
                  title="주간 녹음"
                  size="sm"
                  w="32px"
                  h="32px"
                  borderRadius="8px"
                  borderWidth="1.8px"
                  borderColor={r.rec ? 'dash.ok' : 'dash.muted'}
                  bg={r.rec ? 'dash.ok' : 'transparent'}
                  color={r.rec ? '#FFFFFF' : 'dash.muted'}
                  _hover={{ opacity: 0.9 }}
                  icon={<Mic size={14} />}
                  onClick={() => void onMutate({ type: 'english.toggleWeekRec', payload: { week: n } })}
                />
                <Flex gap={1}>
                  {(['O', 'X'] as const).map((val) => {
                    const active = r.res === val;
                    const activeBg = val === 'O' ? 'dash.ok' : 'dash.bad';
                    return (
                      <Button
                        key={val}
                        size="sm"
                        w="32px"
                        minW="32px"
                        h="32px"
                        p={0}
                        borderRadius="8px"
                        fontWeight="800"
                        borderWidth="1px"
                        borderColor={active ? activeBg : 'dash.border'}
                        bg={active ? activeBg : 'dash.surface'}
                        color={active ? '#FFFFFF' : 'dash.ink'}
                        _hover={{ opacity: 0.9 }}
                        onClick={() => void onMutate({ type: 'english.setWeekRes', payload: { week: n, res: val } })}
                      >
                        {val}
                      </Button>
                    );
                  })}
                </Flex>
              </Grid>
            ))
          )}
        </Box>
      </GridCard>

      {/* Edit QA Modal */}
      <Modal isOpen={Boolean(editingQa)} onClose={() => setEditingQa(null)} isCentered>
        <ModalOverlay />
        <ModalContent as="form" onSubmit={handleQaSave}>
          <ModalHeader fontSize="16px">Q&A 수정</ModalHeader>
          <ModalCloseButton />
          <ModalBody>
            {editingQa && (
              <Stack spacing={3}>
                <FormControl isRequired>
                  <FormLabel fontSize="12.5px" color="dash.muted">질문</FormLabel>
                  <Input value={editingQa.q} onChange={(e) => setEditingQa({ ...editingQa, q: e.target.value })} />
                </FormControl>
                <FormControl isRequired>
                  <FormLabel fontSize="12.5px" color="dash.muted">원어민 1문장</FormLabel>
                  <Input value={editingQa.a} onChange={(e) => setEditingQa({ ...editingQa, a: e.target.value })} />
                </FormControl>
              </Stack>
            )}
          </ModalBody>
          <ModalFooter gap={2}>
            <Button variant="dashOutline" onClick={() => setEditingQa(null)}>취소</Button>
            <Button type="submit" variant="dashPrimary">저장</Button>
          </ModalFooter>
        </ModalContent>
      </Modal>

      {/* Manage Phases Modal */}
      <Modal isOpen={phasesOpen} onClose={() => { setPhasesOpen(false); setEditingPhase(null); }} size="lg" isCentered>
        <ModalOverlay />
        <ModalContent>
          <ModalHeader fontSize="16px">영어 단계별 테스트 기준 편집</ModalHeader>
          <ModalCloseButton />
          <ModalBody>
            <Stack spacing={4}>
              <Box p={3} borderRadius="12px" bg="dash.canvas" borderWidth="1px" borderColor="dash.border">
                <FormLabel fontSize="12px" color="dash.muted">하단 목표 안내 문구</FormLabel>
                <Flex gap={2}>
                  <Input value={targetNoteInput} onChange={(e) => setTargetNoteInput(e.target.value)} />
                  <Button
                    variant="dashPrimary"
                    size="sm"
                    onClick={() =>
                      void onMutate(
                        { type: 'english.updateMeta', payload: { targetNote: targetNoteInput } },
                        { successToast: '안내 문구를 저장했어요' }
                      )
                    }
                  >
                    저장
                  </Button>
                </Flex>
              </Box>

              <Box>
                {E.phases.map((ph, idx) => (
                  <Flex key={ph.id} align="center" gap={2} py={2} borderTopWidth={idx === 0 ? '0' : '1px'} borderColor="dash.border">
                    <Box flex={1} minW={0}>
                      <Text fontWeight="700" fontSize="13.5px">{ph.label} {ph.until ? `(~${ph.until})` : ''}</Text>
                      <Text fontSize="12.5px" color="dash.muted">{ph.rule}</Text>
                    </Box>
                    <IconButton aria-label="수정" size="xs" variant="ghost" icon={<Pencil size={13} />} onClick={() => setEditingPhase({ ...ph })} />
                    <IconButton
                      aria-label="삭제"
                      size="xs"
                      variant="ghost"
                      color="dash.bad"
                      icon={<Trash2 size={13} />}
                      onClick={() => void onMutate({ type: 'english.deletePhase', payload: { id: ph.id } })}
                    />
                  </Flex>
                ))}
              </Box>

              {editingPhase ? (
                <Stack p={3} borderRadius="12px" bg="dash.canvas" borderWidth="1px" borderColor="dash.accent" spacing={2}>
                  <Text fontSize="13px" fontWeight="700">단계 수정</Text>
                  <Grid templateColumns={{ base: '1fr', sm: 'repeat(2, minmax(0, 1fr))' }} gap={2}>
                    <Input value={editingPhase.label} onChange={(e) => setEditingPhase({ ...editingPhase, label: e.target.value })} placeholder="구간 (예: 1~2월)" />
                    <Input type="date" value={editingPhase.until} onChange={(e) => setEditingPhase({ ...editingPhase, until: e.target.value })} />
                  </Grid>
                  <Input value={editingPhase.rule} onChange={(e) => setEditingPhase({ ...editingPhase, rule: e.target.value })} placeholder="기준" />
                  <Flex gap={2} justify="flex-end">
                    <Button size="sm" variant="dashOutline" onClick={() => setEditingPhase(null)}>취소</Button>
                    <Button
                      size="sm"
                      variant="dashPrimary"
                      onClick={async () => {
                        const ok = await onMutate({
                          type: 'english.updatePhase',
                          payload: editingPhase,
                        });
                        if (ok) setEditingPhase(null);
                      }}
                    >
                      저장
                    </Button>
                  </Flex>
                </Stack>
              ) : (
                <Stack p={3} borderRadius="12px" bg="dash.canvas" borderWidth="1px" borderColor="dash.border" spacing={2}>
                  <Text fontSize="13px" fontWeight="700">새 단계 추가</Text>
                  <Grid templateColumns={{ base: '1fr', sm: 'repeat(2, minmax(0, 1fr))' }} gap={2}>
                    <Input value={newPhLabel} onChange={(e) => setNewPhLabel(e.target.value)} placeholder="구간 (예: 8~9월)" />
                    <Input type="date" value={newPhUntil} onChange={(e) => setNewPhUntil(e.target.value)} />
                  </Grid>
                  <Input value={newPhRule} onChange={(e) => setNewPhRule(e.target.value)} placeholder="테스트 기준" />
                  <Button
                    size="sm"
                    variant="dashPrimary"
                    onClick={async () => {
                      if (!newPhLabel.trim() || !newPhRule.trim()) return;
                      const ok = await onMutate({
                        type: 'english.addPhase',
                        payload: { label: newPhLabel.trim(), rule: newPhRule.trim(), until: newPhUntil },
                      });
                      if (ok) {
                        setNewPhLabel('');
                        setNewPhRule('');
                        setNewPhUntil('');
                      }
                    }}
                  >
                    단계 추가
                  </Button>
                </Stack>
              )}
            </Stack>
          </ModalBody>
          <ModalFooter>
            <Button variant="dashOutline" onClick={() => setPhasesOpen(false)}>닫기</Button>
          </ModalFooter>
        </ModalContent>
      </Modal>
    </Stack>
  );
}
