import { useEffect, useState } from 'react';
import { useForm } from 'react-hook-form';
import { z } from 'zod';
import { zodResolver } from '@hookform/resolvers/zod';
import type { Activity, ActivityIn, ActivityType } from '../../api/types';
import { useMeta, useSaveActivity } from '../../api/hooks';
import { useToast } from '../Toast';
import FormDialog from './FormDialog';
import { applyApiErrors } from './validation';

const DEFAULT_TYPES: { key: ActivityType; name: string }[] = [
  { key: 'note', name: 'Note' },
  { key: 'call', name: 'Call' },
  { key: 'email', name: 'Email' },
];

const schema = z.object({
  type: z.enum(['note', 'call', 'email']),
  description: z.string().trim().min(1, 'Enter a description'),
  occurred_at: z.string().min(1, 'Choose a date'),
  follow_up_date: z.string(),
  done: z.boolean(),
});

type FormValues = z.infer<typeof schema>;

interface ActivityFormProps {
  open: boolean;
  initial?: Activity | null;
  contactId?: number | null;
  dealId?: number | null;
  onClose: () => void;
}

export default function ActivityForm({
  open,
  initial,
  contactId = null,
  dealId = null,
  onClose,
}: ActivityFormProps) {
  const save = useSaveActivity();
  const metaQuery = useMeta();
  const toast = useToast();
  const [formError, setFormError] = useState<string | null>(null);

  const types = metaQuery.data?.activity_types ?? DEFAULT_TYPES;
  const today = metaQuery.data?.today ?? new Date().toISOString().slice(0, 10);

  const {
    register,
    handleSubmit,
    reset,
    watch,
    setError,
    formState: { errors, isSubmitting },
  } = useForm<FormValues>({
    resolver: zodResolver(schema),
    defaultValues: {
      type: 'note',
      description: '',
      occurred_at: today,
      follow_up_date: '',
      done: false,
    },
  });

  const followUpDate = watch('follow_up_date');

  useEffect(() => {
    if (open) {
      reset({
        type: initial?.type ?? 'note',
        description: initial?.description ?? '',
        occurred_at: initial ? initial.occurred_at.slice(0, 10) : today,
        follow_up_date: initial?.follow_up_date ?? '',
        done: initial?.done ?? false,
      });
    }
  }, [open, initial, today, reset]);

  function handleClose() {
    setFormError(null);
    onClose();
  }

  async function onSubmit(values: FormValues) {
    setFormError(null);
    const occurredAt =
      initial && values.occurred_at === initial.occurred_at.slice(0, 10)
        ? initial.occurred_at
        : initial && values.occurred_at && initial.occurred_at.length > 10
          ? `${values.occurred_at}${initial.occurred_at.slice(10)}`
          : values.occurred_at || null;
    const body: ActivityIn = {
      type: values.type,
      description: values.description,
      occurred_at: occurredAt,
      contact_id: initial ? initial.contact_id : contactId,
      deal_id: initial ? initial.deal_id : dealId,
      follow_up_date: values.follow_up_date || null,
      done: values.follow_up_date ? values.done : false,
    };
    try {
      await save.mutateAsync({ id: initial?.id, body });
      toast('Activity saved');
      handleClose();
    } catch (err) {
      setFormError(applyApiErrors(err, setError));
    }
  }

  return (
    <FormDialog
      open={open}
      title={initial ? 'Edit activity' : 'Log activity'}
      onClose={handleClose}
    >
      <form onSubmit={handleSubmit(onSubmit)} noValidate>
        <div className="form">
          <div className="field">
            <label htmlFor="act-type">Type</label>
            <select id="act-type" className="select" {...register('type')}>
              {types.map((t) => (
                <option key={t.key} value={t.key}>
                  {t.name}
                </option>
              ))}
            </select>
          </div>
          <div className="field">
            <label htmlFor="act-date">Date</label>
            <input
              id="act-date"
              type="date"
              className="input mono"
              aria-invalid={!!errors.occurred_at}
              {...register('occurred_at')}
            />
            {errors.occurred_at && <span className="error">{errors.occurred_at.message}</span>}
          </div>
          <div className="field full">
            <label htmlFor="act-desc">Description</label>
            <textarea
              id="act-desc"
              className="textarea"
              aria-invalid={!!errors.description}
              {...register('description')}
            />
            {errors.description && <span className="error">{errors.description.message}</span>}
          </div>
          <div className="field">
            <label htmlFor="act-followup">Follow-up date</label>
            <input
              id="act-followup"
              type="date"
              className="input mono"
              {...register('follow_up_date')}
            />
          </div>
          {followUpDate ? (
            <div className="field" style={{ justifyContent: 'flex-end' }}>
              <label className="check" htmlFor="act-done">
                <input id="act-done" type="checkbox" {...register('done')} />
                <span>Done</span>
              </label>
            </div>
          ) : null}
        </div>
        {formError && (
          <p className="error" style={{ marginTop: 12 }}>
            {formError}
          </p>
        )}
        <div className="dialog-actions">
          <button type="button" className="btn btn-plain" onClick={handleClose}>
            Cancel
          </button>
          <button
            type="submit"
            className="btn btn-primary"
            disabled={isSubmitting || save.isPending}
          >
            Save activity
          </button>
        </div>
      </form>
    </FormDialog>
  );
}
