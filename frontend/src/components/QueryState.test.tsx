import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { ApiError } from '../api/client';
import QueryState from './QueryState';

const base = { data: undefined, isPending: false, isError: false, refetch: vi.fn() };

describe('loading and error states (R-Q-5)', () => {
  it('shows placeholder shapes while loading', async () => {
    render(
      <QueryState
        query={{ ...base, isPending: true }}
        what="deals"
        skeleton={<div data-testid="shapes" />}
      >
        {() => <p>loaded</p>}
      </QueryState>,
    );
    expect(await screen.findByTestId('shapes')).toBeInTheDocument();
    expect(screen.queryByText('loaded')).not.toBeInTheDocument();
  });

  it('shows the error panel, and Try again fetches again', async () => {
    const refetch = vi.fn();
    render(
      <QueryState query={{ ...base, isError: true, refetch }} what="deals" skeleton={null}>
        {() => <p>loaded</p>}
      </QueryState>,
    );
    expect(
      screen.getByText("Couldn't load deals. Check the app is running, then try again."),
    ).toBeInTheDocument();
    await userEvent.click(screen.getByRole('button', { name: 'Try again' }));
    expect(refetch).toHaveBeenCalled();
  });

  it('shows 404 message without Try again button when record is missing', () => {
    render(
      <QueryState
        query={{
          ...base,
          isError: true,
          error: new ApiError(404, 'That record no longer exists.'),
        }}
        what="deal"
        skeleton={null}
      >
        {() => <p>loaded</p>}
      </QueryState>,
    );
    expect(screen.getByText('That record no longer exists.')).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Try again' })).not.toBeInTheDocument();
  });

  it('shows the content once loaded', () => {
    render(
      <QueryState query={{ ...base, data: [1, 2] }} what="deals" skeleton={null}>
        {(data) => <p>{data.length} loaded</p>}
      </QueryState>,
    );
    expect(screen.getByText('2 loaded')).toBeInTheDocument();
  });
});
