import { Box, Flex, IconButton, Text } from '@chakra-ui/react';
import { Check, Flame, Pencil, Trash2 } from 'lucide-react';
import type { KeyboardEvent } from 'react';
import { formatMmDd, getDBadge, getDueTone } from '../../../shared/calculations';

interface CheckRowProps {
  title: string;
  description?: string;
  due?: string;
  todayStr?: string;
  prefixBadge?: string;
  done: boolean;
  streak?: number;
  isFirst?: boolean;
  onToggle: () => void;
  onEdit?: () => void;
  onDelete?: () => void;
}

export function CheckRow({
  title,
  description,
  due,
  todayStr,
  prefixBadge,
  done,
  streak,
  isFirst = false,
  onToggle,
  onEdit,
  onDelete,
}: CheckRowProps) {
  const tone = due && todayStr ? getDueTone(due, done, todayStr) : 'neutral';
  const dueColors = {
    late: { bg: 'dash.badSoft', color: 'dash.bad' },
    soon: { bg: 'dash.accentSoft', color: 'dash.accent' },
    neutral: { bg: 'dash.subtle', color: 'dash.muted' },
  }[tone];

  const handleKeyDown = (e: KeyboardEvent<HTMLDivElement>) => {
    if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault();
      onToggle();
    }
  };

  return (
    <Flex
      align="flex-start"
      gap={3}
      py={3}
      px={1}
      borderTopWidth={isFirst ? '0' : '1px'}
      borderColor="dash.border"
      cursor="pointer"
      userSelect="none"
      role="checkbox"
      aria-checked={done}
      tabIndex={0}
      onClick={onToggle}
      onKeyDown={handleKeyDown}
      _hover={{ '& .row-actions': { opacity: 1 } }}
    >
      <Flex
        flex="none"
        w="25px"
        h="25px"
        mt="1px"
        borderRadius="8px"
        borderWidth="1.8px"
        borderColor={done ? 'dash.ok' : 'dash.muted'}
        bg={done ? 'dash.ok' : 'transparent'}
        color={done ? '#FFFFFF' : 'transparent'}
        align="center"
        justify="center"
        transition="background-color 0.15s, border-color 0.15s"
      >
        <Check size={15} strokeWidth={3} />
      </Flex>

      <Box flex={1} minW={0}>
        <Text
          fontSize="14.5px"
          lineHeight={1.45}
          color={done ? 'dash.muted' : 'dash.ink'}
          textDecoration={done ? 'line-through' : 'none'}
          overflowWrap="anywhere"
        >
          {prefixBadge && (
            <Box
              as="span"
              display="inline-block"
              mr={1.5}
              px={1.5}
              py="1px"
              borderRadius="5px"
              bg="dash.subtle"
              color="dash.muted"
              fontSize="12px"
              fontWeight="700"
              textDecoration="none"
            >
              {prefixBadge}
            </Box>
          )}
          {due && (
            <Box
              as="span"
              display="inline-block"
              mr={1.5}
              px={1.5}
              py="1px"
              borderRadius="5px"
              fontSize="12px"
              fontWeight="700"
              bg={dueColors.bg}
              color={dueColors.color}
            >
              {formatMmDd(due)}
            </Box>
          )}
          {title}
        </Text>

        {description && (
          <Text fontSize="12.5px" color="dash.muted" mt={0.5}>
            {description}
          </Text>
        )}

        {!description && due && !done && todayStr && (
          <Text fontSize="12px" color="dash.muted" mt={0.5}>
            {getDBadge(due, todayStr)}
          </Text>
        )}
      </Box>

      <Flex align="center" gap={1} flex="none" onClick={(e) => e.stopPropagation()}>
        {typeof streak === 'number' && streak > 0 && (
          <Flex align="center" gap={0.5} color="dash.warn" fontSize="12px" fontWeight="700" mr={1}>
            <Flame size={14} />
            <Text as="span">{streak}</Text>
          </Flex>
        )}
        {onEdit && (
          <IconButton
            aria-label="수정"
            size="xs"
            variant="ghost"
            color="dash.muted"
            _hover={{ bg: 'dash.subtle', color: 'dash.ink' }}
            icon={<Pencil size={14} />}
            onClick={onEdit}
          />
        )}
        {onDelete && (
          <IconButton
            aria-label="삭제"
            size="xs"
            variant="ghost"
            color="dash.muted"
            _hover={{ bg: 'dash.badSoft', color: 'dash.bad' }}
            icon={<Trash2 size={14} />}
            onClick={onDelete}
          />
        )}
      </Flex>
    </Flex>
  );
}
