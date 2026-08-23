'use client';
import { RecallGrade } from '@/lib/types';

interface Props {
  onGrade: (grade: RecallGrade) => void;
  disabled?: boolean;
}

const grades: { grade: RecallGrade; label: string; sub: string; color: string; bg: string }[] = [
  { grade: 'lupa', label: 'LUPA', sub: 'Tidak ingat', color: 'var(--danger)', bg: 'var(--danger-light)' },
  { grade: 'teragak-agak', label: 'TERAGAK', sub: 'Kurang pasti', color: 'var(--warning)', bg: 'var(--warning-light)' },
  { grade: 'ingat', label: 'INGAT', sub: 'Jelas ingat', color: 'var(--success)', bg: 'var(--success-light)' },
];

export function RecallButtons({ onGrade, disabled }: Props) {
  return (
    <div className="flex gap-2">
      {grades.map(g => (
        <button key={g.grade} onClick={() => onGrade(g.grade)} disabled={disabled}
          className="flex-1 rounded-xl py-4 flex flex-col items-center gap-1 font-semibold"
          style={{ background: g.bg, color: g.color, border: `1.5px solid ${g.color}20`, fontSize: 12 }}>
          <span style={{ fontSize: 14, fontWeight: 800, letterSpacing: '0.02em' }}>{g.label}</span>
          <span style={{ fontSize: 11, fontWeight: 400, color: g.color, opacity: 0.8 }}>{g.sub}</span>
        </button>
      ))}
    </div>
  );
}
