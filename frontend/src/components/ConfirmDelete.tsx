import * as Dialog from '@radix-ui/react-dialog';
import type { DeleteImpact, Kind } from '../api/types';
import { plural } from '../lib/format';

function orgImpact(impact: DeleteImpact): string {
  const contacts = impact.contacts ?? 0;
  const deals = impact.deals ?? 0;
  if (contacts === 0 && deals === 0) return 'Nothing else is linked to it.';
  const parts = [
    contacts > 0 ? plural(contacts, 'contact') : null,
    deals > 0 ? plural(deals, 'deal') : null,
  ].filter(Boolean);
  return `Its ${parts.join(' and ')} will be kept, with no organization.`;
}

function contactImpact(impact: DeleteImpact): string {
  const activities = impact.activities ?? 0;
  const deals = impact.deals ?? 0;
  if (activities === 0 && deals === 0) return 'Nothing else is linked to them.';
  const sentences: string[] = [];
  if (activities > 0)
    sentences.push(`Their ${plural(activities, 'activity', 'activities')} will be deleted.`);
  if (deals > 0)
    sentences.push(`Their ${plural(deals, 'deal')} will be kept, with no main contact.`);
  return sentences.join(' ');
}

function dealImpact(impact: DeleteImpact): string {
  const activities = impact.activities ?? 0;
  const stageChanges = impact.stage_changes ?? 0;
  if (activities === 0 && stageChanges === 0) return 'Nothing else is linked to it.';
  const parts = [
    activities > 0 ? plural(activities, 'activity', 'activities') : null,
    stageChanges > 0 ? plural(stageChanges, 'stage change') : null,
  ].filter(Boolean);
  return `Its ${parts.join(' and ')} will be deleted.`;
}

export function impactSentence(kind: Kind, impact: DeleteImpact): string {
  if (kind === 'organizations') return orgImpact(impact);
  if (kind === 'contacts') return contactImpact(impact);
  return dealImpact(impact);
}

interface ConfirmDeleteProps {
  open: boolean;
  noun: string;
  name: string;
  sentence: string;
  busy?: boolean;
  onConfirm: () => void;
  onCancel: () => void;
}

export function ConfirmDelete({
  open,
  noun,
  name,
  sentence,
  busy,
  onConfirm,
  onCancel,
}: ConfirmDeleteProps) {
  return (
    <Dialog.Root open={open} onOpenChange={(next) => !next && onCancel()}>
      <Dialog.Portal>
        <Dialog.Overlay className="dialog-overlay" />
        <Dialog.Content className="dialog narrow" role="alertdialog">
          <Dialog.Title asChild>
            <h2>Delete {name}?</h2>
          </Dialog.Title>
          <Dialog.Description className="desc">{sentence}</Dialog.Description>
          <div className="dialog-actions">
            <button type="button" className="btn btn-plain" onClick={onCancel}>
              Cancel
            </button>
            <button type="button" className="btn btn-danger" disabled={busy} onClick={onConfirm}>
              Delete {noun}
            </button>
          </div>
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
}

export default ConfirmDelete;
