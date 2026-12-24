"use client";

import Modal from "./Modal";
import Button from "./Button";

export interface ConfirmDialogProps {
  isOpen: boolean;
  onClose: () => void;
  title: string;
  message: string;
  onConfirm: () => void | Promise<void>;
  isLoading?: boolean;
  confirmLabel?: string;
  cancelLabel?: string;
}

export default function ConfirmDialog({
  isOpen,
  onClose,
  title,
  message,
  onConfirm,
  isLoading = false,
  confirmLabel = "Xác nhận",
  cancelLabel = "Hủy",
}: ConfirmDialogProps) {
  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title={title}
    >
      <p className="font-sans text-sm leading-6 text-text-muted">
        {message}
      </p>

      <div className="mt-6 flex justify-end gap-3">
        <Button
          variant="outline"
          disabled={isLoading}
          onClick={onClose}
        >
          {cancelLabel}
        </Button>

        <Button
          variant="primary"
          isLoading={isLoading}
          onClick={() => {
            void onConfirm();
          }}
        >
          {confirmLabel}
        </Button>
      </div>
    </Modal>
  );
}
