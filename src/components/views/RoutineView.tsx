import {
  Box,
  Button,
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
import { Plus } from 'lucide-react';
import { useState, type FormEvent } from 'react';
import type { FilterId } from '../../../shared/constants';
import {
  computeDailyStreak,
  countDone,
  isDayItemDone,
  passesFilter,
} from '../../../shared/calculations';
import type { DashboardState, GoalStat, HairConsumable, MutationAction, TaskItem } from '../../../shared/types';
import { GridCard, GridSectionHeader, ModularCell, ModularGrid } from '../layout/GridPrimitives';
import { CheckRow } from '../shared/CheckRow';
import { FilterBar } from '../shared/FilterBar';
import { GoalAccordionCard } from '../shared/GoalAccordionCard';
import { TaskEditorModal } from '../shared/TaskEditorModal';
import { BadmintonGoalPanel } from './routine/BadmintonGoalPanel';
import { EnglishGoalPanel } from './routine/EnglishGoalPanel';
import { HyroxGoalPanel } from './routine/HyroxGoalPanel';

interface RoutineViewProps {
  state: DashboardState;
  todayStr: string;
  filter: FilterId;
  stats: GoalStat[];
  openMap: Record<string, boolean>;
  onFilterChange: (f: FilterId) => void;
  onToggleAccordion: (key: string) => void;
  onMutate: (action: MutationAction, opts?: { silent?: boolean; successToast?: string }) => Promise<boolean>;
}

type EditableRoutineMeta = {
  target: 'english' | 'hyrox' | 'badminton' | 'therapy' | 'hair';
  title: string;
  sub: string;
  shortName: string;
};

export function RoutineView({
  state,
  todayStr,
  filter,
  stats,
  openMap,
  onFilterChange,
  onToggleAccordion,
  onMutate,
}: RoutineViewProps) {
  const [newTherapyTitle, setNewTherapyTitle] = useState('');
  const [newTherapyDue, setNewTherapyDue] = useState('');
  const [editingTherapy, setEditingTherapy] = useState<TaskItem | null>(null);

  const [newConsumable, setNewConsumable] = useState('');
  const [editingConsumable, setEditingConsumable] = useState<HairConsumable | null>(null);
  const [newPhotoTitle, setNewPhotoTitle] = useState('');
  const [newPhotoDue, setNewPhotoDue] = useState('');
  const [editingPhoto, setEditingPhoto] = useState<TaskItem | null>(null);

  const [editingMeta, setEditingMeta] = useState<EditableRoutineMeta | null>(null);

  const statByNo = (no: number) => stats.find((s) => s.no === no)?.pct ?? 0;

  // Goal 8: Therapy
  const therapySessions = state.therapy.sessions;
  const visibleTherapy = therapySessions.filter((s) => passesFilter(s.done, filter));

  // Goal 9: Hair
  const hairItemId = state.hair.routineItemId || 'hair';
  const hairRoutineDays = Object.keys(state.daily).filter((d) => isDayItemDone(state.daily, d, hairItemId)).length;
  const hairStreak = computeDailyStreak(state.daily, hairItemId, todayStr);
  const visibleConsumables = state.hair.consumables.filter((c) => passesFilter(c.done, filter));
  const visiblePhotos = state.hair.photos.filter((p) => passesFilter(p.done, filter));

  const handleAddTherapy = async (e: FormEvent) => {
    e.preventDefault();
    if (!newTherapyTitle.trim()) return;
    const ok = await onMutate({
      type: 'therapy.addSession',
      payload: { title: newTherapyTitle.trim(), due: newTherapyDue },
    });
    if (ok) {
      setNewTherapyTitle('');
      setNewTherapyDue('');
    }
  };

  const handleAddConsumable = async (e: FormEvent) => {
    e.preventDefault();
    if (!newConsumable.trim()) return;
    const ok = await onMutate({
      type: 'hair.addConsumable',
      payload: { label: newConsumable.trim() },
    });
    if (ok) setNewConsumable('');
  };

  const handleAddPhoto = async (e: FormEvent) => {
    e.preventDefault();
    if (!newPhotoTitle.trim()) return;
    const ok = await onMutate({
      type: 'hair.addPhoto',
      payload: { title: newPhotoTitle.trim(), due: newPhotoDue },
    });
    if (ok) {
      setNewPhotoTitle('');
      setNewPhotoDue('');
    }
  };

  const handleSaveMeta = async (e: FormEvent) => {
    e.preventDefault();
    if (!editingMeta) return;
    const typeMap = {
      english: 'english.updateMeta',
      hyrox: 'hyrox.updateMeta',
      badminton: 'badminton.updateMeta',
      therapy: 'therapy.updateMeta',
      hair: 'hair.updateMeta',
    } as const;
    const ok = await onMutate(
      {
        type: typeMap[editingMeta.target],
        payload: {
          title: editingMeta.title,
          sub: editingMeta.sub,
          shortName: editingMeta.shortName,
        },
      } as MutationAction,
      { successToast: '목표 정보를 저장했어요' }
    );
    if (ok) setEditingMeta(null);
  };

  return (
    <Stack spacing={3}>
      <FilterBar value={filter} onChange={onFilterChange} />

      <ModularGrid>
        {/* Goal 5: English */}
        <ModularCell colSpan={{ base: 4, md: 4, lg: 6 }}>
          <GoalAccordionCard
            no={state.english.no}
            title={state.english.title}
            subtitle={state.english.sub}
            pct={statByNo(state.english.no)}
            isOpen={Boolean(openMap['goal:g5'])}
            onToggle={() => onToggleAccordion('goal:g5')}
            onEditMeta={() =>
              setEditingMeta({
                target: 'english',
                title: state.english.title,
                sub: state.english.sub,
                shortName: state.english.shortName,
              })
            }
          >
            <EnglishGoalPanel state={state} todayStr={todayStr} filter={filter} onMutate={onMutate} />
          </GoalAccordionCard>
        </ModularCell>

        {/* Goal 6: Hyrox */}
        <ModularCell colSpan={{ base: 4, md: 4, lg: 6 }}>
          <GoalAccordionCard
            no={state.hyrox.no}
            title={state.hyrox.title}
            subtitle={state.hyrox.sub}
            pct={statByNo(state.hyrox.no)}
            isOpen={Boolean(openMap['goal:g6'])}
            onToggle={() => onToggleAccordion('goal:g6')}
            onEditMeta={() =>
              setEditingMeta({
                target: 'hyrox',
                title: state.hyrox.title,
                sub: state.hyrox.sub,
                shortName: state.hyrox.shortName,
              })
            }
          >
            <HyroxGoalPanel state={state} todayStr={todayStr} filter={filter} onMutate={onMutate} />
          </GoalAccordionCard>
        </ModularCell>

        {/* Goal 7: Badminton */}
        <ModularCell colSpan={{ base: 4, md: 4, lg: 6 }}>
          <GoalAccordionCard
            no={state.badminton.no}
            title={state.badminton.title}
            subtitle={state.badminton.sub}
            pct={statByNo(state.badminton.no)}
            isOpen={Boolean(openMap['goal:g7'])}
            onToggle={() => onToggleAccordion('goal:g7')}
            onEditMeta={() =>
              setEditingMeta({
                target: 'badminton',
                title: state.badminton.title,
                sub: state.badminton.sub,
                shortName: state.badminton.shortName,
              })
            }
          >
            <BadmintonGoalPanel state={state} todayStr={todayStr} filter={filter} onMutate={onMutate} />
          </GoalAccordionCard>
        </ModularCell>

        {/* Goal 8: Therapy */}
        <ModularCell colSpan={{ base: 4, md: 4, lg: 6 }}>
          <GoalAccordionCard
            no={state.therapy.no}
            title={state.therapy.title}
            subtitle={`${state.therapy.sub} · 총 ${therapySessions.length}회 (${countDone(therapySessions)}/${therapySessions.length})`}
            pct={statByNo(state.therapy.no)}
            isOpen={Boolean(openMap['goal:g8'])}
            onToggle={() => onToggleAccordion('goal:g8')}
            onEditMeta={() =>
              setEditingMeta({
                target: 'therapy',
                title: state.therapy.title,
                sub: state.therapy.sub,
                shortName: state.therapy.shortName,
              })
            }
          >
            <GridCard subtle>
              {visibleTherapy.length === 0 ? (
                <Text py={3} textAlign="center" fontSize="13px" color="dash.muted">
                  표시할 항목이 없어요
                </Text>
              ) : (
                visibleTherapy.map((s, idx) => (
                  <CheckRow
                    key={s.id}
                    title={s.title}
                    due={s.due}
                    todayStr={todayStr}
                    done={s.done}
                    isFirst={idx === 0}
                    onToggle={() => void onMutate({ type: 'task.toggle', payload: { id: s.id } })}
                    onEdit={() => setEditingTherapy(s)}
                    onDelete={() => void onMutate({ type: 'therapy.deleteSession', payload: { id: s.id } })}
                  />
                ))
              )}

              <Flex as="form" onSubmit={handleAddTherapy} gap={2} mt={2.5} flexWrap={{ base: 'wrap', sm: 'nowrap' }}>
                <Input
                  placeholder="회차 추가 (예: 17회차 · 목 12:00)"
                  value={newTherapyTitle}
                  onChange={(e) => setNewTherapyTitle(e.target.value)}
                  flex={{ base: '1 1 100%', sm: '1 1 auto' }}
                  minW={0}
                  size="sm"
                  h="38px"
                  required
                />
                <Input
                  type="date"
                  value={newTherapyDue}
                  onChange={(e) => setNewTherapyDue(e.target.value)}
                  flex={{ base: '1 1 0', sm: '0 0 146px' }}
                  minW={0}
                  size="sm"
                  h="38px"
                />
                <IconButton type="submit" aria-label="세션 추가" variant="dashOutline" h="38px" minW="38px" flexShrink={0} icon={<Plus size={15} />} />
              </Flex>
            </GridCard>
          </GoalAccordionCard>
        </ModularCell>

        {/* Goal 9: Hair Care */}
        <ModularCell colSpan={{ base: 4, md: 4, lg: 6 }}>
          <GoalAccordionCard
            no={state.hair.no}
            title={state.hair.title}
            subtitle={state.hair.sub}
            pct={statByNo(state.hair.no)}
            isOpen={Boolean(openMap['goal:g9'])}
            onToggle={() => onToggleAccordion('goal:g9')}
            onEditMeta={() =>
              setEditingMeta({
                target: 'hair',
                title: state.hair.title,
                sub: state.hair.sub,
                shortName: state.hair.shortName,
              })
            }
          >
            <Stack spacing={2.5}>
              <Flex gap={5} flexWrap="wrap" py={1}>
                <Box>
                  <Text fontSize="20px" fontWeight="800">{hairRoutineDays}</Text>
                  <Text fontSize="12px" color="dash.muted">세럼·에센스·약 루틴 달성 일수</Text>
                </Box>
                <Box>
                  <Text fontSize="20px" fontWeight="800">{hairStreak}</Text>
                  <Text fontSize="12px" color="dash.muted">연속 일수</Text>
                </Box>
              </Flex>

              <GridCard subtle>
                <GridSectionHeader title="소진 체크" mb={2} />
                {visibleConsumables.length === 0 ? (
                  <Text py={3} textAlign="center" fontSize="13px" color="dash.muted">
                    표시할 항목이 없어요
                  </Text>
                ) : (
                  visibleConsumables.map((c, idx) => (
                    <CheckRow
                      key={c.id}
                      title={c.label}
                      done={c.done}
                      isFirst={idx === 0}
                      onToggle={() => void onMutate({ type: 'hair.toggleConsumable', payload: { id: c.id } })}
                      onEdit={() => setEditingConsumable(c)}
                      onDelete={() => void onMutate({ type: 'hair.deleteConsumable', payload: { id: c.id } })}
                    />
                  ))
                )}
                <Flex as="form" onSubmit={handleAddConsumable} gap={2} mt={2.5}>
                  <Input
                    placeholder="소진 항목 추가"
                    value={newConsumable}
                    onChange={(e) => setNewConsumable(e.target.value)}
                    flex={1}
                    size="sm"
                    h="38px"
                    required
                  />
                  <IconButton type="submit" aria-label="소진 항목 추가" variant="dashOutline" h="38px" minW="38px" icon={<Plus size={15} />} />
                </Flex>
              </GridCard>

              <GridCard subtle>
                <GridSectionHeader title="매월 1일 사진 기록" mb={1} />
                <Text fontSize="12px" color="dash.muted" mb={2}>
                  매일 루틴은 &apos;오늘&apos; 탭에서 체크해요
                </Text>
                {visiblePhotos.length === 0 ? (
                  <Text py={3} textAlign="center" fontSize="13px" color="dash.muted">
                    표시할 항목이 없어요
                  </Text>
                ) : (
                  visiblePhotos.map((p, idx) => (
                    <CheckRow
                      key={p.id}
                      title={p.title}
                      due={p.due}
                      todayStr={todayStr}
                      done={p.done}
                      isFirst={idx === 0}
                      onToggle={() => void onMutate({ type: 'task.toggle', payload: { id: p.id } })}
                      onEdit={() => setEditingPhoto(p)}
                      onDelete={() => void onMutate({ type: 'hair.deletePhoto', payload: { id: p.id } })}
                    />
                  ))
                )}
                <Flex as="form" onSubmit={handleAddPhoto} gap={2} mt={2.5} flexWrap={{ base: 'wrap', sm: 'nowrap' }}>
                  <Input
                    placeholder="사진 기록 일정 추가"
                    value={newPhotoTitle}
                    onChange={(e) => setNewPhotoTitle(e.target.value)}
                    flex={{ base: '1 1 100%', sm: '1 1 auto' }}
                    minW={0}
                    size="sm"
                    h="38px"
                    required
                  />
                  <Input
                    type="date"
                    value={newPhotoDue}
                    onChange={(e) => setNewPhotoDue(e.target.value)}
                    flex={{ base: '1 1 0', sm: '0 0 146px' }}
                    minW={0}
                    size="sm"
                    h="38px"
                  />
                  <IconButton type="submit" aria-label="사진 기록 추가" variant="dashOutline" h="38px" minW="38px" flexShrink={0} icon={<Plus size={15} />} />
                </Flex>
              </GridCard>
            </Stack>
          </GoalAccordionCard>
        </ModularCell>
      </ModularGrid>

      {/* Edit Therapy Session Modal */}
      <TaskEditorModal
        isOpen={Boolean(editingTherapy)}
        modalTitle="테라피 회차 수정"
        initialTitle={editingTherapy?.title || ''}
        initialDue={editingTherapy?.due || ''}
        onClose={() => setEditingTherapy(null)}
        onSave={async (title, due) => {
          if (!editingTherapy) return;
          await onMutate({ type: 'therapy.updateSession', payload: { id: editingTherapy.id, title, due } });
        }}
      />

      {/* Edit Hair Consumable Modal */}
      <TaskEditorModal
        isOpen={Boolean(editingConsumable)}
        modalTitle="소진 항목 수정"
        initialTitle={editingConsumable?.label || ''}
        hideDue
        onClose={() => setEditingConsumable(null)}
        onSave={async (label) => {
          if (!editingConsumable) return;
          await onMutate({ type: 'hair.updateConsumable', payload: { id: editingConsumable.id, label } });
        }}
      />

      {/* Edit Hair Photo Modal */}
      <TaskEditorModal
        isOpen={Boolean(editingPhoto)}
        modalTitle="사진 기록 일정 수정"
        initialTitle={editingPhoto?.title || ''}
        initialDue={editingPhoto?.due || ''}
        onClose={() => setEditingPhoto(null)}
        onSave={async (title, due) => {
          if (!editingPhoto) return;
          await onMutate({ type: 'hair.updatePhoto', payload: { id: editingPhoto.id, title, due } });
        }}
      />

      {/* Edit Goal Metadata Modal */}
      <Modal isOpen={Boolean(editingMeta)} onClose={() => setEditingMeta(null)} isCentered>
        <ModalOverlay />
        <ModalContent as="form" onSubmit={handleSaveMeta}>
          <ModalHeader fontSize="16px">목표 정보 편집</ModalHeader>
          <ModalCloseButton />
          <ModalBody>
            {editingMeta && (
              <Stack spacing={3}>
                <FormControl isRequired>
                  <FormLabel fontSize="12.5px" color="dash.muted">목표 제목</FormLabel>
                  <Input
                    value={editingMeta.title}
                    onChange={(e) => setEditingMeta({ ...editingMeta, title: e.target.value })}
                  />
                </FormControl>
                <FormControl>
                  <FormLabel fontSize="12.5px" color="dash.muted">부제목</FormLabel>
                  <Input
                    value={editingMeta.sub}
                    onChange={(e) => setEditingMeta({ ...editingMeta, sub: e.target.value })}
                  />
                </FormControl>
                <FormControl>
                  <FormLabel fontSize="12.5px" color="dash.muted">요약 짧은 이름</FormLabel>
                  <Input
                    value={editingMeta.shortName}
                    onChange={(e) => setEditingMeta({ ...editingMeta, shortName: e.target.value })}
                  />
                </FormControl>
              </Stack>
            )}
          </ModalBody>
          <ModalFooter gap={2}>
            <Button variant="dashOutline" onClick={() => setEditingMeta(null)}>취소</Button>
            <Button type="submit" variant="dashPrimary">저장</Button>
          </ModalFooter>
        </ModalContent>
      </Modal>
    </Stack>
  );
}
