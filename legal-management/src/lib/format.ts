export function money(amount: unknown, currency: string = 'PEN'): string {
  const n = Number(amount) || 0;
  const sym = currency === 'USD' ? 'US$' : 'S/';
  return `${sym} ${n.toLocaleString('es-PE', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
}

export function uid(prefix = ''): string {
  const rnd = crypto.getRandomValues(new Uint8Array(10));
  const s = Array.from(rnd, (b) => b.toString(36).padStart(2, '0')).join('').slice(0, 14);
  return `${prefix}${Date.now().toString(36)}${s}`;
}

export function initials(name: string): string {
  return (
    name
      .split(/\s+/)
      .filter(Boolean)
      .slice(0, 2)
      .map((w) => w[0]!.toUpperCase())
      .join('') || '?'
  );
}

export function normalize(s: unknown): string {
  return String(s ?? '')
    .toLowerCase()
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '');
}

export function toCSV(rows: Record<string, unknown>[], columns: { key: string; label: string }[]): string {
  const esc = (v: unknown) => {
    const s = v == null ? '' : String(v);
    return /[",\n;]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
  };
  return [columns.map((c) => esc(c.label)).join(','), ...rows.map((r) => columns.map((c) => esc(r[c.key])).join(','))].join('\n');
}

export function download(filename: string, content: string, type = 'text/plain'): void {
  const blob = new Blob([type.includes('csv') ? '﻿' + content : content], { type });
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob);
  a.download = filename;
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 2000);
}

export async function sha256(text: string): Promise<string> {
  const buf = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(text));
  return Array.from(new Uint8Array(buf), (b) => b.toString(16).padStart(2, '0')).join('');
}

/** Enlace de WhatsApp con mensaje listo (números peruanos de 9 dígitos reciben el prefijo 51). */
export function waLink(phone: unknown, text: string): string | null {
  const p = String(phone ?? '').replace(/\D/g, '');
  if (p.length < 7) return null;
  return `https://wa.me/${p.length === 9 ? '51' + p : p}?text=${encodeURIComponent(text)}`;
}
