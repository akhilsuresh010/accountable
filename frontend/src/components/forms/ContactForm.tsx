import { useEffect, useMemo, useState } from 'react';
import { Controller, useForm } from 'react-hook-form';
import { z } from 'zod';
import { zodResolver } from '@hookform/resolvers/zod';
import type { Contact, ContactIn, StatusKey } from '../../api/types';
import { useMeta, useOrganizations, useSave } from '../../api/hooks';
import { useToast } from '../Toast';
import Combobox from './Combobox';
import FormDialog from './FormDialog';
import { applyApiErrors, EMAIL_RE } from './validation';

const DEFAULT_STATUSES: { key: StatusKey; name: string }[] = [
  { key: 'lead', name: 'Lead' },
  { key: 'qualified', name: 'Qualified' },
  { key: 'customer', name: 'Customer' },
];

const schema = z.object({
  name: z.string().trim().min(1, 'Enter a name'),
  email: z
    .string()
    .trim()
    .refine((v) => v === '' || EMAIL_RE.test(v), 'Enter an email address such as name@example.com'),
  phone: z.string().trim(),
  job_title: z.string().trim(),
  organization_id: z.number().nullable(),
  status: z.enum(['lead', 'qualified', 'customer']),
});

type FormValues = z.infer<typeof schema>;

interface ContactFormProps {
  open: boolean;
  initial?: Contact | null;
  initialOrgId?: number | null;
  onClose: () => void;
}

export default function ContactForm({
  open,
  initial,
  initialOrgId = null,
  onClose,
}: ContactFormProps) {
  const save = useSave('contacts');
  const orgsQuery = useOrganizations();
  const metaQuery = useMeta();
  const toast = useToast();
  const [formError, setFormError] = useState<string | null>(null);

  const statuses = metaQuery.data?.statuses ?? DEFAULT_STATUSES;
  const orgOptions = useMemo(
    () => (orgsQuery.data ?? []).map((o) => ({ id: o.id, label: o.name, hint: o.industry })),
    [orgsQuery.data],
  );

  const {
    register,
    control,
    handleSubmit,
    reset,
    setError,
    formState: { errors, isSubmitting },
  } = useForm<FormValues>({
    resolver: zodResolver(schema),
    defaultValues: {
      name: '',
      email: '',
      phone: '',
      job_title: '',
      organization_id: null,
      status: 'lead',
    },
  });

  useEffect(() => {
    if (open) {
      reset({
        name: initial?.name ?? '',
        email: initial?.email ?? '',
        phone: initial?.phone ?? '',
        job_title: initial?.job_title ?? '',
        organization_id: initial ? initial.organization_id : initialOrgId,
        status: initial?.status ?? 'lead',
      });
    }
  }, [open, initial, initialOrgId, reset]);

  function handleClose() {
    setFormError(null);
    onClose();
  }

  async function onSubmit(values: FormValues) {
    setFormError(null);
    const body: ContactIn = {
      name: values.name,
      email: values.email || null,
      phone: values.phone || null,
      job_title: values.job_title || null,
      organization_id: values.organization_id,
      status: values.status,
    };
    try {
      await save.mutateAsync({ id: initial?.id, body });
      toast('Contact saved');
      handleClose();
    } catch (err) {
      setFormError(applyApiErrors(err, setError));
    }
  }

  return (
    <FormDialog
      open={open}
      title={initial ? `Edit ${initial.name}` : 'Add contact'}
      onClose={handleClose}
    >
      <form onSubmit={handleSubmit(onSubmit)} noValidate>
        <div className="form">
          <div className="field full">
            <label htmlFor="contact-name">Name</label>
            <input
              id="contact-name"
              className="input"
              aria-invalid={!!errors.name}
              {...register('name')}
            />
            {errors.name && <span className="error">{errors.name.message}</span>}
          </div>
          <div className="field">
            <label htmlFor="contact-org">Organization</label>
            <Controller
              name="organization_id"
              control={control}
              render={({ field }) => (
                <Combobox
                  id="contact-org"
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
            <label htmlFor="contact-status">Status</label>
            <select id="contact-status" className="select" {...register('status')}>
              {statuses.map((s) => (
                <option key={s.key} value={s.key}>
                  {s.name}
                </option>
              ))}
            </select>
          </div>
          <div className="field">
            <label htmlFor="contact-job">Job title</label>
            <input id="contact-job" className="input" {...register('job_title')} />
          </div>
          <div className="field">
            <label htmlFor="contact-phone">Phone</label>
            <input id="contact-phone" className="input" {...register('phone')} />
          </div>
          <div className="field full">
            <label htmlFor="contact-email">Email</label>
            <input
              id="contact-email"
              type="email"
              className="input"
              placeholder="name@example.com"
              aria-invalid={!!errors.email}
              {...register('email')}
            />
            {errors.email && <span className="error">{errors.email.message}</span>}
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
            Save contact
          </button>
        </div>
      </form>
    </FormDialog>
  );
}
