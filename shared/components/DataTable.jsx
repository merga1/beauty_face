import { EmptyState } from './EmptyState.jsx';

/**
 * Responsive data table: renders standard table on desktop/tablet and a
 * stacked key-value card list on narrow mobile viewports (<= 720px).
 */
export function DataTable({
  columns,
  rows,
  rowKey = (row) => row.id,
  emptyTitle = 'Nothing here yet',
  emptyDescription = 'Use the action above to add your first record.',
  emptyIcon = '✦',
  stackOnMobile = true,
}) {
  if (!rows.length) {
    return <EmptyState icon={emptyIcon} title={emptyTitle} description={emptyDescription} />;
  }

  return (
    <>
      <div className={`bf-table-wrap ${stackOnMobile ? 'bf-table-wrap--stacked' : ''}`}>
        <table className="bf-table">
          <thead>
            <tr>
              {columns.map((column) => (
                <th key={column.key} className={column.headerClassName || ''}>
                  {column.label}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {rows.map((row) => (
              <tr key={rowKey(row)}>
                {columns.map((column) => (
                  <td key={column.key} className={column.className || ''}>
                    {column.render(row)}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {stackOnMobile && (
        <div className="bf-table-cards" role="list">
          {rows.map((row) => (
            <article className="bf-table-card" key={rowKey(row)} role="listitem">
              {columns.map((column) => {
                const content = column.render(row);
                if (content === null || content === undefined) return null;
                return (
                  <div className="bf-table-card-row" key={column.key}>
                    {column.label ? (
                      <>
                        <span className="bf-table-card-label">{column.label}</span>
                        <div className="bf-table-card-value">{content}</div>
                      </>
                    ) : (
                      <div style={{ width: '100%' }}>{content}</div>
                    )}
                  </div>
                );
              })}
            </article>
          ))}
        </div>
      )}
    </>
  );
}
