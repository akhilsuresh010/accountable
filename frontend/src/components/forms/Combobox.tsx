import { useEffect, useMemo, useRef, useState } from 'react';
import * as Popover from '@radix-ui/react-popover';
import { ChevronDown } from 'lucide-react';

export interface ComboOption {
  id: number;
  label: string;
  hint?: string | null;
}

interface ComboboxProps {
  id: string;
  label: string;
  options: ComboOption[];
  value: number | null;
  onChange: (value: number | null) => void;
  placeholder?: string;
  noneLabel?: string;
}

export default function Combobox({
  id,
  label,
  options,
  value,
  onChange,
  placeholder = 'None',
  noneLabel = 'None',
}: ComboboxProps) {
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState('');
  const [hl, setHl] = useState(0);
  const inputRef = useRef<HTMLInputElement>(null);

  const selected = options.find((o) => o.id === value) ?? null;

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    const list = q
      ? options.filter(
          (o) => o.label.toLowerCase().includes(q) || (o.hint ?? '').toLowerCase().includes(q),
        )
      : options;
    return [{ id: null as number | null, label: noneLabel, hint: null }, ...list];
  }, [options, query, noneLabel]);

  useEffect(() => {
    if (open) {
      requestAnimationFrame(() => inputRef.current?.focus());
    }
  }, [open]);

  function handleOpenChange(next: boolean) {
    if (next) {
      setQuery('');
      setHl(0);
    }
    setOpen(next);
  }

  function pick(next: number | null) {
    onChange(next);
    setOpen(false);
  }

  return (
    <Popover.Root open={open} onOpenChange={handleOpenChange}>
      <Popover.Trigger asChild>
        <button
          id={id}
          type="button"
          className="input combo-trigger"
          aria-haspopup="listbox"
          aria-expanded={open}
        >
          <span className={selected ? undefined : 'muted'}>
            {selected ? selected.label : placeholder}
          </span>
          <ChevronDown size={14} aria-hidden="true" style={{ opacity: 0.6 }} />
        </button>
      </Popover.Trigger>
      <Popover.Portal>
        <Popover.Content className="combo-list" align="start" sideOffset={4}>
          <input
            ref={inputRef}
            type="text"
            className="input"
            style={{ marginBottom: 4, height: 32 }}
            aria-label={`Search ${label}`}
            placeholder={`Search ${label.toLowerCase()}...`}
            value={query}
            onChange={(e) => {
              setQuery(e.target.value);
              setHl(0);
            }}
            onKeyDown={(e) => {
              if (e.key === 'ArrowDown') {
                e.preventDefault();
                setHl((i) => Math.min(i + 1, filtered.length - 1));
              } else if (e.key === 'ArrowUp') {
                e.preventDefault();
                setHl((i) => Math.max(i - 1, 0));
              } else if (e.key === 'Enter') {
                e.preventDefault();
                const item = filtered[hl];
                if (item) pick(item.id);
              }
            }}
          />
          <div role="listbox" aria-label={label}>
            {filtered.map((opt, idx) => (
              <button
                key={opt.id ?? 'none'}
                type="button"
                role="option"
                aria-selected={opt.id === value}
                className={idx === hl ? 'hl' : undefined}
                style={{
                  display: 'block',
                  width: '100%',
                  textAlign: 'left',
                  border: 0,
                  background: idx === hl || opt.id === value ? 'var(--page)' : 'transparent',
                }}
                onMouseEnter={() => setHl(idx)}
                onClick={() => pick(opt.id)}
              >
                <span>{opt.label}</span>
                {opt.hint ? <span className="muted small"> · {opt.hint}</span> : null}
              </button>
            ))}
            {filtered.length === 1 && query.trim() !== '' ? (
              <div className="muted small" style={{ padding: '6px 10px' }}>
                No matches
              </div>
            ) : null}
          </div>
        </Popover.Content>
      </Popover.Portal>
    </Popover.Root>
  );
}
