import { useState } from 'react';
import { fetchDeleteImpact, useDelete } from '../../api/hooks';
import type { Kind } from '../../api/types';
import ConfirmDelete, { impactSentence } from '../ConfirmDelete';
import { useToast } from '../Toast';

interface PendingDelete {
  id: number;
  name: string;
  sentence: string;
}

export function useDeleteFlow(
  kind: Kind,
  noun: string,
  label: string,
  onDeleted?: () => void,
) {
  const del = useDelete(kind);
  const toast = useToast();
  const [target, setTarget] = useState<PendingDelete | null>(null);

  async function requestDelete(id: number, fallbackName: string) {
    try {
      const impact = await fetchDeleteImpact(kind, id);
      setTarget({
        id,
        name: impact.name || fallbackName,
        sentence: impactSentence(kind, impact),
      });
    } catch (err) {
      toast(err instanceof Error ? err.message : `Couldn't check ${noun} links`, 'error');
    }
  }

  async function confirm() {
    if (!target) return;
    try {
      await del.mutateAsync(target.id);
      toast(`${label} deleted`);
      setTarget(null);
      onDeleted?.();
    } catch (err) {
      toast(err instanceof Error ? err.message : `Couldn't delete ${noun}`, 'error');
    }
  }

  const dialog = target ? (
    <ConfirmDelete
      open
      noun={noun}
      name={target.name}
      sentence={target.sentence}
      busy={del.isPending}
      onConfirm={confirm}
      onCancel={() => setTarget(null)}
    />
  ) : null;

  return { requestDelete, dialog };
}
