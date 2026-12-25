import {
  Box,
  Flex,
  Grid,
  GridItem,
  Text,
  type BoxProps,
  type GridItemProps,
  type GridProps,
} from '@chakra-ui/react';
import {
  Activity,
  BookOpen,
  Calendar,
  Code2,
  Coffee,
  Dumbbell,
  Flag,
  Flame,
  Heart,
  Mic,
  Settings2,
  Sparkles,
  Sun,
  Target,
  Wallet,
} from 'lucide-react';
import type { ReactNode } from 'react';
import { LAYOUT } from '../../constants/themeTokens';

/**
 * SeniorCare Swiss / 8pt Modular Grid Primitives (SSOT across every view)
 */
export function PageContainer({ children, ...rest }: BoxProps) {
  return (
    <Box w="full" maxW={LAYOUT.MAX_CONTENT_WIDTH} mx="auto" px={{ base: 4, md: 7 }} py={{ base: 4, md: 6 }} {...rest}>
      {children}
    </Box>
  );
}

export function ModularGrid({ children, ...rest }: GridProps) {
  return (
    <Grid
      w="full"
      templateColumns={{
        base: 'repeat(4, minmax(0, 1fr))',
        md: 'repeat(8, minmax(0, 1fr))',
        lg: 'repeat(12, minmax(0, 1fr))',
      }}
      gap={{ base: 3.5, md: 4 }}
      alignItems="start"
      {...rest}
    >
      {children}
    </Grid>
  );
}

export function ModularCell({ children, ...rest }: GridItemProps) {
  return (
    <GridItem minW={0} {...rest}>
      {children}
    </GridItem>
  );
}

export function GridCard({ children, subtle = false, ...rest }: BoxProps & { subtle?: boolean }) {
  return (
    <Box
      bg={subtle ? 'dash.canvas' : 'dash.surface'}
      borderWidth="1px"
      borderColor="dash.border"
      borderRadius="14px"
      p={{ base: 4, md: 4.5 }}
      boxShadow={subtle ? 'none' : 'dash.card'}
      minW={0}
      overflow="hidden"
      {...rest}
    >
      {children}
    </Box>
  );
}

interface GridSectionHeaderProps {
  title: string;
  subtitle?: string;
  right?: ReactNode;
  mb?: number | string;
}

export function GridSectionHeader({ title, subtitle, right, mb = 3 }: GridSectionHeaderProps) {
  return (
    <Flex justify="space-between" align="center" gap={2} mb={mb} flexWrap="wrap">
      <Flex align="baseline" gap={2} minW={0} flex={1}>
        <Text fontSize="14px" fontWeight="700" color="dash.ink" letterSpacing="-0.01em">
          {title}
        </Text>
        {subtitle && (
          <Text fontSize="12.5px" color="dash.muted" fontWeight="500">
            {subtitle}
          </Text>
        )}
      </Flex>
      {right && <Flex align="center" gap={2} flexShrink={0}>{right}</Flex>}
    </Flex>
  );
}

interface ProgressBarProps {
  value: number;
  tone?: 'accent' | 'ok';
  size?: 'sm' | 'lg';
}

export function ProgressBar({ value, tone = 'accent', size = 'sm' }: ProgressBarProps) {
  const clamped = Math.min(100, Math.max(0, Math.round(value || 0)));
  return (
    <Box
      w="full"
      h={size === 'lg' ? '10px' : '6px'}
      borderRadius="full"
      bg="dash.subtle"
      overflow="hidden"
    >
      <Box
        h="full"
        w={`${clamped}%`}
        borderRadius="full"
        bg={tone === 'ok' ? 'dash.ok' : 'dash.accent'}
        transition="width 0.25s ease"
      />
    </Box>
  );
}

interface StatusChipProps extends BoxProps {
  tone?: 'neutral' | 'accent' | 'ok' | 'bad' | 'warn';
  children: ReactNode;
}

export function StatusChip({ tone = 'neutral', children, ...rest }: StatusChipProps) {
  const styleMap = {
    neutral: { bg: 'dash.subtle', color: 'dash.ink', borderColor: 'dash.border' },
    accent: { bg: 'dash.accentSoft', color: 'dash.accent', borderColor: 'transparent' },
    ok: { bg: 'dash.okSoft', color: 'dash.ok', borderColor: 'transparent' },
    bad: { bg: 'dash.badSoft', color: 'dash.bad', borderColor: 'transparent' },
    warn: { bg: 'dash.warnSoft', color: 'dash.warn', borderColor: 'transparent' },
  }[tone];

  return (
    <Flex
      as="span"
      display="inline-flex"
      align="center"
      gap={1.5}
      px={2.5}
      py={1}
      borderRadius="full"
      fontSize="12px"
      fontWeight="700"
      borderWidth="1px"
      whiteSpace="nowrap"
      lineHeight={1.2}
      {...styleMap}
      {...rest}
    >
      {children}
    </Flex>
  );
}

export function AppIcon({ name, size = 18 }: { name: string; size?: number }) {
  switch (name) {
    case 'sun':
      return <Sun size={size} />;
    case 'flag':
      return <Flag size={size} />;
    case 'activity':
      return <Activity size={size} />;
    case 'calendar':
      return <Calendar size={size} />;
    case 'settings':
      return <Settings2 size={size} />;
    case 'coffee':
      return <Coffee size={size} />;
    case 'code':
      return <Code2 size={size} />;
    case 'mic':
      return <Mic size={size} />;
    case 'sparkles':
      return <Sparkles size={size} />;
    case 'wallet':
      return <Wallet size={size} />;
    case 'flame':
      return <Flame size={size} />;
    case 'book':
      return <BookOpen size={size} />;
    case 'heart':
      return <Heart size={size} />;
    case 'target':
      return <Target size={size} />;
    case 'dumbbell':
      return <Dumbbell size={size} />;
    default:
      return <Target size={size} />;
  }
}
