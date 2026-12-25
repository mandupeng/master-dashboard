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
  Table,
  Tbody,
  Td,
  Text,
  Th,
  Thead,
  Tr,
} from '@chakra-ui/react';
import { Pencil } from 'lucide-react';
import { useState, type FormEvent } from 'react';
import {
  formatMmDd,
  getDayOfWeekYmd,
  getDBadge,
  getWeekNo,
} from '../../../shared/calculations';
import type { DashboardState, MutationAction, WeeklyScheduleDay } from '../../../shared/types';
import { GridCard, ModularCell, ModularGrid, StatusChip } from '../layout/GridPrimitives';

interface WeeklyViewProps {
  state: DashboardState;
  todayStr: string;
  onMutate: (action: MutationAction, opts?: { successToast?: string }) => Promise<boolean>;
}

export function WeeklyView({ state, todayStr, onMutate }: WeeklyViewProps) {
  const [editingDay, setEditingDay] = useState<WeeklyScheduleDay | null>(null);
  const dow = getDayOfWeekYmd(todayStr);
  const wn = getWeekNo(todayStr, state.meta.start, state.meta.weeks);
  const nextTherapy = state.therapy.sessions.find((s) => !s.done && s.due >= todayStr);

  const handleSaveDay = async (e: FormEvent) => {
    e.preventDefault();
    if (!editingDay) return;
    const ok = await onMutate(
      {
        type: 'weekly.updateDay',
        payload: {
          dow: editingDay.dow,
          company: editingDay.company,
          deep: editingDay.deep,
          workout: editingDay.workout,
          english: editingDay.english,
        },
      },
      { successToast: `${editingDay.name}요일 시간표를 저장했어요` }
    );
    if (ok) setEditingDay(null);
  };

  return (
    <Stack spacing={4}>
      <Flex align="center" gap={2} flexWrap="wrap">
        <StatusChip>
          {wn}주차 / {state.meta.weeks}주
        </StatusChip>
        {nextTherapy && (
          <StatusChip tone="accent">
            다음 테라피 {formatMmDd(nextTherapy.due)} (목) 12:00 · {getDBadge(nextTherapy.due, todayStr)}
          </StatusChip>
        )}
      </Flex>

      {/* Wide Desktop Table */}
      <Box display={{ base: 'none', lg: 'block' }}>
        <GridCard p={0} overflowX="auto">
          <Table size="md">
            <Thead>
              <Tr>
                <Th color="dash.muted" fontSize="12px" borderColor="dash.border">요일</Th>
                <Th color="dash.muted" fontSize="12px" borderColor="dash.border">회사</Th>
                <Th color="dash.muted" fontSize="12px" borderColor="dash.border">딥워크·개인</Th>
                <Th color="dash.muted" fontSize="12px" borderColor="dash.border">운동</Th>
                <Th color="dash.muted" fontSize="12px" borderColor="dash.border">영어</Th>
                <Th color="dash.muted" fontSize="12px" borderColor="dash.border" w="64px" textAlign="right">편집</Th>
              </Tr>
            </Thead>
            <Tbody>
              {state.weekly.map((w) => {
                const isToday = w.dow === dow;
                return (
                  <Tr key={w.dow} bg={isToday ? 'dash.accentSoft' : 'transparent'}>
                    <Td borderColor="dash.border" fontWeight="800" fontSize="14px">
                      <Flex align="center" gap={1.5}>
                        <Text>{w.name}</Text>
                        {isToday && <StatusChip tone="accent" py="1px" px={1.5} fontSize="10.5px">오늘</StatusChip>}
                      </Flex>
                    </Td>
                    <Td borderColor="dash.border" fontSize="13.5px">{w.company}</Td>
                    <Td borderColor="dash.border" fontSize="13.5px">{w.deep}</Td>
                    <Td borderColor="dash.border" fontSize="13.5px">{w.workout}</Td>
                    <Td borderColor="dash.border" fontSize="13.5px">{w.english}</Td>
                    <Td borderColor="dash.border" textAlign="right">
                      <IconButton
                        aria-label={`${w.name}요일 시간표 편집`}
                        size="xs"
                        variant="ghost"
                        icon={<Pencil size={14} />}
                        onClick={() => setEditingDay({ ...w })}
                      />
                    </Td>
                  </Tr>
                );
              })}
            </Tbody>
          </Table>
        </GridCard>
      </Box>

      {/* Mobile / Tablet Day Cards */}
      <Box display={{ base: 'block', lg: 'none' }}>
        <ModularGrid>
          {state.weekly.map((w) => {
            const isToday = w.dow === dow;
            const rows = [
              ['회사', w.company],
              ['딥워크·개인', w.deep],
              ['운동', w.workout],
              ['영어', w.english],
            ];
            return (
              <ModularCell key={w.dow} colSpan={{ base: 4, md: 4 }}>
                <GridCard
                  borderColor={isToday ? 'dash.accent' : 'dash.border'}
                  boxShadow={isToday ? '0 0 0 1px var(--chakra-colors-dash-accent)' : 'dash.card'}
                >
                  <Flex align="center" justify="space-between" mb={2}>
                    <Flex align="center" gap={2}>
                      <Text fontWeight="800" fontSize="16px">
                        {w.name}요일
                      </Text>
                      {isToday && <StatusChip tone="accent">오늘</StatusChip>}
                    </Flex>
                    <IconButton
                      aria-label={`${w.name}요일 편집`}
                      size="xs"
                      variant="ghost"
                      icon={<Pencil size={14} />}
                      onClick={() => setEditingDay({ ...w })}
                    />
                  </Flex>
                  {rows.map(([k, v], idx) => (
                    <Grid
                      key={k}
                      templateColumns="82px 1fr"
                      gap={2}
                      py={2}
                      borderTopWidth={idx === 0 ? '0' : '1px'}
                      borderColor="dash.border"
                    >
                      <Text fontSize="12px" fontWeight="700" color="dash.muted">{k}</Text>
                      <Text fontSize="14px" fontWeight="500">{v}</Text>
                    </Grid>
                  ))}
                </GridCard>
              </ModularCell>
            );
          })}
        </ModularGrid>
      </Box>

      {/* Edit Day Modal */}
      <Modal isOpen={Boolean(editingDay)} onClose={() => setEditingDay(null)} isCentered>
        <ModalOverlay />
        <ModalContent as="form" onSubmit={handleSaveDay}>
          <ModalHeader fontSize="16px">{editingDay?.name}요일 시간표 편집</ModalHeader>
          <ModalCloseButton />
          <ModalBody>
            {editingDay && (
              <Stack spacing={3}>
                <FormControl>
                  <FormLabel fontSize="12.5px" color="dash.muted">회사</FormLabel>
                  <Input
                    value={editingDay.company}
                    onChange={(e) => setEditingDay({ ...editingDay, company: e.target.value })}
                  />
                </FormControl>
                <FormControl>
                  <FormLabel fontSize="12.5px" color="dash.muted">딥워크·개인</FormLabel>
                  <Input
                    value={editingDay.deep}
                    onChange={(e) => setEditingDay({ ...editingDay, deep: e.target.value })}
                  />
                </FormControl>
                <FormControl>
                  <FormLabel fontSize="12.5px" color="dash.muted">운동</FormLabel>
                  <Input
                    value={editingDay.workout}
                    onChange={(e) => setEditingDay({ ...editingDay, workout: e.target.value })}
                  />
                </FormControl>
                <FormControl>
                  <FormLabel fontSize="12.5px" color="dash.muted">영어</FormLabel>
                  <Input
                    value={editingDay.english}
                    onChange={(e) => setEditingDay({ ...editingDay, english: e.target.value })}
                  />
                </FormControl>
              </Stack>
            )}
          </ModalBody>
          <ModalFooter gap={2}>
            <Button variant="dashOutline" onClick={() => setEditingDay(null)}>취소</Button>
            <Button type="submit" variant="dashPrimary">저장</Button>
          </ModalFooter>
        </ModalContent>
      </Modal>
    </Stack>
  );
}
