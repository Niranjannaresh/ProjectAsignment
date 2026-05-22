import React, { useRef, useMemo, useEffect, useState } from 'react';
import { List } from 'react-virtualized';
import 'react-virtualized/styles.css';

function VirtualTable({ rows, columns, rowHeight = 52, headerHeight = 44, maxHeight = 600, overscanRowCount = 10 }) {
  const containerRef = useRef(null);
  const listRef = useRef();
  const [containerWidth, setContainerWidth] = useState(800);

  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;
    const resizeObserver = new ResizeObserver((entries) => {
      for (const entry of entries) {
        setContainerWidth(entry.contentRect.width - 2);
      }
    });
    resizeObserver.observe(el);
    return () => resizeObserver.disconnect();
  }, []);

  const rowRenderer = ({ index, key, style }) => {
    const row = rows[index];
    return (
      <div
        key={key}
        style={{ ...style, display: 'flex', alignItems: 'center', borderBottom: '1px solid var(--gray-100)', padding: '0 4px' }}
        onMouseEnter={(e) => { e.currentTarget.style.background = 'var(--gray-50)'; }}
        onMouseLeave={(e) => { e.currentTarget.style.background = 'transparent'; }}
      >
        {columns.map((col) => (
          <div
            key={col.key}
            style={{
              ...col.style,
              padding: '4px 12px',
              fontSize: '0.9rem',
              overflow: 'hidden',
              textOverflow: 'ellipsis',
              whiteSpace: 'nowrap',
              display: 'flex',
              alignItems: 'center',
              gap: 4,
            }}
          >
            {col.render ? col.render(row) : row[col.key]}
          </div>
        ))}
      </div>
    );
  };

  const headerStyle = useMemo(() => ({
    display: 'flex',
    borderBottom: '2px solid var(--gray-200)',
    height: headerHeight,
    alignItems: 'center',
    padding: '0 4px',
    background: 'white',
  }), [headerHeight]);

  if (!rows || rows.length === 0) return null;

  return (
    <div ref={containerRef} style={{ border: '1px solid var(--gray-200)', borderRadius: 'var(--radius)', overflow: 'hidden' }}>
      <div style={headerStyle}>
        {columns.map((col) => (
          <div
            key={col.key}
            style={{
              ...col.style,
              padding: '8px 12px',
              fontSize: '0.8rem',
              fontWeight: 600,
              textTransform: 'uppercase',
              letterSpacing: '0.05em',
              color: 'var(--gray-500)',
              overflow: 'hidden',
              textOverflow: 'ellipsis',
              whiteSpace: 'nowrap',
            }}
          >
            {col.label}
          </div>
        ))}
      </div>
      <div style={{ minHeight: 200 }}>
        <List
          ref={listRef}
          width={containerWidth}
          height={Math.min(rows.length * rowHeight + 8, maxHeight)}
          rowCount={rows.length}
          rowHeight={rowHeight}
          rowRenderer={rowRenderer}
          overscanRowCount={overscanRowCount}
          style={{ outline: 'none' }}
        />
      </div>
    </div>
  );
}

export default React.memo(VirtualTable);
