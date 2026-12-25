import { Box, Button, Flex, Heading, IconButton, Text, Tooltip } from '@chakra-ui/react';
import { Download, Moon, Sun, Upload } from 'lucide-react';
import type { ReactNode } from 'react';
import { TABS, type TabId, type ThemeMode } from '../../../shared/constants';
import { formatDotDate } from '../../../shared/calculations';
import type { MetaConfig } from '../../../shared/types';
import { LAYOUT } from '../../constants/themeTokens';
import type { SyncStatus } from '../../hooks/useDashboard';
import { AppIcon, PageContainer, ProgressBar, StatusChip } from './GridPrimitives';

interface AppShellProps {
  meta: MetaConfig;
  activeTab: TabId;
  theme: ThemeMode;
  ddayText: string;
  overallPct: number;
  syncStatus: SyncStatus;
  onSelectTab: (tab: TabId) => void;
  onToggleTheme: () => void;
  onOpenExport: () => void;
  onOpenImport: () => void;
  children: ReactNode;
}

export function AppShell({
  meta,
  activeTab,
  theme,
  ddayText,
  overallPct,
  syncStatus,
  onSelectTab,
  onToggleTheme,
  onOpenExport,
  onOpenImport,
  children,
}: AppShellProps) {
  const currentTab = TABS.find((t) => t.id === activeTab) || TABS[0];
  const syncColor = syncStatus === 'live' ? 'dash.ok' : 'dash.warn';
  const syncLabel = syncStatus === 'live' ? '실시간 동기화 중' : '동기화 연결 중';

  return (
    <Flex minH="100vh" bg="dash.canvas">
      {/* Desktop Sidebar */}
      <Flex
        as="aside"
        display={{ base: 'none', md: 'flex' }}
        position="fixed"
        inset="0 auto 0 0"
        w={LAYOUT.SIDEBAR_WIDTH}
        px={3}
        py={4.5}
        borderRightWidth="1px"
        borderColor="dash.border"
        bg="dash.canvas"
        direction="column"
        gap={1.5}
        zIndex={25}
      >
        <Box px={2.5} pb={3.5}>
          <Text fontWeight="800" fontSize="15px" letterSpacing="-0.015em" color="dash.ink" lineHeight={1.3}>
            {meta.title}
          </Text>
          <Text fontSize="12px" color="dash.muted" fontWeight="500" mt={0.5}>
            {formatDotDate(meta.start)} ~ {formatDotDate(meta.end)} · {meta.weeks}주
          </Text>
        </Box>

        <Flex direction="column" gap={1}>
          {TABS.map((t) => {
            const active = t.id === activeTab;
            return (
              <Button
                key={t.id}
                onClick={() => onSelectTab(t.id)}
                justifyContent="flex-start"
                gap={2.5}
                px={2.5}
                py={2.5}
                h="40px"
                w="full"
                borderRadius="9px"
                bg={active ? 'dash.subtle' : 'transparent'}
                color={active ? 'dash.ink' : 'dash.muted'}
                fontWeight={active ? '700' : '500'}
                fontSize="14px"
                _hover={{ bg: 'dash.subtle', color: 'dash.ink' }}
              >
                <AppIcon name={t.icon} size={18} />
                <Text as="span">{t.label}</Text>
              </Button>
            );
          })}
        </Flex>

        <Box mt="auto" px={2.5} pt={3} borderTopWidth="1px" borderColor="dash.border">
          <Flex align="center" justify="space-between" mb={2}>
            <Text fontWeight="800" fontSize="16px" color="dash.ink">
              {ddayText}
            </Text>
            <Text fontWeight="700" fontSize="14px" color="dash.ink">
              {overallPct}%
            </Text>
          </Flex>
          <ProgressBar value={overallPct} tone={overallPct >= 100 ? 'ok' : 'accent'} />
          <Flex align="center" gap={1.5} mt={2.5}>
            <Box w="7px" h="7px" borderRadius="full" bg={syncColor} />
            <Text fontSize="11.5px" color="dash.muted" fontWeight="500">
              {syncLabel}
            </Text>
          </Flex>
        </Box>
      </Flex>

      {/* Main Column */}
      <Box
        as="main"
        flex={1}
        minW={0}
        ml={{ base: 0, md: LAYOUT.SIDEBAR_WIDTH }}
        pb={{ base: 'calc(64px + env(safe-area-inset-bottom) + 20px)', md: 10 }}
      >
        {/* Sticky Topbar */}
        <Flex
          as="header"
          position="sticky"
          top={0}
          zIndex={20}
          align="center"
          gap={{ base: 1.5, md: 2 }}
          px={{ base: 3.5, md: 7 }}
          py={{ base: 2.5, md: 3.5 }}
          bg="dash.canvas"
          borderBottomWidth="1px"
          borderColor="dash.border"
          backdropFilter="blur(10px)"
        >
          <Heading
            as="h1"
            fontSize={{ base: '16px', md: '17px' }}
            flex={1}
            minW={0}
            whiteSpace="nowrap"
          >
            <Text as="span" display={{ base: 'inline', md: 'none' }}>
              {currentTab.shortLabel}
            </Text>
            <Text as="span" display={{ base: 'none', md: 'inline' }}>
              {currentTab.label}
            </Text>
          </Heading>

          <Tooltip label={syncLabel}>
            <Box
              w="7px"
              h="7px"
              borderRadius="full"
              bg={syncColor}
              display={{ base: 'block', md: 'none' }}
              flexShrink={0}
            />
          </Tooltip>

          <StatusChip tone="accent" px={{ base: 2, md: 2.5 }} fontSize={{ base: '11.5px', md: '12px' }}>
            {ddayText}
          </StatusChip>
          <StatusChip px={{ base: 2, md: 2.5 }} fontSize={{ base: '11.5px', md: '12px' }}>
            {overallPct}%
          </StatusChip>

          <Button
            display={{ base: 'none', sm: 'inline-flex' }}
            variant="dashOutline"
            size="sm"
            h="36px"
            px={{ base: 2.5, md: 3 }}
            onClick={onOpenExport}
            aria-label="내보내기"
            title="데이터 JSON 내보내기"
            gap={1.5}
          >
            <Download size={15} />
            <Text as="span" display={{ base: 'none', md: 'inline' }} fontSize="13px">
              내보내기
            </Text>
          </Button>

          <Button
            display={{ base: 'none', sm: 'inline-flex' }}
            variant="dashOutline"
            size="sm"
            h="36px"
            px={{ base: 2.5, md: 3 }}
            onClick={onOpenImport}
            aria-label="불러오기"
            title="데이터 JSON 불러오기"
            gap={1.5}
          >
            <Upload size={15} />
            <Text as="span" display={{ base: 'none', md: 'inline' }} fontSize="13px">
              불러오기
            </Text>
          </Button>

          <IconButton
            variant="dashOutline"
            size="sm"
            h={{ base: '34px', md: '36px' }}
            minW={{ base: '34px', md: '36px' }}
            onClick={onToggleTheme}
            aria-label="테마 전환"
            icon={theme === 'dark' ? <Sun size={16} /> : <Moon size={16} />}
          />
        </Flex>

        <PageContainer>{children}</PageContainer>
      </Box>

      {/* Mobile Bottom Tabbar */}
      <Flex
        as="nav"
        display={{ base: 'grid', md: 'none' }}
        gridTemplateColumns="repeat(5, 1fr)"
        position="fixed"
        inset="auto 0 0 0"
        zIndex={30}
        h="calc(64px + env(safe-area-inset-bottom))"
        pb="env(safe-area-inset-bottom)"
        bg="dash.surface"
        borderTopWidth="1px"
        borderColor="dash.border"
      >
        {TABS.map((t) => {
          const active = t.id === activeTab;
          return (
            <Flex
              key={t.id}
              as="button"
              type="button"
              onClick={() => onSelectTab(t.id)}
              direction="column"
              align="center"
              justify="center"
              gap={0.5}
              color={active ? 'dash.accent' : 'dash.muted'}
              fontSize="11px"
              fontWeight="600"
            >
              <AppIcon name={t.icon} size={20} />
              <Text as="span">{t.shortLabel}</Text>
            </Flex>
          );
        })}
      </Flex>
    </Flex>
  );
}
