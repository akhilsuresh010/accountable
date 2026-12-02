import type { ReactNode } from 'react';

export interface QueryLike<T> {
  data: T | undefined;
  isPending: boolean;
  isError: boolean;
  refetch: () => void;
}

interface QueryStateProps<T> {
  query: QueryLike<T>;
  what: string;
  skeleton: ReactNode;
  children: (data: T) => ReactNode;
}

export default function QueryState<T>({ query, what, skeleton, children }: QueryStateProps<T>) {
  if (query.isPending) return <>{skeleton}</>;
  if (query.isError) {
    return (
      <div className="panel error-panel" role="alert">
        <p>Couldn&apos;t load {what}. Check the app is running, then try again.</p>
        <button type="button" className="btn btn-primary" onClick={() => query.refetch()}>
          Try again
        </button>
      </div>
    );
  }
  if (query.data === undefined) return <>{skeleton}</>;
  return <>{children(query.data)}</>;
}

export function TableSkeleton() {
  return (
    <div className="panel panel-pad" aria-busy="true" aria-label="Loading">
      <div className="skeleton" style={{ height: 36, width: 280, marginBottom: 20 }} />
      {Array.from({ length: 6 }, (_, i) => (
        <div key={i} className="skeleton" style={{ height: 36, marginBottom: 10 }} />
      ))}
    </div>
  );
}

export function RecordSkeleton() {
  return (
    <div className="stack-24" aria-busy="true" aria-label="Loading">
      <div className="panel panel-pad">
        <div className="skeleton" style={{ height: 32, width: 260, marginBottom: 16 }} />
        <div className="skeleton" style={{ height: 48 }} />
      </div>
      <div className="two-col">
        <div className="panel panel-pad">
          <div className="skeleton" style={{ height: 220 }} />
        </div>
        <div className="panel panel-pad">
          <div className="skeleton" style={{ height: 180 }} />
        </div>
      </div>
    </div>
  );
}
