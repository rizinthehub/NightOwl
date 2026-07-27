import { useState } from 'react';
import type { BehaviorCategory } from 'nightowl-shared-types';
import { MessageType } from 'nightowl-shared-types';
import { CATEGORY_COLORS } from '../../charts/d3/colorMap';
import { sendMessage } from '../../lib/sendMessage';
import { useToast } from '../ui/ToastProvider';
import { Modal } from '../ui/Modal';
import { Button } from '../ui/Button';
import { Spinner } from '../ui/Spinner';
import { copy } from '../../lib/copy';
import type { DomainListItem } from '../../hooks/useAllDomains';

const CATEGORIES: BehaviorCategory[] = ['PRODUCTIVE', 'EXPLORATORY', 'ESCAPIST'];
const CATEGORY_LABELS: Record<BehaviorCategory, string> = {
  PRODUCTIVE: 'Productive',
  EXPLORATORY: 'Exploratory',
  ESCAPIST: 'Escapist',
};

interface CategoryOverrideModalProps {
  domainItem: DomainListItem;
  open: boolean;
  onClose: () => void;
  onSaved: (domain: string, category: BehaviorCategory | null) => void;
}

export function CategoryOverrideModal({ domainItem, open, onClose, onSaved }: CategoryOverrideModalProps) {
  const [choice, setChoice] = useState<BehaviorCategory | null>(
    domainItem.isOverridden ? domainItem.category : domainItem.defaultCategory,
  );
  const [isReset, setIsReset] = useState(false);
  const [saving, setSaving] = useState(false);
  const toast = useToast();

  function handleSelectCategory(cat: BehaviorCategory) {
    setChoice(cat);
    setIsReset(false);
  }

  function handleReset() {
    setIsReset(true);
    setChoice(null);
  }

  async function handleSave() {
    setSaving(true);
    try {
      const categoryToSend = isReset ? null : choice;
      await sendMessage({
        type: MessageType.MSG_SET_DOMAIN_OVERRIDE,
        payload: { domain: domainItem.domain, category: categoryToSend },
      });
      onSaved(domainItem.domain, categoryToSend);
    } catch {
      toast.push({ kind: 'error', message: 'Could not save override. Please try again.' });
      setSaving(false);
    }
  }

  const currentLabel = domainItem.isOverridden
    ? `${CATEGORY_LABELS[domainItem.category]} (custom override)`
    : `${CATEGORY_LABELS[domainItem.defaultCategory]} (from default list)`;

  const canSave = !saving;

  return (
    <Modal open={open} onClose={onClose} size="sm" title={`Reclassify ${domainItem.domain}`}>
      {/* Current classification */}
      <p className="text-sm text-text-secondary mb-4">
        Currently classified as <strong>{currentLabel}</strong>
      </p>

      {/* Three radio rows */}
      <div className="space-y-2 mb-4">
        {CATEGORIES.map((cat) => {
          const color = CATEGORY_COLORS[cat];
          const isSelected = !isReset && choice === cat;
          return (
            <button
              key={cat}
              onClick={() => handleSelectCategory(cat)}
              className="w-full h-[40px] flex items-center gap-3 px-3 rounded-lg border transition-colors"
              style={{
                borderColor: isSelected ? color : 'var(--color-border-default)',
                backgroundColor: isSelected ? `${color}1F` : 'transparent',
              }}
            >
              <span
                className="w-4 h-4 rounded-full border-2 flex items-center justify-center shrink-0"
                style={{ borderColor: isSelected ? color : 'var(--color-border-default)' }}
              >
                {isSelected && <span className="w-2 h-2 rounded-full" style={{ backgroundColor: color }} />}
              </span>
              <span className="w-2 h-2 rounded-full shrink-0" style={{ backgroundColor: color }} />
              <span className="text-sm font-medium" style={{ color: isSelected ? color : 'var(--color-text-secondary)' }}>
                {CATEGORY_LABELS[cat]}
              </span>
            </button>
          );
        })}
      </div>

      {/* Reset to default */}
      <button
        onClick={handleReset}
        className="text-xs uppercase tracking-wider font-semibold transition-colors mb-6"
        style={{ color: isReset ? 'var(--color-accent)' : 'var(--color-text-muted)' }}
      >
        {isReset ? '✓ ' : ''}{copy.dashboard.domains.resetToDefault}
      </button>

      {/* Footer */}
      <div className="flex items-center justify-end gap-3">
        <Button variant="ghost" size="md" onClick={onClose} disabled={saving}>
          {copy.dashboard.domains.overrideCancel}
        </Button>
        <Button variant="primary" size="md" disabled={!canSave} onClick={handleSave}>
          {saving ? <Spinner size={14} className="mr-2" /> : null}
          {copy.dashboard.domains.overrideSave}
        </Button>
      </div>
    </Modal>
  );
}