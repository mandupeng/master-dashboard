import {
  Button,
  Flex,
  Input,
  Modal,
  ModalBody,
  ModalCloseButton,
  ModalContent,
  ModalFooter,
  ModalHeader,
  ModalOverlay,
  Text,
  Textarea,
  useToast,
} from '@chakra-ui/react';
import { Copy, Download } from 'lucide-react';
import { useEffect, useState, type ChangeEvent } from 'react';
import { exportDashboardJson, todayYmd } from '../../../shared/calculations';
import type { DashboardState } from '../../../shared/types';

export type BackupModalType = 'export' | 'import' | 'reset' | null;

interface BackupModalsProps {
  modalType: BackupModalType;
  state: DashboardState;
  onClose: () => void;
  onOpenExport: () => void;
  onImport: (text: string) => Promise<void>;
  onReset: () => Promise<void>;
}

export function BackupModals({
  modalType,
  state,
  onClose,
  onOpenExport,
  onImport,
  onReset,
}: BackupModalsProps) {
  const toast = useToast();
  const [importText, setImportText] = useState('');
  const [importError, setImportError] = useState('');
  const [busy, setBusy] = useState(false);

  const exportText = modalType === 'export' ? exportDashboardJson(state) : '';

  useEffect(() => {
    if (modalType === 'import') {
      setImportText('');
      setImportError('');
    }
  }, [modalType]);

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(exportText);
      toast({ title: '복사했어요', status: 'success', duration: 2000, position: 'bottom' });
    } catch {
      toast({ title: '복사에 실패했어요. 텍스트를 직접 선택해 주세요.', status: 'warning', duration: 2500 });
    }
  };

  const handleDownload = () => {
    const filename = `master-dashboard-${todayYmd()}.json`;
    const blob = new Blob([exportText], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
    toast({ title: 'JSON 파일을 저장했어요', status: 'success', duration: 2000, position: 'bottom' });
  };

  const handleFileChange = (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => setImportText(String(reader.result || ''));
    reader.readAsText(file);
  };

  const handleImportApply = async () => {
    setBusy(true);
    setImportError('');
    try {
      await onImport(importText);
      onClose();
    } catch (err) {
      setImportError(err instanceof Error ? err.message : '불러오기에 실패했어요.');
    } finally {
      setBusy(false);
    }
  };

  const handleResetApply = async () => {
    setBusy(true);
    try {
      await onReset();
      onClose();
    } finally {
      setBusy(false);
    }
  };

  return (
    <Modal isOpen={modalType !== null} onClose={onClose} size="lg" isCentered>
      <ModalOverlay />
      <ModalContent>
        {modalType === 'export' && (
          <>
            <ModalHeader fontSize="17px" pb={1}>
              데이터 JSON 내보내기
            </ModalHeader>
            <ModalCloseButton />
            <ModalBody>
              <Text fontSize="13px" color="dash.muted" mb={3}>
                아래 JSON을 복사하거나 파일로 백업할 수 있어요.
              </Text>
              <Textarea
                readOnly
                value={exportText}
                fontFamily="ui-monospace, Menlo, Consolas, monospace"
                fontSize="12px"
                minH="220px"
              />
            </ModalBody>
            <ModalFooter justifyContent="space-between" flexWrap="wrap" gap={2}>
              <Flex gap={2}>
                <Button variant="dashPrimary" leftIcon={<Copy size={15} />} onClick={handleCopy}>
                  복사
                </Button>
                <Button variant="dashOutline" leftIcon={<Download size={15} />} onClick={handleDownload}>
                  파일 저장
                </Button>
              </Flex>
              <Button variant="dashOutline" onClick={onClose}>
                닫기
              </Button>
            </ModalFooter>
          </>
        )}

        {modalType === 'import' && (
          <>
            <ModalHeader fontSize="17px" pb={1}>
              데이터 JSON 불러오기
            </ModalHeader>
            <ModalCloseButton />
            <ModalBody>
              <Text fontSize="13px" color="dash.muted" mb={3}>
                현재 저장된 데이터가 불러온 데이터로 교체되며, 연결된 모든 기기에 즉시 반영돼요.
              </Text>
              <Input type="file" accept=".json,application/json" p={1.5} mb={3} onChange={handleFileChange} />
              <Textarea
                placeholder="파일을 선택하거나 JSON을 여기에 붙여넣기"
                value={importText}
                onChange={(e) => setImportText(e.target.value)}
                fontFamily="ui-monospace, Menlo, Consolas, monospace"
                fontSize="12px"
                minH="200px"
              />
              {importError && (
                <Text fontSize="13px" color="dash.bad" mt={2} fontWeight="600">
                  {importError}
                </Text>
              )}
            </ModalBody>
            <ModalFooter justifyContent="space-between">
              <Button variant="dashPrimary" isLoading={busy} isDisabled={!importText.trim()} onClick={handleImportApply}>
                불러와서 교체
              </Button>
              <Button variant="dashOutline" onClick={onClose}>
                취소
              </Button>
            </ModalFooter>
          </>
        )}

        {modalType === 'reset' && (
          <>
            <ModalHeader fontSize="17px" pb={1}>
              전체 초기화
            </ModalHeader>
            <ModalCloseButton />
            <ModalBody>
              <Text fontSize="14px" color="dash.muted">
                모든 체크, 기록, 메모, 매출 수치가 초기 상태로 되돌아가며 모든 기기에 즉시 반영돼요. 먼저 JSON으로 백업하는 걸 추천해요.
              </Text>
            </ModalBody>
            <ModalFooter justifyContent="space-between" flexWrap="wrap" gap={2}>
              <Flex gap={2}>
                <Button variant="dashDanger" isLoading={busy} onClick={handleResetApply}>
                  초기화
                </Button>
                <Button variant="dashOutline" onClick={onOpenExport}>
                  먼저 백업
                </Button>
              </Flex>
              <Button variant="dashOutline" onClick={onClose}>
                취소
              </Button>
            </ModalFooter>
          </>
        )}
      </ModalContent>
    </Modal>
  );
}
