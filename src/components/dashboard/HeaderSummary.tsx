import { Box, Flex, Grid, Text } from '@chakra-ui/react';
import { DOW_LABELS } from '../../../shared/constants';
import {
  diffDaysYmd,
  formatDotDate,
  formatMmDd,
  getDayOfWeekYmd,
  getDBadge,
  getDueTone,
  getWeekNo,
} from '../../../shared/calculations';
import type { DeadlineItem, GoalStat, MetaConfig } from '../../../shared/types';
import { GridCard, GridSectionHeader, ModularCell, ModularGrid, ProgressBar, StatusChip } from '../layout/GridPrimitives';

interface HeaderSummaryProps {
  meta: MetaConfig;
  todayStr: string;
  stats: GoalStat[];
  overallPct: number;
  deadlines: DeadlineItem[];
}

export function HeaderSummary({ meta, todayStr, stats, overallPct, deadlines }: HeaderSummaryProps) {
  const dd = diffDaysYmd(meta.end, todayStr);
  const ddText = dd >= 0 ? `D-${dd}` : `D+${-dd}`;
  const wn = getWeekNo(todayStr, meta.start, meta.weeks);
  const totalSpan = Math.max(1, diffDaysYmd(meta.end, meta.start));
  const elapsed = Math.min(100, Math.max(0, Math.round((diffDaysYmd(todayStr, meta.start) / totalSpan) * 100)));
  const dowLabel = DOW_LABELS[getDayOfWeekYmd(todayStr)] || '';
  const top3 = deadlines.slice(0, 3);

  return (
    <ModularGrid>
      {/* Card 1: D-Day */}
      <ModularCell colSpan={{ base: 4, md: 4, lg: 4 }}>
        <GridCard h="full">
          <StatusChip tone="accent">
            {formatDotDate(meta.end)}까지 {ddText}
          </StatusChip>
          <Text fontSize="40px" fontWeight="800" letterSpacing="-0.03em" lineHeight={1.08} mt={3}>
            {ddText}
          </Text>
          <Text fontSize="12.5px" color="dash.muted" mt={1.5} mb={3.5}>
            오늘 {formatDotDate(todayStr)} ({dowLabel}) · {wn}주차 / {meta.weeks}주
          </Text>
          <ProgressBar value={elapsed} />
          <Text fontSize="12.5px" color="dash.muted" mt={2}>
            기간 경과 {elapsed}%
          </Text>
        </GridCard>
      </ModularCell>

      {/* Card 2: Overall Progress */}
      <ModularCell colSpan={{ base: 4, md: 4, lg: 4 }}>
        <GridCard h="full">
          <GridSectionHeader title="종합 달성률" subtitle={`${stats.length}개 목표 평균`} mb={2} />
          <Flex align="baseline" gap={0.5}>
            <Text fontSize="40px" fontWeight="800" letterSpacing="-0.03em" lineHeight={1.08}>
              {overallPct}
            </Text>
            <Text fontSize="22px" fontWeight="800">
              %
            </Text>
          </Flex>
          <Box mt={2.5}>
            <ProgressBar value={overallPct} size="lg" tone={overallPct >= 100 ? 'ok' : 'accent'} />
          </Box>
          <Grid templateColumns="repeat(2, minmax(0, 1fr))" gap="8px 14px" mt={3.5}>
            {stats.map((s) => (
              <Box key={s.no}>
                <Flex justify="space-between" fontSize="12px" color="dash.muted" mb={1} gap={1.5}>
                  <Text as="span" noOfLines={1}>
                    {s.shortName}
                  </Text>
                  <Text as="span" color="dash.ink" fontWeight="700" flexShrink={0}>
                    {s.pct}%
                  </Text>
                </Flex>
                <ProgressBar value={s.pct} tone={s.pct >= 100 ? 'ok' : 'accent'} />
              </Box>
            ))}
          </Grid>
        </GridCard>
      </ModularCell>

      {/* Card 3: Upcoming Deadlines Top 3 */}
      <ModularCell colSpan={{ base: 4, md: 8, lg: 4 }}>
        <GridCard h="full">
          <GridSectionHeader title="다가오는 마감일 Top 3" mb={2.5} />
          {top3.length === 0 ? (
            <Text py={5} textAlign="center" fontSize="13.5px" color="dash.muted">
              남은 마감이 없어요 🎉
            </Text>
          ) : (
            <Box>
              {top3.map((item, idx) => {
                const tone = getDueTone(item.due, false, todayStr);
                const badgeStyle = {
                  late: { bg: 'dash.badSoft', color: 'dash.bad' },
                  soon: { bg: 'dash.accentSoft', color: 'dash.accent' },
                  neutral: { bg: 'dash.subtle', color: 'dash.ink' },
                }[tone];

                return (
                  <Flex
                    key={item.id}
                    align="flex-start"
                    gap={2.5}
                    py={2.5}
                    pt={idx === 0 ? 0 : 2.5}
                    borderTopWidth={idx === 0 ? '0' : '1px'}
                    borderColor="dash.border"
                  >
                    <Box
                      flex="none"
                      minW="54px"
                      textAlign="center"
                      px={1.5}
                      py="2px"
                      borderRadius="6px"
                      fontSize="12px"
                      fontWeight="700"
                      bg={badgeStyle.bg}
                      color={badgeStyle.color}
                    >
                      {getDBadge(item.due, todayStr)}
                    </Box>
                    <Box minW={0} flex={1}>
                      <Text fontSize="13.5px" lineHeight={1.38} color="dash.ink">
                        {item.title}
                      </Text>
                      <Text fontSize="12px" color="dash.muted" mt={0.5}>
                        {item.no}. {item.shortName} · {formatMmDd(item.due)}
                      </Text>
                    </Box>
                  </Flex>
                );
              })}
            </Box>
          )}
        </GridCard>
      </ModularCell>
    </ModularGrid>
  );
}
