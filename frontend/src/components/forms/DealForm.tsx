import { useEffect, useMemo, useState } from 'react';
import { Controller, useForm } from 'react-hook-form';
import { z } from 'zod';
import { zodResolver } from '@hookform/resolvers/zod';
import type { Deal, DealIn, Stage, StageKey } from '../../api/types';
import { useContacts, useMeta, useOrganizations, useSave } from '../../api/hooks';
import { parseMoney } from '../../lib/format';
import { useToast } from '../Toast';
import Combobox from './Combobox';
import FormDialog from './FormDialog';
import { applyApiErrors } from './validation';

const DEFAULT_STAGES: Stage[] = [
  { key: 'new', name: 'New', probability: 10, open: true },
  { key: 'qualified', name: 'Qualified', probability: 25, open: true },
  { key: 'proposal', name: 'Proposal', probability: 50, open: true },
  { key: 'negotiation', name: 'Negotiation', probability: 75, open: true },
  { key: 'won', name: 'Won', probability: 100, open: false },
  { key: 'lost', name: 'Lost', probability: 0, open: false },
];

const schema = z.object({
  name: z.string().trim().min(1, 'Enter a name'),
  organization_id: z.number().nullable(),
  main_contact_id: z.number().nullable(),
  stage: z.enum(['new', 'qualified', 'proposal', 'negotiation', 'won', 'lost']),
  value: z
    .string()
    .trim()
    .superRefine((v, ctx) => {
      if (v === '') {
        ctx.addIssue({ code: z.ZodIssueCode.custom, message: 'Enter a value' });
        return;
      }
      const cents = parseMoney(v);
      if (cents === null || Number.isNaN(cents) || cents < 0) {
        ctx.addIssue({ code: z.ZodIssueCode.custom, message: 'Enter a value of 0 or more' });
      }
    }),
  probability: z
    .string()
    .trim()
    .refine((v) => {
      if (v === '') return true;
      if (!/^\d+$/.test(v)) return false;
      const n = Number(v);
      return n >= 0 && n <= 100;
    }, 'Enter a probability from 0 to 100'),
  close_date: z.string(),
});

type FormValues = z.infer<typeof schema>;

interface DealFormProps {
  open: boolean;
  initial?: Deal | null;
  initialStage?: StageKey;
  initialOrgId?: number | null;
  initialContactId?: number | null;
  onClose: () => void;
}

function centsToInput(cents: number): string {
  return cents % 100 === 0 ? String(cents / 100) : (cents / 100).toFixed(2);
}

