import { Box, Button, Flex, Heading, Input, Stack, Text } from '@chakra-ui/react';
import { Lock } from 'lucide-react';
import { useState, type FormEvent } from 'react';
import { GridCard } from '../layout/GridPrimitives';

interface PinGateProps {
  initialized: boolean;
  onUnlock: (pin: string) => Promise<void>;
}

export function PinGate({ initialized, onUnlock }: PinGateProps) {
  const [pin, setPin] = useState('');
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    const cleaned = pin.trim();
    if (!cleaned) return;
    setSubmitting(true);
    setError('');
    try {
      await onUnlock(cleaned);
    } catch (err) {
      setError(err instanceof Error ? err.message : '인증에 실패했어요.');
      setPin('');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Flex minH="100vh" align="center" justify="center" p={4} bg="dash.canvas">
      <Box w="full" maxW="400px">
        <GridCard p={{ base: 6, md: 7 }}>
          <Stack spacing={5} as="form" onSubmit={handleSubmit}>
            <Flex direction="column" align="center" textAlign="center" gap={2}>
              <Flex
                w="48px"
                h="48px"
                borderRadius="14px"
                bg="dash.accentSoft"
                color="dash.accent"
                align="center"
                justify="center"
              >
                <Lock size={22} />
              </Flex>
              <Heading size="md" mt={1}>
                9개 목표 마스터 대시보드
              </Heading>
              <Text fontSize="13.5px" color="dash.muted">
                {initialized
                  ? '이 기기에서 최초 1회 패스코드를 입력하면 이후 자동으로 유지돼요.'
                  : '최초 패스코드를 설정해 대시보드를 보호하세요.'}
              </Text>
            </Flex>

            <Stack spacing={2}>
              <Input
                type="password"
                inputMode="numeric"
                autoComplete="current-password"
                autoFocus
                placeholder="패스코드 입력"
                value={pin}
                onChange={(e) => setPin(e.target.value)}
                textAlign="center"
                letterSpacing="0.28em"
                fontSize="20px"
                fontWeight="700"
                h="52px"
                aria-label="패스코드"
              />
              {error && (
                <Text fontSize="13px" color="dash.bad" textAlign="center" fontWeight="600">
                  {error}
                </Text>
              )}
            </Stack>

            <Button
              type="submit"
              variant="dashPrimary"
              h="46px"
              fontSize="15px"
              isLoading={submitting}
              isDisabled={pin.trim().length < 4}
            >
              {initialized ? '잠금 해제' : '패스코드 설정 및 시작'}
            </Button>
          </Stack>
        </GridCard>
      </Box>
    </Flex>
  );
}
