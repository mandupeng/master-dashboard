import { Box, Collapse, Flex, IconButton, Text } from '@chakra-ui/react';
import { ChevronDown, Pencil } from 'lucide-react';
import type { ReactNode } from 'react';
import { ProgressBar } from '../layout/GridPrimitives';

interface GoalAccordionCardProps {
  no: number;
  title: string;
  subtitle: string;
  pct: number;
  isOpen: boolean;
  onToggle: () => void;
  onEditMeta?: () => void;
  children: ReactNode;
}

export function GoalAccordionCard({
  no,
  title,
  subtitle,
  pct,
  isOpen,
  onToggle,
  onEditMeta,
  children,
}: GoalAccordionCardProps) {
  return (
    <Box
      as="section"
      bg="dash.surface"
      borderWidth="1px"
      borderColor="dash.border"
      borderRadius="14px"
      boxShadow="dash.card"
      overflow="hidden"
    >
      <Flex align="center" gap={3} p={4} cursor="pointer" onClick={onToggle}>
        <Flex
          flex="none"
          w="30px"
          h="30px"
          borderRadius="9px"
          bg="dash.accentSoft"
          color="dash.accent"
          fontWeight="800"
          fontSize="14px"
          align="center"
          justify="center"
        >
          {no}
        </Flex>

        <Box flex={1} minW={0}>
          <Text fontWeight="700" fontSize="15.5px" letterSpacing="-0.01em" color="dash.ink">
            {title}
          </Text>
          <Text fontSize="12.5px" color="dash.muted">
            {subtitle}
          </Text>
        </Box>

        {onEditMeta && (
          <IconButton
            aria-label="목표 정보 편집"
            size="xs"
            variant="ghost"
            color="dash.muted"
            _hover={{ bg: 'dash.subtle', color: 'dash.ink' }}
            icon={<Pencil size={14} />}
            onClick={(e) => {
              e.stopPropagation();
              onEditMeta();
            }}
          />
        )}

        <Text fontWeight="700" fontSize="14px" color="dash.ink">
          {pct}%
        </Text>

        <Box
          color="dash.muted"
          transition="transform 0.2s"
          transform={isOpen ? 'rotate(180deg)' : 'rotate(0deg)'}
        >
          <ChevronDown size={18} />
        </Box>
      </Flex>

      <Box px={4} pb={3.5}>
        <ProgressBar value={pct} tone={pct >= 100 ? 'ok' : 'accent'} />
      </Box>

      <Collapse in={isOpen} animateOpacity>
        <Box px={4} pb={4}>
          {children}
        </Box>
      </Collapse>
    </Box>
  );
}
