import { useEffect, useRef } from 'react';
import { useModalBehavior } from '../hooks/useModalBehavior';
import { useI18n } from '../lib/i18n';
import { DayEditor } from './DayEditor';
import { Icon } from './Icons';

interface DayModalProps {
  date: string;
  onClose: () => void;
  onOpenSettings?: () => void;
}

export function DayModal({ date, onClose, onOpenSettings }: DayModalProps) {
  const { t } = useI18n();
  useModalBehavior(onClose);
  const closeRef = useRef<HTMLButtonElement | null>(null);

  useEffect(() => {
    closeRef.current?.focus();
  }, []);

  return (
    <div
      className="modal-backdrop"
      onMouseDown={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div
        className="modal-panel day-modal"
        role="dialog"
        aria-modal="true"
        aria-label={t('day.modalAria')}
      >
        <button
          ref={closeRef}
          type="button"
          className="icon-btn modal-close"
          onClick={onClose}
          aria-label={t('common.close')}
        >
          <Icon name="x" size={20} />
        </button>
        <DayEditor key={date} date={date} onOpenSettings={onOpenSettings} onDeleted={onClose} />
      </div>
    </div>
  );
}
