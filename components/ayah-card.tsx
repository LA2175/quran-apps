'use client';
import Link from 'next/link';
import { Ayah } from '@/lib/types';
import { getRecallStatus } from '@/lib/recall-engine';

interface Props {
  ayah: Ayah;
  showLink?: boolean;
}

export function AyahCard({ ayah, showLink = true }: Props) {
  const status = getRecallStatus(ayah.recallScore, ayah.attempts);

  const card = (
    <div className="rounded-xl px-4 py-3 flex items-center justify-between gap-3"
      style={{ background: 'var(--bg-card)', border: '1px solid var(--border)' }}>
      <div className="flex-1 min-w-0">
        <div style={{ fontWeight: 700, fontSize: 16, color: 'var(--text-primary)', fontVariantNumeric: 'tabular-nums' }}>
          {ayah.reference}
        </div>
        {ayah.theme && (
          <div style={{ fontSize: 13, color: 'var(--text-secondary)', marginTop: 2 }}>
            {ayah.theme}
          </div>
        )}
        {ayah.arabicText && (
          <div className="arabic-text mt-2 line-clamp-1"
            style={{ fontSize: 16, color: 'var(--text-primary)', direction: 'rtl' }}>
            {ayah.arabicText}
          </div>
        )}
      </div>
      <div className="flex flex-col items-end gap-1 shrink-0">
        <span style={{ fontSize: 18 }}>{status.dot}</span>
        <span style={{ fontSize: 11, color: status.color, fontWeight: 500 }}>
          {status.label}
        </span>
      </div>
    </div>
  );

  if (showLink) {
    return (
      <Link href={`/ayat/${ayah.id}`} className="block" style={{ textDecoration: 'none' }}>
        {card}
      </Link>
    );
  }
  return card;
}
