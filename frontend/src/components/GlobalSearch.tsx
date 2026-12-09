import { useEffect, useMemo, useRef, useState, type KeyboardEvent } from 'react';
import { useNavigate } from 'react-router';
import { Search } from 'lucide-react';
import { useSearch } from '../api/hooks';
import type { SearchResults } from '../api/types';
import './GlobalSearch.css';

interface FlatItem {
  optionId: string;
  label: string;
  to: string;
}

interface SearchGroup {
  key: keyof SearchResults;
  title: string;
  basePath: string;
}

const GROUPS: SearchGroup[] = [
  { key: 'organizations', title: 'Organizations', basePath: '/organizations' },
  { key: 'contacts', title: 'Contacts', basePath: '/contacts' },
  { key: 'deals', title: 'Deals', basePath: '/deals' },
];

function flattenResults(data: SearchResults | undefined): FlatItem[] {
  if (!data) return [];
  const items: FlatItem[] = [];
  for (const group of GROUPS) {
    for (const hit of data[group.key]) {
      items.push({
        optionId: `search-opt-${group.key}-${hit.id}`,
        label: hit.name,
        to: `${group.basePath}/${hit.id}`,
      });
    }
  }
  return items;
}

export default function GlobalSearch() {
  const navigate = useNavigate();
  const containerRef = useRef<HTMLDivElement>(null);
  const [query, setQuery] = useState('');
  const [debounced, setDebounced] = useState('');
  const [open, setOpen] = useState(false);
  const [activeIndex, setActiveIndex] = useState(-1);

  useEffect(() => {
    const trimmed = query.trim();
    if (!trimmed) return;
    const timer = window.setTimeout(() => setDebounced(trimmed), 150);
    return () => window.clearTimeout(timer);
  }, [query]);

  useEffect(() => {
    function onDocMouseDown(e: MouseEvent) {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    }
    document.addEventListener('mousedown', onDocMouseDown);
    return () => document.removeEventListener('mousedown', onDocMouseDown);
  }, []);

  const searchQuery = useSearch(debounced);
  const flatItems = useMemo(() => flattenResults(searchQuery.data), [searchQuery.data]);
  const showDropdown = open && debounced.length > 0;
  const activeItem =
    activeIndex >= 0 && activeIndex < flatItems.length ? flatItems[activeIndex] : null;

  function selectItem(item: FlatItem) {
    setOpen(false);
    setActiveIndex(-1);
    setQuery('');
    setDebounced('');
    navigate(item.to);
  }

  function handleKeyDown(e: KeyboardEvent<HTMLInputElement>) {
    if (e.key === 'Escape') {
      setOpen(false);
      setActiveIndex(-1);
      return;
    }
    if (!showDropdown || flatItems.length === 0) return;
    if (e.key === 'ArrowDown') {
      e.preventDefault();
      setActiveIndex((prev) => (prev + 1) % flatItems.length);
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      setActiveIndex((prev) => (prev <= 0 ? flatItems.length - 1 : prev - 1));
    } else if (e.key === 'Enter' && activeItem) {
      e.preventDefault();
      selectItem(activeItem);
    }
  }

  const hasResults = flatItems.length > 0;

  return (
    <div ref={containerRef} className="global-search">
      <div className="search-box global-search-box">
        <Search size={15} aria-hidden="true" />
        <input
          type="search"
          role="combobox"
          className="input"
          placeholder="Search..."
          aria-label="Global search"
          aria-autocomplete="list"
          aria-expanded={showDropdown}
          aria-controls="global-search-listbox"
          aria-activedescendant={activeItem?.optionId}
          value={query}
          onChange={(e) => {
            const next = e.target.value;
            setQuery(next);
            if (!next.trim()) setDebounced('');
            setOpen(true);
            setActiveIndex(-1);
          }}
          onFocus={() => {
            if (query.trim()) setOpen(true);
          }}
          onKeyDown={handleKeyDown}
        />
      </div>

      {showDropdown ? (
        <div
          id="global-search-listbox"
          role="listbox"
          aria-label="Search results"
          className="panel global-search-dropdown"
        >
          {searchQuery.isPending ? (
            <div className="global-search-empty">Searching...</div>
          ) : !hasResults ? (
            <div className="global-search-empty">No matches</div>
          ) : (
            GROUPS.map((group) => {
              const hits = searchQuery.data?.[group.key] ?? [];
              if (hits.length === 0) return null;
              return (
                <div
                  key={group.key}
                  className="global-search-group"
                  role="group"
                  aria-label={group.title}
                >
                  <div className="global-search-heading">{group.title}</div>
                  {hits.map((hit) => {
                    const optionId = `search-opt-${group.key}-${hit.id}`;
                    const isSelected = activeItem?.optionId === optionId;
                    return (
                      <button
                        key={optionId}
                        id={optionId}
                        type="button"
                        role="option"
                        aria-selected={isSelected}
                        className={`global-search-option ${isSelected ? 'active' : ''}`}
                        onMouseDown={(e) => e.preventDefault()}
                        onClick={() =>
                          selectItem({
                            optionId,
                            label: hit.name,
                            to: `${group.basePath}/${hit.id}`,
                          })
                        }
                      >
                        {hit.name}
                      </button>
                    );
                  })}
                </div>
              );
            })
          )}
        </div>
      ) : null}
    </div>
  );
}
