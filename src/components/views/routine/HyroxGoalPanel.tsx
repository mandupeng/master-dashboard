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
} from '@chakra-ui/react';
import { Pencil, Plus, Settings2, Trash2 } from 'lucide-react';
import { useState, type FormEvent } from 'react';
import type { FilterId } from '../../../../shared/constants';
import {
  computeHyroxSummary,
  formatSecToHms,
  passesFilter,
} from '../../../../shared/calculations';
import type { DashboardState, HyroxRecord, MutationAction, TaskItem } from '../../../../shared/types';
import { GridCard, GridSectionHeader } from '../../layout/GridPrimitives';
import { CheckRow } from '../../shared/CheckRow';
import { TaskEditorModal } from '../../shared/TaskEditorModal';

interface HyroxGoalPanelProps {
  state: DashboardState;
  todayStr: string;
  filter: FilterId;
  onMutate: (action: MutationAction, opts?: { successToast?: string }) => Promise<boolean>;
}

export function HyroxGoalPanel({ state, todayStr, filter, onMutate }: HyroxGoalPanelProps) {
  const H = state.hyrox;
  const summary = computeHyroxSummary(H);

  const [date, setDate] = useState(todayStr);
  const [values, setValues] = useState<Record<string, string>>({});
  const [newBenchTitle, setNewBenchTitle] = useState('');
  const [newBenchDue, setNewBenchDue] = useState('');
  const [editingBench, setEditingBench] = useState<TaskItem | null>(null);
  const [editingRecord, setEditingRecord] = useState<HyroxRecord | null>(null);

  const [fieldsModalOpen, setFieldsModalOpen] = useState(false);
  const [targetLabelInput, setTargetLabelInput] = useState(H.targetLabel);
  const [newFieldLabel, setNewFieldLabel] = useState('');
  const [newFieldPh, setNewFieldPh] = useState('');

  const visibleBench = H.bench.filter((b) => passesFilter(b.done, filter));
  const sortedRecords = [...H.records].sort((a, b) => (a.date < b.date ? 1 : -1));

  const handleAddRecord = async (e: FormEvent) => {
    e.preventDefault();
    const ok = await onMutate(
      { type: 'hyrox.addRecord', payload: { date: date || todayStr, values } },
      { successToast: 'Hyrox 기록을 추가했어요' }
    );
    if (ok) setValues({});
  };

  const handleAddBench = async (e: FormEvent) => {
    e.preventDefault();
    if (!newBenchTitle.trim()) return;
    const ok = await onMutate({
      type: 'hyrox.addBench',
      payload: { title: newBenchTitle.trim(), due: newBenchDue },
    });
    if (ok) {
      setNewBenchTitle('');
      setNewBenchDue('');
    }
  };

  return (
    <Stack spacing={2.5}>
      {/* Stats */}
      <Flex gap={5} flexWrap="wrap" py={1}>
        <Box>
          <Text fontSize="20px" fontWeight="800">
            {summary.bestSec !== null ? formatSecToHms(summary.bestSec) : '—'}
          </Text>
          <Text fontSize="12px" color="dash.muted">최고 기록</Text>
        </Box>
        <Box>
          <Text fontSize="20px" fontWeight="800">{H.targetLabel}</Text>
          <Text fontSize="12px" color="dash.muted">목표</Text>
        </Box>
        <Box>
          <Text fontSize="20px" fontWeight="800" color={summary.achieved ? 'dash.ok' : 'dash.ink'}>
            {summary.bestSec === null
              ? '—'
              : summary.achieved
                ? '달성'
                : `-${formatSecToHms(summary.gapSec || 0)}`}
          </Text>
          <Text fontSize="12px" color="dash.muted">목표까지</Text>
        </Box>
      </Flex>

      {/* Benchmarks */}
      <GridCard subtle>
        <GridSectionHeader title="벤치마크" mb={2} />
        {visibleBench.length === 0 ? (
          <Text py={3} textAlign="center" fontSize="13px" color="dash.muted">
            표시할 항목이 없어요
          </Text>
        ) : (
          visibleBench.map((b, idx) => (
            <CheckRow
              key={b.id}
              title={b.title}
              due={b.due}
              todayStr={todayStr}
              done={b.done}
              isFirst={idx === 0}
              onToggle={() => void onMutate({ type: 'task.toggle', payload: { id: b.id } })}
              onEdit={() => setEditingBench(b)}
              onDelete={() => void onMutate({ type: 'hyrox.deleteBench', payload: { id: b.id } })}
            />
          ))
        )}

        <Flex as="form" onSubmit={handleAddBench} gap={2} mt={2.5} flexWrap={{ base: 'wrap', sm: 'nowrap' }}>
          <Input
            placeholder="벤치마크 추가"
            value={newBenchTitle}
            onChange={(e) => setNewBenchTitle(e.target.value)}
            flex={{ base: '1 1 100%', sm: '1 1 auto' }}
            minW={0}
            size="sm"
            h="38px"
            required
          />
          <Input
            type="date"
            value={newBenchDue}
            onChange={(e) => setNewBenchDue(e.target.value)}
            flex={{ base: '1 1 0', sm: '0 0 146px' }}
            minW={0}
            size="sm"
            h="38px"
          />
          <IconButton type="submit" aria-label="벤치마크 추가" variant="dashOutline" h="38px" minW="38px" flexShrink={0} icon={<Plus size={15} />} />
        </Flex>
      </GridCard>

      {/* Record Tracker Form */}
      <GridCard subtle>
        <GridSectionHeader
          title="기록 트래커 입력"
          mb={2.5}
          right={
            <IconButton
              aria-label="종목 및 목표 편집"
              size="xs"
              variant="dashOutline"
              h="26px"
              minW="26px"
              icon={<Settings2 size={13} />}
              onClick={() => {
                setTargetLabelInput(H.targetLabel);
                setFieldsModalOpen(true);
              }}
            />
          }
        />
        <Grid as="form" onSubmit={handleAddRecord} templateColumns="repeat(2, minmax(0, 1fr))" gap={2.5}>
          <FormControl gridColumn="1 / -1" minW={0}>
            <FormLabel fontSize="12px" color="dash.muted" mb={1}>날짜</FormLabel>
            <Input type="date" value={date} onChange={(e) => setDate(e.target.value)} />
          </FormControl>
          {H.fields.map((f) => (
            <FormControl key={f.key} minW={0}>
              <FormLabel fontSize="12px" color="dash.muted" mb={1}>{f.label}</FormLabel>
              <Input
                placeholder={f.ph}
                value={values[f.key] || ''}
                onChange={(e) => setValues((prev) => ({ ...prev, [f.key]: e.target.value }))}
              />
            </FormControl>
          ))}
          <Button type="submit" gridColumn="1 / -1" variant="dashPrimary" size="sm" h="40px" leftIcon={<Plus size={15} />}>
            기록 추가
          </Button>
        </Grid>
      </GridCard>

      {/* Records List */}
      <GridCard subtle>
        <GridSectionHeader title={`기록 (${H.records.length})`} mb={2} />
        {sortedRecords.length === 0 ? (
          <Text py={3} textAlign="center" fontSize="13px" color="dash.muted">
            아직 기록이 없어요
          </Text>
        ) : (
          sortedRecords.map((rec, idx) => {
            const filled = H.fields.filter((f) => Boolean(rec[f.key]));
            return (
              <Box
                key={rec.id}
                py={2.5}
                borderTopWidth={idx === 0 ? '0' : '1px'}
                borderColor="dash.border"
                fontSize="13.5px"
              >
                <Flex align="center" gap={2}>
                  <Text fontWeight="700" flex={1}>
                    {rec.date}
                    {rec.total ? ` · ${rec.total}` : ''}
                  </Text>
                  <IconButton
                    aria-label="수정"
                    size="xs"
                    variant="ghost"
                    icon={<Pencil size={13} />}
                    onClick={() => setEditingRecord({ ...rec })}
                  />
                  <IconButton
                    aria-label="삭제"
                    size="xs"
                    variant="ghost"
                    color="dash.muted"
                    _hover={{ bg: 'dash.badSoft', color: 'dash.bad' }}
                    icon={<Trash2 size={13} />}
                    onClick={() => void onMutate({ type: 'hyrox.deleteRecord', payload: { id: rec.id } })}
                  />
                </Flex>
                <Flex wrap="wrap" gap="4px 12px" mt={1} fontSize="12.5px" color="dash.muted">
                  {filled.length === 0 ? (
                    <Text>세부 기록 없음</Text>
                  ) : (
                    filled.map((f) => (
                      <Text key={f.key}>
                        {f.label}{' '}
                        <Text as="b" color="dash.ink" fontWeight="600">
                          {rec[f.key]}
                        </Text>
                      </Text>
                    ))
                  )}
                </Flex>
              </Box>
            );
          })
        )}
      </GridCard>

      {/* Edit Benchmark Modal */}
      <TaskEditorModal
        isOpen={Boolean(editingBench)}
        modalTitle="벤치마크 수정"
        initialTitle={editingBench?.title || ''}
        initialDue={editingBench?.due || ''}
        onClose={() => setEditingBench(null)}
        onSave={async (title, due) => {
          if (!editingBench) return;
          await onMutate({ type: 'hyrox.updateBench', payload: { id: editingBench.id, title, due } });
        }}
      />

      {/* Edit Record Modal */}
      <Modal isOpen={Boolean(editingRecord)} onClose={() => setEditingRecord(null)} size="lg" isCentered>
        <ModalOverlay />
        <ModalContent>
          <ModalHeader fontSize="16px">Hyrox 기록 수정</ModalHeader>
          <ModalCloseButton />
          <ModalBody>
            {editingRecord && (
              <Grid templateColumns="repeat(2, minmax(0, 1fr))" gap={2.5}>
                <FormControl gridColumn="1 / -1" minW={0}>
                  <FormLabel fontSize="12px" color="dash.muted">날짜</FormLabel>
                  <Input
                    type="date"
                    value={editingRecord.date}
                    onChange={(e) => setEditingRecord({ ...editingRecord, date: e.target.value })}
                  />
                </FormControl>
                {H.fields.map((f) => (
                  <FormControl key={f.key} minW={0}>
                    <FormLabel fontSize="12px" color="dash.muted">{f.label}</FormLabel>
                    <Input
                      placeholder={f.ph}
                      value={editingRecord[f.key] || ''}
                      onChange={(e) => setEditingRecord({ ...editingRecord, [f.key]: e.target.value })}
                    />
                  </FormControl>
                ))}
              </Grid>
            )}
          </ModalBody>
          <ModalFooter gap={2}>
            <Button variant="dashOutline" onClick={() => setEditingRecord(null)}>취소</Button>
            <Button
              variant="dashPrimary"
              onClick={async () => {
                if (!editingRecord) return;
                const vals: Record<string, string> = {};
                for (const f of H.fields) vals[f.key] = editingRecord[f.key] || '';
                const ok = await onMutate({
                  type: 'hyrox.updateRecord',
                  payload: { id: editingRecord.id, date: editingRecord.date, values: vals },
                });
                if (ok) setEditingRecord(null);
              }}
            >
              저장
            </Button>
          </ModalFooter>
        </ModalContent>
      </Modal>

      {/* Manage Target & Fields Modal */}
      <Modal isOpen={fieldsModalOpen} onClose={() => setFieldsModalOpen(false)} size="lg" isCentered>
        <ModalOverlay />
        <ModalContent>
          <ModalHeader fontSize="16px">Hyrox 목표 및 종목 필드 관리</ModalHeader>
          <ModalCloseButton />
          <ModalBody>
            <Stack spacing={4}>
              <Box p={3} borderRadius="12px" bg="dash.canvas" borderWidth="1px" borderColor="dash.border">
                <FormLabel fontSize="12px" color="dash.muted">목표 기록 (H:MM:SS)</FormLabel>
                <Flex gap={2}>
                  <Input value={targetLabelInput} onChange={(e) => setTargetLabelInput(e.target.value)} placeholder="1:29:59" />
                  <Button
                    variant="dashPrimary"
                    size="sm"
                    onClick={() =>
                      void onMutate(
                        { type: 'hyrox.updateMeta', payload: { targetLabel: targetLabelInput } },
                        { successToast: '목표 기록을 저장했어요' }
                      )
                    }
                  >
                    저장
                  </Button>
                </Flex>
              </Box>

              <Box>
                {H.fields.map((f, idx) => (
                  <Flex key={f.key} align="center" gap={2} py={1.5} borderTopWidth={idx === 0 ? '0' : '1px'} borderColor="dash.border">
                    <Text flex={1} fontSize="13.5px" fontWeight="600">{f.label}</Text>
                    <Text fontSize="12px" color="dash.muted">예: {f.ph || '-'}</Text>
                    {f.key !== 'total' && (
                      <IconButton
                        aria-label="삭제"
                        size="xs"
                        variant="ghost"
                        color="dash.bad"
                        icon={<Trash2 size={13} />}
                        onClick={() => void onMutate({ type: 'hyrox.deleteField', payload: { key: f.key } })}
                      />
                    )}
                  </Flex>
                ))}
              </Box>

              <Flex gap={2}>
                <Input placeholder="새 종목명" value={newFieldLabel} onChange={(e) => setNewFieldLabel(e.target.value)} />
                <Input placeholder="예시 (4:30)" w="130px" value={newFieldPh} onChange={(e) => setNewFieldPh(e.target.value)} />
                <Button
                  variant="dashPrimary"
                  onClick={async () => {
                    if (!newFieldLabel.trim()) return;
                    const ok = await onMutate({
                      type: 'hyrox.addField',
                      payload: { label: newFieldLabel.trim(), ph: newFieldPh.trim() },
                    });
                    if (ok) {
                      setNewFieldLabel('');
                      setNewFieldPh('');
                    }
                  }}
                >
                  추가
                </Button>
              </Flex>
            </Stack>
          </ModalBody>
          <ModalFooter>
            <Button variant="dashOutline" onClick={() => setFieldsModalOpen(false)}>닫기</Button>
          </ModalFooter>
        </ModalContent>
      </Modal>
    </Stack>
  );
}
