export function SkeletonBox({ width = '100%', height = 18, radius, className = '', style }) {
  return (
    <span
      className={`bf-skeleton ${className}`.trim()}
      aria-hidden="true"
      style={{
        display: 'block',
        width,
        height,
        ...(radius !== undefined ? { borderRadius: radius } : {}),
        ...style,
      }}
    />
  );
}

export function ProductGridSkeleton({ count = 4 }) {
  return (
    <div className="product-grid" aria-busy="true" aria-label="Loading products">
      {Array.from({ length: count }).map((_, index) => (
        <div key={index} className="product-card" style={{ pointerEvents: 'none' }}>
          <SkeletonBox height={250} radius={0} />
          <div style={{ padding: 18, display: 'grid', gap: 10 }}>
            <SkeletonBox width="42%" height={14} />
            <SkeletonBox width="78%" height={22} />
            <SkeletonBox width="60%" height={14} />
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginTop: 8 }}>
              <SkeletonBox width="32%" height={20} />
              <SkeletonBox width="36%" height={40} radius={8} />
            </div>
          </div>
        </div>
      ))}
    </div>
  );
}

export function TableSkeleton({ rows = 5, columns = 5 }) {
  return (
    <div className="bf-table-wrap" aria-busy="true" aria-label="Loading records">
      <div style={{ padding: 18, display: 'grid', gap: 16 }}>
        {Array.from({ length: rows }).map((_, rowIndex) => (
          <div
            key={rowIndex}
            style={{
              display: 'grid',
              gridTemplateColumns: `repeat(${columns}, minmax(0, 1fr))`,
              gap: 14,
              alignItems: 'center',
            }}
          >
            {Array.from({ length: columns }).map((__, colIndex) => (
              <SkeletonBox key={colIndex} height={18} width={colIndex === 0 ? '85%' : '68%'} />
            ))}
          </div>
        ))}
      </div>
    </div>
  );
}
