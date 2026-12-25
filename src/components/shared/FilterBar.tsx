import { Button, Flex } from '@chakra-ui/react';
import type { ReactNode } from 'react';
import { FILTERS, type FilterId } from '../../../shared/constants';

interface FilterBarProps {
  value: FilterId;
  onChange: (value: FilterId) => void;
  right?: ReactNode;
}

export function FilterBar({ value, onChange, right }: FilterBarProps) {
  return (
    <Flex align="center" justify="space-between" gap={2.5} mb={3.5} flexWrap="wrap">
      <Flex
        role="tablist"
        display="inline-flex"
        p="3px"
        borderRadius="10px"
        bg="dash.subtle"
        borderWidth="1px"
        borderColor="dash.border"
      >
        {FILTERS.map((f) => {
          const on = f.id === value;
          return (
            <Button
              key={f.id}
              role="tab"
              aria-selected={on}
              size="sm"
              h="30px"
              px={3}
              borderRadius="7px"
              fontSize="13px"
              fontWeight="600"
              bg={on ? 'dash.surface' : 'transparent'}
              color={on ? 'dash.ink' : 'dash.muted'}
              boxShadow={on ? 'dash.card' : 'none'}
              _hover={{ color: 'dash.ink' }}
              onClick={() => onChange(f.id)}
            >
              {f.label}
            </Button>
          );
        })}
      </Flex>
      {right}
    </Flex>
  );
}