export default function DealForm({
  open,
  initial,
  initialStage = 'new',
  initialOrgId = null,
  initialContactId = null,
  onClose,
}: DealFormProps) {
  const save = useSave('deals');
  const orgsQuery = useOrganizations();
  const contactsQuery = useContacts();
  const metaQuery = useMeta();
  const toast = useToast();
  const [formError, setFormError] = useState<string | null>(null);

  const stages = metaQuery.data?.stages ?? DEFAULT_STAGES;
  const probFor = (stage: StageKey) => stages.find((s) => s.key === stage)?.probability ?? 10;

  const orgOptions = useMemo(
    () => (orgsQuery.data ?? []).map((o) => ({ id: o.id, label: o.name, hint: o.industry })),
    [orgsQuery.data],
  );
  const contactOptions = useMemo(
    () =>
      (contactsQuery.data ?? []).map((c) => ({
        id: c.id,
        label: c.name,
        hint: c.organization_name,
      })),
    [contactsQuery.data],
  );

  const {
    register,
    control,
    handleSubmit,
    reset,
    setValue,
    setError,
    formState: { errors, isSubmitting },
  } = useForm<FormValues>({
    resolver: zodResolver(schema),
    defaultValues: {
      name: '',
      organization_id: null,
      main_contact_id: null,
      stage: initialStage,
      value: '',
      probability: String(probFor(initialStage)),
      close_date: '',
    },
  });

  useEffect(() => {
    if (open) {
      const st = initial?.stage ?? initialStage;
      reset({
        name: initial?.name ?? '',
        organization_id: initial ? initial.organization_id : initialOrgId,
        main_contact_id: initial ? initial.main_contact_id : initialContactId,
        stage: st,
        value: initial ? centsToInput(initial.value_cents) : '',
        probability: initial ? String(initial.probability) : String(probFor(st)),
        close_date: initial?.close_date ?? '',
      });
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, initial, initialStage, initialOrgId, initialContactId, reset]);

  const stageReg = register('stage');

  function handleClose() {
    setFormError(null);
    onClose();
  }

  async function onSubmit(values: FormValues) {
    setFormError(null);
    const cents = parseMoney(values.value) ?? 0;
    const body: DealIn = {
      name: values.name,
      organization_id: values.organization_id,
      main_contact_id: values.main_contact_id,
      stage: values.stage,
      value_cents: cents,
      probability: values.probability === '' ? null : Number(values.probability),
      close_date: values.close_date || null,
    };
    try {
      await save.mutateAsync({ id: initial?.id, body });
      toast('Deal saved');
      handleClose();
    } catch (err) {
      setFormError(
        applyApiErrors(err, setError, (field) =>
          field === 'value_cents' ? 'value' : (field as keyof FormValues),
        ),
      );
    }
  }

  return (
    <FormDialog
      open={open}
      title={initial ? `Edit ${initial.name}` : 'Add deal'}
      onClose={handleClose}
    >
      <form onSubmit={handleSubmit(onSubmit)} noValidate>
        <div className="form">
          <div className="field full">
            <label htmlFor="deal-name">Name</label>
            <input
              id="deal-name"
              className="input"
              aria-invalid={!!errors.name}
              {...register('name')}
            />
            {errors.name && <span className="error">{errors.name.message}</span>}
          </div>
          <div className="field">
            <label htmlFor="deal-org">Organization</label>
            <Controller
              name="organization_id"
              control={control}
              render={({ field }) => (
                <Combobox
                  id="deal-org"
                  label="Organization"
                  options={orgOptions}
                  value={field.value}
                  onChange={field.onChange}
                  placeholder="No organization"
                  noneLabel="No organization"
                />
              )}
            />
          </div>
          <div className="field">
            <label htmlFor="deal-contact">Main contact</label>
            <Controller
              name="main_contact_id"
              control={control}
              render={({ field }) => (
                <Combobox
                  id="deal-contact"
                  label="Main contact"
                  options={contactOptions}
                  value={field.value}
                  onChange={field.onChange}
                  placeholder="No main contact"
                  noneLabel="No main contact"
                />
              )}
            />
          </div>
          <div className="field">
            <label htmlFor="deal-stage">Stage</label>
            <select
              id="deal-stage"
              className="select"
              {...stageReg}
              onChange={(e) => {
                stageReg.onChange(e);
                const next = e.target.value as StageKey;
                setValue('probability', String(probFor(next)), { shouldValidate: true });
              }}
            >
              {stages.map((s) => (
                <option key={s.key} value={s.key}>
                  {s.name}
                </option>
              ))}
            </select>
          </div>
          <div className="field">
            <label htmlFor="deal-value">Value</label>
            <div className="with-unit">
              <input
                id="deal-value"
                className="input mono"
                inputMode="decimal"
                placeholder="0"
                aria-invalid={!!errors.value}
                {...register('value')}
              />
              <span className="unit">USD</span>
            </div>
            {errors.value && <span className="error">{errors.value.message}</span>}
          </div>
          <div className="field">
            <label htmlFor="deal-prob">Probability</label>
            <div className="with-unit">
              <input
                id="deal-prob"
                className="input mono"
                inputMode="numeric"
                aria-invalid={!!errors.probability}
                {...register('probability')}
              />
              <span className="unit">%</span>
            </div>
            {errors.probability && <span className="error">{errors.probability.message}</span>}
          </div>
          <div className="field">
            <label htmlFor="deal-close">Close date</label>
            <input id="deal-close" type="date" className="input mono" {...register('close_date')} />
          </div>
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
            Save deal
          </button>
        </div>
      </form>
    </FormDialog>
  );
}
