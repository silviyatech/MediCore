
import type { ReactNode } from "react";

export interface TableColumn<T> {
  key: keyof T | string;
  header: string;
  render?: (row: T) => ReactNode;
  className?: string;
}

interface DataTableProps<T> {
  columns: TableColumn<T>[];
  data: T[];
  keyField: keyof T;
  emptyMessage?: string;
}

function DataTable<T>({
  columns,
  data,
  keyField,
  emptyMessage = "No records found.",
}: DataTableProps<T>) {
  return (
    <div className="w-full overflow-x-auto rounded-xl border border-[#E3EBE4]">
      <table className="w-full min-w-[600px] border-collapse text-left">
        <thead className="bg-[#F1F7F1]">
          <tr>
            {columns.map((column) => (
              <th
                key={String(column.key)}
                className={`px-5 py-3 text-xs font-semibold uppercase tracking-wide text-[#718078] ${column.className || ""}`}
              >
                {column.header}
              </th>
            ))}
          </tr>
        </thead>

        <tbody className="divide-y divide-[#E3EBE4] bg-white">
          {data.length > 0 ? (
            data.map((row) => (
              <tr
                key={String(row[keyField])}
                className="transition-colors hover:bg-[#F8FBF8]"
              >
                {columns.map((column) => (
                  <td
                    key={String(column.key)}
                    className={`px-5 py-4 text-sm text-[#26352D] ${column.className || ""}`}
                  >
                    {column.render
                      ? column.render(row)
                      : String(
                          (row as Record<string, unknown>)[
                            String(column.key)
                          ] ?? "-"
                        )}
                  </td>
                ))}
              </tr>
            ))
          ) : (
            <tr>
              <td
                colSpan={columns.length}
                className="px-5 py-10 text-center text-sm text-[#718078]"
              >
                {emptyMessage}
              </td>
            </tr>
          )}
        </tbody>
      </table>
    </div>
  );
}

export default DataTable;
