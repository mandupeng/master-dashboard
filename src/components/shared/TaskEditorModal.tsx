import {
  Button,
  FormControl,
  FormLabel,
  Input,
  Modal,
  ModalBody,
  ModalCloseButton,
  ModalContent,
  ModalFooter,
  ModalHeader,
  ModalOverlay,
  Stack,
} from '@chakra-ui/react';
import { useEffect, useState, type FormEvent } from 'react';

interface TaskEditorModalProps {
  isOpen: boolean;
  modalTitle: string;
  initialTitle: string;
  initialDue?: string;
  hideDue?: boolean;
  onClose: () => void;
  onSave: (title: string, due: string) => Promise<void> | void;
}

export function TaskEditorModal({
  isOpen,
  modalTitle,
  initialTitle,
  initialDue = '',
  hideDue = false,
  onClose,
  onSave,
}: TaskEditorModalProps) {
  const [title, setTitle] = useState(initialTitle);
  const [due, setDue] = useState(initialDue);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (isOpen) {
      setTitle(initialTitle);
      setDue(initialDue);
    }
  }, [isOpen, initialTitle, initialDue]);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (!title.trim()) return;
    setSaving(true);
    try {
      await onSave(title.trim(), due);
      onClose();
    } finally {
      setSaving(false);
    }
  };

  return (
    <Modal isOpen={isOpen} onClose={onClose} isCentered>
      <ModalOverlay />
      <ModalContent as="form" onSubmit={handleSubmit}>
        <ModalHeader fontSize="16px" fontWeight="700">
          {modalTitle}
        </ModalHeader>
        <ModalCloseButton />
        <ModalBody>
          <Stack spacing={3.5}>
            <FormControl isRequired>
              <FormLabel fontSize="12.5px" color="dash.muted" fontWeight="600">
                내용
              </FormLabel>
              <Input value={title} onChange={(e) => setTitle(e.target.value)} autoFocus />
            </FormControl>
            {!hideDue && (
              <FormControl>
                <FormLabel fontSize="12.5px" color="dash.muted" fontWeight="600">
                  마감일 (선택)
                </FormLabel>
                <Input type="date" value={due} onChange={(e) => setDue(e.target.value)} />
              </FormControl>
            )}
          </Stack>
        </ModalBody>
        <ModalFooter gap={2}>
          <Button variant="dashOutline" onClick={onClose}>
            취소
          </Button>
          <Button type="submit" variant="dashPrimary" isLoading={saving}>
            저장
          </Button>
        </ModalFooter>
      </ModalContent>
    </Modal>
  );
}
