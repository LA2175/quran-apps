'use client';

interface Props {
  title?: string;
  message: string;
  action?: { label: string; onClick: () => void };
}

export function EmptyState({ title = 'Tiada ayat', message, action }: Props) {
  return (
    <div className="flex flex-col items-center justify-center py-16 px-6 text-center">
      <div style={{ fontSize: 48, marginBottom: 16 }}>📖</div>
      <h3 style={{ fontWeight: 700, fontSize: 18, color: 'var(--text-primary)', marginBottom: 8 }}>
        {title}
      </h3>
      <p style={{ color: 'var(--text-secondary)', fontSize: 14, lineHeight: 1.6, marginBottom: 20 }}>
        {message}
      </p>
      {action && (
        <button onClick={action.onClick}
          className="px-6 py-3 rounded-xl font-semibold text-sm"
          style={{ background: 'var(--accent)', color: '#fff' }}>
          {action.label}
        </button>
      )}
    </div>
  );
}
