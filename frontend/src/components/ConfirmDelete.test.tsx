import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { ConfirmDelete, impactSentence } from './ConfirmDelete';

describe('impactSentence (R-DEL-2)', () => {
  it('organizations: contacts and deals are kept', () => {
    expect(impactSentence('organizations', { name: 'N', contacts: 4, deals: 3 })).toBe(
      'Its 4 contacts and 3 deals will be kept, with no organization.',
    );
    expect(impactSentence('organizations', { name: 'N', contacts: 1, deals: 0 })).toBe(
      'Its 1 contact will be kept, with no organization.',
    );
    expect(impactSentence('organizations', { name: 'N', contacts: 0, deals: 1 })).toBe(
      'Its 1 deal will be kept, with no organization.',
    );
    expect(impactSentence('organizations', { name: 'N', contacts: 0, deals: 0 })).toBe(
      'Nothing else is linked to it.',
    );
  });
  it('contacts: activities go, deals stay', () => {
    expect(impactSentence('contacts', { name: 'N', activities: 3, deals: 2 })).toBe(
      'Their 3 activities will be deleted. Their 2 deals will be kept, with no main contact.',
    );
    expect(impactSentence('contacts', { name: 'N', activities: 1, deals: 0 })).toBe(
      'Their 1 activity will be deleted.',
    );
    expect(impactSentence('contacts', { name: 'N', activities: 0, deals: 1 })).toBe(
      'Their 1 deal will be kept, with no main contact.',
    );
    expect(impactSentence('contacts', { name: 'N', activities: 0, deals: 0 })).toBe(
      'Nothing else is linked to them.',
    );
  });
  it('deals: activities and stage changes go', () => {
    expect(impactSentence('deals', { name: 'N', activities: 2, stage_changes: 3 })).toBe(
      'Its 2 activities and 3 stage changes will be deleted.',
    );
    expect(impactSentence('deals', { name: 'N', activities: 0, stage_changes: 1 })).toBe(
      'Its 1 stage change will be deleted.',
    );
    expect(impactSentence('deals', { name: 'N', activities: 0, stage_changes: 0 })).toBe(
      'Nothing else is linked to it.',
    );
  });
});

describe('ConfirmDelete (R-DEL-1)', () => {
  it('names the record, says what happens, and Cancel changes nothing', async () => {
    const onConfirm = vi.fn();
    const onCancel = vi.fn();
    render(
      <ConfirmDelete
        open
        noun="organization"
        name="Northwind Traders"
        sentence="Its 4 contacts and 3 deals will be kept, with no organization."
        onConfirm={onConfirm}
        onCancel={onCancel}
      />,
    );
    expect(
      screen.getByRole('alertdialog', { name: 'Delete Northwind Traders?' }),
    ).toBeInTheDocument();
    expect(
      screen.getByText('Its 4 contacts and 3 deals will be kept, with no organization.'),
    ).toBeInTheDocument();
    await userEvent.click(screen.getByRole('button', { name: 'Cancel' }));
    expect(onCancel).toHaveBeenCalled();
    expect(onConfirm).not.toHaveBeenCalled();
    await userEvent.click(screen.getByRole('button', { name: 'Delete organization' }));
    expect(onConfirm).toHaveBeenCalled();
  });
});
