import { useEffect, useState } from 'react';
import { useForm } from 'react-hook-form';
import { z } from 'zod';
import { zodResolver } from '@hookform/resolvers/zod';
import type { Organization, OrganizationIn } from '../../api/types';
import { useSave } from '../../api/hooks';
import { useToast } from '../Toast';
import FormDialog from './FormDialog';
import { applyApiErrors, WEBSITE_RE } from './validation';

const schema = z.object({
  name: z.string().trim().min(1, 'Enter a name'),
  website: z
    .string()
    .trim()
    .refine((v) => v === '' || WEBSITE_RE.test(v), 'Enter a website such as example.com'),
  industry: z.string().trim(),
  notes: z.string().trim(),
});

type FormValues = z.infer<typeof schema>;

interface OrganizationFormProps {
  open: boolean;
  initial?: Organization | null;
  onClose: () => void;
}

export default function OrganizationForm({ open, initial, onClose }: OrganizationFormProps) {
  const save = useSave('organizations');
  const toast = useToast();
  const [formError, setFormError] = useState<string | null>(null);

  const {
    register,
    handleSubmit,
    reset,
    setError,
    formState: { errors, isSubmitting },
  } = useForm<FormValues>({
    resolver: zodResolver(schema),
    defaultValues: { name: '', website: '', industry: '', notes: '' },
  });

  useEffect(() => {
    if (open) {
      reset({
        name: initial?.name ?? '',
        website: initial?.website ?? '',
        industry: initial?.industry ?? '',
        notes: initial?.notes ?? '',
      });
    }
  }, [open, initial, reset]);

  function handleClose() {
    setFormError(null);
    onClose();
  }

  async function onSubmit(values: FormValues) {
    setFormError(null);
    const body: OrganizationIn = {
      name: values.name,
      website: values.website || null,
      industry: values.industry || null,
      notes: values.notes || null,
    };
    try {
      await save.mutateAsync({ id: initial?.id, body });
      toast('Organization saved');
      handleClose();
    } catch (err) {
      setFormError(applyApiErrors(err, setError));
    }
  }

  return (
    <FormDialog
      open={open}
      title={initial ? `Edit ${initial.name}` : 'Add organization'}
      onClose={handleClose}
    >
      <form onSubmit={handleSubmit(onSubmit)} noValidate>
        <div className="form">
          <div className="field full">
            <label htmlFor="org-name">Name</label>
            <input
              id="org-name"
              className="input"
              aria-invalid={!!errors.name}
              {...register('name')}
            />
            {errors.name && <span className="error">{errors.name.message}</span>}
          </div>
          <div className="field">
            <label htmlFor="org-industry">Industry</label>
            <input id="org-industry" className="input" {...register('industry')} />
          </div>
          <div className="field">
            <label htmlFor="org-website">Website</label>
            <input
              id="org-website"
              className="input"
              placeholder="example.com"
              aria-invalid={!!errors.website}
              {...register('website')}
            />
            {errors.website && <span className="error">{errors.website.message}</span>}
          </div>
          <div className="field full">
            <label htmlFor="org-notes">Notes</label>
            <textarea id="org-notes" className="textarea" {...register('notes')} />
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
            Save organization
          </button>
        </div>
      </form>
    </FormDialog>
  );
}
