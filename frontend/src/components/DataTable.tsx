import { useMemo, useState, type ReactNode } from 'react';
import {
  flexRender,
  getCoreRowModel,
  getFilteredRowModel,
  getSortedRowModel,
  useReactTable,
  type ColumnDef,
  type SortingState,
} from '@tanstack/react-table';
import { ArrowDown, ArrowUp, ArrowUpDown, Pencil, Search, Trash2 } from 'lucide-react';

export interface Column<T> {
  id: string;
  header: string;
  value: (row: T) => string | number | null | undefined;
  searchText?: (row: T) => string | null | undefined;
  cell?: (row: T) => ReactNode;
  numeric?: boolean;
  nameCol?: boolean;
}

interface DataTableProps<T> {
  rows: T[];
  columns: Column<T>[];
  rowKey: (row: T) => string | number;
  rowName: (row: T) => string;
  noun: string;
  addLabel: string;
  emptyText: string;
  onOpen: (row: T) => void;
  onEdit: (row: T) => void;
  onDelete: (row: T) => void;
  onAdd: () => void;
  toolbarExtra?: ReactNode;
}

export default function DataTable<T>({
  rows,
  columns,
  rowKey,
  rowName,
  noun,
  addLabel,
  emptyText,
  onOpen,
  onEdit,
  onDelete,
  onAdd,
  toolbarExtra,
}: DataTableProps<T>) {
  const [globalFilter, setGlobalFilter] = useState('');
  const [sorting, setSorting] = useState<SortingState>([]);

  const colDefs = useMemo<ColumnDef<T>[]>(
    () =>
      columns.map((c) => ({
        id: c.id,
        accessorFn: (row) => c.value(row) ?? '',
        header: c.header,
        sortDescFirst: false,
        sortingFn: (a, b, colId) => {
          const av = a.getValue(colId);
          const bv = b.getValue(colId);
          if (typeof av === 'number' && typeof bv === 'number') return av - bv;
          const as = String(av ?? '');
          const bs = String(bv ?? '');
          if (as === '' && bs !== '') return 1;
          if (bs === '' && as !== '') return -1;
          return as.localeCompare(bs, undefined, { sensitivity: 'base', numeric: true });
        },
        cell: (info) => {
          const row = info.row.original;
          if (c.cell) return c.cell(row);
          const v = c.value(row);
          return v === null || v === undefined || v === '' ? (
            <span className="muted">—</span>
          ) : (
            String(v)
          );
        },
        meta: c,
      })),
    [columns],
  );

  const table = useReactTable({
    data: rows,
    columns: colDefs,
    state: { globalFilter, sorting },
    onGlobalFilterChange: setGlobalFilter,
    onSortingChange: setSorting,
    globalFilterFn: (row, _colId, filterValue) => {
      const q = String(filterValue).trim().toLowerCase();
      if (!q) return true;
      return columns.some((c) => {
        const v = c.searchText ? c.searchText(row.original) : c.value(row.original);
        return v !== null && v !== undefined && String(v).toLowerCase().includes(q);
      });
    },
    getCoreRowModel: getCoreRowModel(),
    getFilteredRowModel: getFilteredRowModel(),
    getSortedRowModel: getSortedRowModel(),
    enableSortingRemoval: false,
  });

  const visibleRows = table.getRowModel().rows;
  const searchActive = globalFilter.trim().length > 0;

  return (
    <div className="panel">
      <div className="toolbar">
        <div className="search-box">
          <Search size={16} aria-hidden="true" />
          <input
            type="search"
            className="input"
            aria-label={`Search ${noun}s`}
            placeholder={`Search ${noun}s`}
            value={globalFilter}
            onChange={(e) => setGlobalFilter(e.target.value)}
          />
        </div>
        {toolbarExtra}
      </div>

      {rows.length === 0 ? (
        <div className="empty-state">
          <p>{emptyText}</p>
          <button type="button" className="btn btn-primary" onClick={onAdd}>
            {addLabel}
          </button>
        </div>
      ) : visibleRows.length === 0 ? (
        <div className="empty-state">
          <p>{searchActive ? `No ${noun}s match “${globalFilter}”.` : emptyText}</p>
          <button type="button" className="btn btn-primary" onClick={onAdd}>
            {addLabel}
          </button>
        </div>
      ) : (
        <div className="table-wrap">
          <table className="data">
            <thead>
              {table.getHeaderGroups().map((hg) => (
                <tr key={hg.id}>
                  {hg.headers.map((header) => {
                    const meta = header.column.columnDef.meta as Column<T>;
                    const sorted = header.column.getIsSorted();
                    return (
                      <th
                        key={header.id}
                        className={meta.numeric ? 'num' : undefined}
                        aria-sort={
                          sorted === 'asc' ? 'ascending' : sorted === 'desc' ? 'descending' : 'none'
                        }
                      >
                        <button type="button" onClick={header.column.getToggleSortingHandler()}>
                          <span>{meta.header}</span>
                          {sorted === 'asc' ? (
                            <ArrowUp size={13} aria-hidden="true" />
                          ) : sorted === 'desc' ? (
                            <ArrowDown size={13} aria-hidden="true" />
                          ) : (
                            <ArrowUpDown size={13} aria-hidden="true" style={{ opacity: 0.4 }} />
                          )}
                        </button>
                      </th>
                    );
                  })}
                  <th aria-label="Actions" />
                </tr>
              ))}
            </thead>
            <tbody>
              {visibleRows.map((row) => {
                const orig = row.original;
                const name = rowName(orig);
                return (
                  <tr
                    key={rowKey(orig)}
                    tabIndex={0}
                    onClick={() => onOpen(orig)}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter' && e.target === e.currentTarget) {
                        e.preventDefault();
                        onOpen(orig);
                      }
                    }}
                  >
                    {row.getVisibleCells().map((cell) => {
                      const meta = cell.column.columnDef.meta as Column<T>;
                      const cls =
                        [meta.numeric ? 'num' : '', meta.nameCol ? 'name' : '']
                          .filter(Boolean)
                          .join(' ') || undefined;
                      return (
                        <td key={cell.id} className={cls}>
                          {flexRender(cell.column.columnDef.cell, cell.getContext())}
                        </td>
                      );
                    })}
                    <td className="actions" onClick={(e) => e.stopPropagation()}>
                      <div className="row-actions">
                        <button
                          type="button"
                          className="icon-btn"
                          aria-label={`Edit ${name}`}
                          title={`Edit ${name}`}
                          onClick={() => onEdit(orig)}
                        >
                          <Pencil size={15} aria-hidden="true" />
                        </button>
                        <button
                          type="button"
                          className="icon-btn danger"
                          aria-label={`Delete ${name}`}
                          title={`Delete ${name}`}
                          onClick={() => onDelete(orig)}
                        >
                          <Trash2 size={15} aria-hidden="true" />
                        </button>
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
