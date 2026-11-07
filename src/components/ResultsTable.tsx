import {
  createColumnHelper,
  createSortedRowModel,
  rowSortingFeature,
  sortFn_alphanumeric,
  sortFn_basic,
  tableFeatures,
  useTable,
  type ColumnDef,
  type RowData,
} from '@tanstack/react-table'
import { mean, median } from '../lib/stats'

/**
 * Table features are opt-in in TanStack Table v9: only sorting is
 * registered here, so only sorting code ends up in the bundle and only
 * sorting APIs exist on the table's types. Declared once, at module
 * scope, so its identity never changes between renders.
 */
export const resultFeatures = tableFeatures({
  rowSortingFeature,
  sortedRowModel: createSortedRowModel(),
  sortFns: { basic: sortFn_basic, alphanumeric: sortFn_alphanumeric },
})

type Features = typeof resultFeatures

/** Typed column helper for one demo's trial type. */
export const resultColumns = <TData extends RowData>() => createColumnHelper<Features, TData>()

export type ResultColumn<TData extends RowData> = ColumnDef<Features, TData, any>

export type Summary<TData> = {
  /** Column id the summary sits under (the accessor key). */
  column: string
  values: (rows: readonly TData[]) => number[]
  format: (value: number) => string
  /** Hide the median for values where it means little, such as a percentage correct. */
  meanOnly?: boolean
}

type ResultsTableProps<TData extends RowData> = {
  caption: string
  data: TData[]
  columns: ResultColumn<TData>[]
  summaries?: Summary<TData>[]
}

const sortLabel = { asc: 'ascending', desc: 'descending' } as const

export function ResultsTable<TData extends RowData>({ caption, data, columns, summaries = [] }: ResultsTableProps<TData>) {
  // sortDescFirst: false so the first click always sorts ascending, for every column type.
  const table = useTable({ features: resultFeatures, columns, data, sortDescFirst: false })

  if (data.length === 0) {
    return (
      <p className="rounded-lg border border-dashed border-edge p-6 text-center text-muted">
        No trials yet. Your results will appear here as a sortable table.
      </p>
    )
  }

  const headers = table.getHeaderGroups()[0]?.headers ?? []

  return (
    <div className="overflow-x-auto rounded-lg border border-line bg-surface">
      <table className="w-full border-collapse text-left text-sm tabular-nums">
        <caption className="px-4 pt-4 pb-2 text-left text-muted">
          {caption} Select a column heading to sort.
        </caption>
        <thead>
          {table.getHeaderGroups().map((group) => (
            <tr key={group.id} className="border-b border-line">
              {group.headers.map((header) => {
                const sorted = header.column.getIsSorted()
                return (
                  <th
                    key={header.id}
                    scope="col"
                    aria-sort={sorted ? sortLabel[sorted] : 'none'}
                    className="px-4 py-2 font-semibold"
                  >
                    {header.isPlaceholder ? null : (
                      <button
                        type="button"
                        onClick={header.column.getToggleSortingHandler()}
                        className="inline-flex items-center gap-1 rounded-sm hover:text-accent"
                      >
                        <table.FlexRender header={header} />
                        <span aria-hidden="true" className="w-3 text-muted">
                          {sorted === 'asc' ? '▲' : sorted === 'desc' ? '▼' : ''}
                        </span>
                      </button>
                    )}
                  </th>
                )
              })}
            </tr>
          ))}
        </thead>
        <tbody>
          {table.getRowModel().rows.map((row) => (
            <tr key={row.id} className="border-b border-line last:border-0 even:bg-paper">
              {row.getAllCells().map((cell) => (
                <td key={cell.id} className="px-4 py-2">
                  <table.FlexRender cell={cell} />
                </td>
              ))}
            </tr>
          ))}
        </tbody>
        {summaries.length > 0 && (
          <tfoot className="border-t-2 border-edge bg-sunken">
            {(
              [
                ['Mean', mean],
                ['Median', median],
              ] as const
            ).map(([label, statistic]) => (
              <tr key={label}>
                {headers.map((header, index) => {
                  const found = summaries.find((s) => s.column === header.column.id)
                  const summary = found?.meanOnly && label === 'Median' ? undefined : found
                  const value = summary ? statistic(summary.values(data)) : undefined
                  if (index === 0) {
                    return (
                      <th key={header.id} scope="row" className="px-4 py-2 font-semibold">
                        {label}
                      </th>
                    )
                  }
                  return (
                    <td key={header.id} className="px-4 py-2 font-semibold">
                      {summary && value !== undefined ? summary.format(value) : ''}
                    </td>
                  )
                })}
              </tr>
            ))}
          </tfoot>
        )}
      </table>
    </div>
  )
}
