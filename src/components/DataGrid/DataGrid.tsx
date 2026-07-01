'use client';

import { useRef, useCallback } from 'react';
import { flexRender, getCoreRowModel, useReactTable } from '@tanstack/react-table';
import { useVirtualizer } from '@tanstack/react-virtual';
import type { Stock } from '@/types/stock';
import { stockColumns } from './columns';
import { useStockStore } from '@/stores/stockStore';
import { clsx } from '@/lib/format';

const ROW_HEIGHT = 36;
const OVERSCAN = 12;

interface DataGridProps {
  stocks: Stock[];
  selectedSymbol: string | null;
  onSelectStock: (symbol: string) => void;
}

export function DataGrid({ stocks, selectedSymbol, onSelectStock }: DataGridProps) {
  const parentRef = useRef<HTMLDivElement>(null);
  const sortConfig = useStockStore((s) => s.sortConfig);
  const setSortConfig = useStockStore((s) => s.setSortConfig);

  const table = useReactTable({
    data: stocks,
    columns: stockColumns,
    getCoreRowModel: getCoreRowModel(),
    getRowId: (row) => row.symbol,
  });

  const { rows } = table.getRowModel();

  const virtualizer = useVirtualizer({
    count: rows.length,
    getScrollElement: () => parentRef.current,
    estimateSize: () => ROW_HEIGHT,
    overscan: OVERSCAN,
  });

  const virtualRows = virtualizer.getVirtualItems();
  const paddingTop = virtualRows.length > 0 ? virtualRows[0].start : 0;
  const paddingBottom = virtualRows.length > 0 ? virtualizer.getTotalSize() - virtualRows[virtualRows.length - 1].end : 0;

  const handleSort = useCallback(
    (field: keyof Stock) => {
      if (sortConfig.column === field) {
        setSortConfig({ column: field, direction: sortConfig.direction === 'asc' ? 'desc' : 'asc' });
      } else {
        setSortConfig({ column: field, direction: 'desc' });
      }
    },
    [sortConfig, setSortConfig],
  );

  return (
    <div className="flex flex-col h-full bg-bg-surface rounded-lg border border-border overflow-hidden">
      <div
        ref={parentRef}
        role="grid"
        aria-label="Stock Screener Results"
        aria-rowcount={rows.length}
        className="flex-1 overflow-auto"
      >
        <table className="w-full border-collapse table-fixed">
          <thead className="sticky top-0 z-10 bg-bg-raised border-b border-border">
            {table.getHeaderGroups().map((headerGroup) => (
              <tr key={headerGroup.id}>
                {headerGroup.headers.map((header) => {
                  const field = header.column.id as keyof Stock;
                  const isSorted = sortConfig.column === field;
                  return (
                    <th
                      key={header.id}
                      role="columnheader"
                      aria-sort={isSorted ? (sortConfig.direction === 'asc' ? 'ascending' : 'descending') : 'none'}
                      style={{ width: header.getSize() }}
                      className="text-left px-2 py-2 text-[11px] font-semibold uppercase tracking-wider text-ink-faint select-none cursor-pointer hover:text-ink-muted"
                      onClick={() => handleSort(field)}
                    >
                      <span className="flex items-center gap-1">
                        {flexRender(header.column.columnDef.header, header.getContext())}
                        {isSorted && <span className="text-accent-bright">{sortConfig.direction === 'asc' ? '↑' : '↓'}</span>}
                      </span>
                    </th>
                  );
                })}
              </tr>
            ))}
          </thead>
          <tbody>
            {paddingTop > 0 && (
              <tr>
                <td style={{ height: paddingTop }} colSpan={stockColumns.length} />
              </tr>
            )}
            {virtualRows.map((virtualRow) => {
              const row = rows[virtualRow.index];
              const isSelected = row.original.symbol === selectedSymbol;
              return (
                <tr
                  key={row.id}
                  role="row"
                  onClick={() => onSelectStock(row.original.symbol)}
                  style={{ height: ROW_HEIGHT }}
                  className={clsx(
                    'cursor-pointer border-b border-border-subtle transition-colors',
                    isSelected ? 'bg-accent/10' : virtualRow.index % 2 === 0 ? 'bg-transparent' : 'bg-white/[0.015]',
                    !isSelected && 'hover:bg-white/[0.04]',
                  )}
                >
                  {row.getVisibleCells().map((cell) => (
                    <td key={cell.id} role="gridcell" className="px-2 align-middle overflow-hidden">
                      {flexRender(cell.column.columnDef.cell, cell.getContext())}
                    </td>
                  ))}
                </tr>
              );
            })}
            {paddingBottom > 0 && (
              <tr>
                <td style={{ height: paddingBottom }} colSpan={stockColumns.length} />
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
