'use client';

import { useMemo, useState } from 'react';
import { useStockStore } from '@/stores/stockStore';
import { FILTER_DEFINITIONS, CATEGORIES, type FilterDefinition } from './filterDefinitions';
import { FILTER_PRESETS } from '@/lib/filterEngine';
import { clsx } from '@/lib/format';
import type { FilterConfig } from '@/types/stock';

interface FilterPanelProps {
  filteredCount: number;
  totalCount: number;
}

export function FilterPanel({ filteredCount, totalCount }: FilterPanelProps) {
  const activeFilters = useStockStore((s) => s.activeFilters);
  const addFilter = useStockStore((s) => s.addFilter);
  const removeFilter = useStockStore((s) => s.removeFilter);
  const clearAllFilters = useStockStore((s) => s.clearAllFilters);
  const applyPresetFilters = useStockStore((s) => s.applyPresetFilters);
  const watchlistOnly = useStockStore((s) => s.watchlistOnly);
  const setWatchlistOnly = useStockStore((s) => s.setWatchlistOnly);

  const [openCategories, setOpenCategories] = useState<Set<string>>(new Set(['Fundamentals']));

  const activeByDefId = useMemo(() => {
    const map = new Map<string, FilterConfig>();
    for (const f of activeFilters) map.set(f.id, f);
    return map;
  }, [activeFilters]);

  function toggleCategory(cat: string) {
    setOpenCategories((prev) => {
      const next = new Set(prev);
      if (next.has(cat)) next.delete(cat);
      else next.add(cat);
      return next;
    });
  }

  function setRangeFilter(def: FilterDefinition, min: number, max: number) {
    removeFilter(def.id);
    addFilter({ id: def.id, label: def.label, field: def.field, operator: 'between', value: [min, max], enabled: true });
  }

  function toggleMultiSelectOption(def: FilterDefinition, option: string) {
    const existing = activeByDefId.get(def.id);
    const current = (existing?.value as string[]) ?? [];
    const next = current.includes(option) ? current.filter((o) => o !== option) : [...current, option];
    removeFilter(def.id);
    if (next.length > 0) {
      addFilter({ id: def.id, label: def.label, field: def.field, operator: 'in', value: next, enabled: true });
    }
  }

  function setSelectFilter(def: FilterDefinition, option: string) {
    const existing = activeByDefId.get(def.id);
    removeFilter(def.id);
    if (existing?.value !== option) {
      addFilter({ id: def.id, label: def.label, field: def.field, operator: 'eq', value: option, enabled: true });
    }
  }

  const totalActive = activeFilters.length + (watchlistOnly ? 1 : 0);

  return (
    <div className="flex flex-col h-full w-80 bg-bg-surface border-r border-border overflow-hidden">
      <div className="p-3 border-b border-border">
        <div className="flex items-center justify-between mb-2">
          <h2 className="font-display text-sm font-semibold text-ink">Filters</h2>
          {totalActive > 0 && (
            <span className="text-[11px] font-mono bg-accent/20 text-accent-bright px-1.5 py-0.5 rounded-full">{totalActive} active</span>
          )}
        </div>
        <p className="text-xs text-ink-muted" role="status" aria-live="polite">
          Showing <span className="text-ink font-mono">{filteredCount.toLocaleString('en-IN')}</span> of{' '}
          <span className="font-mono">{totalCount.toLocaleString('en-IN')}</span> stocks
        </p>
        {totalActive > 0 && (
          <button
            onClick={() => {
              clearAllFilters();
              setWatchlistOnly(false);
            }}
            className="mt-2 text-xs text-negative hover:text-negative-dark transition-colors"
          >
            Clear all filters
          </button>
        )}
      </div>

      {/* Active filter chips */}
      {activeFilters.length > 0 && (
        <div className="flex flex-wrap gap-1.5 p-2 border-b border-border-subtle" aria-live="polite">
          {activeFilters.map((f) => (
            <span key={f.id} className="flex items-center gap-1 text-[11px] bg-bg-raised border border-border rounded-full px-2 py-0.5 text-ink-muted">
              {f.label}
              <button onClick={() => removeFilter(f.id)} aria-label={`Remove ${f.label} filter`} className="text-ink-faint hover:text-negative">
                ×
              </button>
            </span>
          ))}
        </div>
      )}

      {/* Presets */}
      <div className="p-3 border-b border-border-subtle">
        <p className="text-[11px] uppercase tracking-wider text-ink-faint mb-2">Saved Screeners</p>
        <div className="flex flex-col gap-1.5">
          {FILTER_PRESETS.map((preset) => (
            <button
              key={preset.id}
              onClick={() => {
                const filters: FilterConfig[] = preset.filters.map((f, i) => ({ ...f, id: `${preset.id}-${i}`, enabled: true }));
                applyPresetFilters(filters);
              }}
              title={preset.description}
              className="text-left text-xs px-2 py-1.5 rounded bg-bg-raised hover:bg-accent/15 hover:text-accent-bright border border-border text-ink-muted transition-colors"
            >
              {preset.name}
            </button>
          ))}
        </div>
      </div>

      <div className="flex-1 overflow-y-auto">
        {CATEGORIES.map((cat) => {
          const defs = FILTER_DEFINITIONS.filter((d) => d.category === cat);
          const isOpen = openCategories.has(cat);
          return (
            <div key={cat} className="border-b border-border-subtle">
              <button
                onClick={() => toggleCategory(cat)}
                className="w-full flex items-center justify-between px-3 py-2 text-xs font-semibold uppercase tracking-wider text-ink-muted hover:text-ink transition-colors"
              >
                {cat}
                <span className={clsx('transition-transform text-ink-faint', isOpen && 'rotate-90')}>›</span>
              </button>
              {isOpen && (
                <div className="px-3 pb-3 flex flex-col gap-3">
                  {defs.map((def) => (
                    <FilterControl
                      key={def.id}
                      def={def}
                      active={activeByDefId.get(def.id)}
                      watchlistOnly={watchlistOnly}
                      setWatchlistOnly={setWatchlistOnly}
                      onSetRange={setRangeFilter}
                      onToggleMultiSelect={toggleMultiSelectOption}
                      onSetSelect={setSelectFilter}
                    />
                  ))}
                </div>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}

function FilterControl({
  def,
  active,
  watchlistOnly,
  setWatchlistOnly,
  onSetRange,
  onToggleMultiSelect,
  onSetSelect,
}: {
  def: FilterDefinition;
  active?: FilterConfig;
  watchlistOnly: boolean;
  setWatchlistOnly: (v: boolean) => void;
  onSetRange: (def: FilterDefinition, min: number, max: number) => void;
  onToggleMultiSelect: (def: FilterDefinition, option: string) => void;
  onSetSelect: (def: FilterDefinition, option: string) => void;
}) {
  const inputId = `filter-${def.id}`;

  if (def.type === 'boolean') {
    return (
      <label htmlFor={inputId} className="flex items-center justify-between text-xs text-ink-muted cursor-pointer">
        {def.label}
        <input
          id={inputId}
          type="checkbox"
          checked={watchlistOnly}
          onChange={(e) => setWatchlistOnly(e.target.checked)}
          className="accent-accent w-4 h-4"
        />
      </label>
    );
  }

  if (def.type === 'range') {
    const [min, max] = (active?.value as number[]) ?? [def.min ?? 0, def.max ?? 100];
    return (
      <div>
        <label htmlFor={inputId} className="block text-xs text-ink-muted mb-1">
          {def.label}
        </label>
        <div className="flex items-center gap-1.5">
          <input
            id={inputId}
            type="number"
            value={min}
            step={def.step}
            aria-label={`${def.label} minimum`}
            onChange={(e) => onSetRange(def, Number(e.target.value), max)}
            className="w-full bg-bg-inset border border-border rounded px-1.5 py-1 text-xs font-mono text-ink"
          />
          <span className="text-ink-faint text-xs">to</span>
          <input
            type="number"
            value={max}
            step={def.step}
            aria-label={`${def.label} maximum`}
            onChange={(e) => onSetRange(def, min, Number(e.target.value))}
            className="w-full bg-bg-inset border border-border rounded px-1.5 py-1 text-xs font-mono text-ink"
          />
        </div>
      </div>
    );
  }

  if (def.type === 'multiselect') {
    const selected = (active?.value as string[]) ?? [];
    return (
      <div>
        <p className="text-xs text-ink-muted mb-1 flex items-center justify-between">
          {def.label}
          {selected.length > 0 && <span className="text-accent-bright text-[10px]">{selected.length} selected</span>}
        </p>
        <div className="flex flex-wrap gap-1">
          {def.options!.map((opt) => {
            const isSelected = selected.includes(opt);
            return (
              <button
                key={opt}
                onClick={() => onToggleMultiSelect(def, opt)}
                className={clsx(
                  'text-[11px] px-2 py-0.5 rounded-full border transition-colors',
                  isSelected ? 'bg-accent/20 border-accent-bright text-accent-bright' : 'bg-bg-inset border-border text-ink-faint hover:text-ink-muted',
                )}
              >
                {opt}
              </button>
            );
          })}
        </div>
      </div>
    );
  }

  // select
  const selectedValue = active?.value as string | undefined;
  return (
    <div>
      <p className="text-xs text-ink-muted mb-1">{def.label}</p>
      <div className="flex flex-wrap gap-1" role="radiogroup" aria-label={def.label}>
        {def.options!.map((opt) => (
          <button
            key={opt}
            role="radio"
            aria-checked={selectedValue === opt}
            onClick={() => onSetSelect(def, opt)}
            className={clsx(
              'text-[11px] px-2 py-0.5 rounded-full border transition-colors',
              selectedValue === opt ? 'bg-accent/20 border-accent-bright text-accent-bright' : 'bg-bg-inset border-border text-ink-faint hover:text-ink-muted',
            )}
          >
            {opt}
          </button>
        ))}
      </div>
    </div>
  );
}
