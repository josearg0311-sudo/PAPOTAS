import type { BaseRecord } from '../../shared/model.ts';
import { businessDaysUntil, computeDueDate, type ComputeMode, today } from './dates.ts';

export function dueOf(d: BaseRecord, extra: string[]): string {
  if (typeof d.dueDate === 'string' && d.dueDate) return d.dueDate;
  return computeDueDate(String(d.startDate ?? today()), Number(d.days) || 0, (d.mode as ComputeMode) ?? 'habiles', extra);
}

export type Tone = 'danger' | 'warn' | 'ok' | 'info' | '';

/** Semáforo del plazo. */
export function deadlineState(d: BaseRecord, extra: string[]): { left: number; tone: Tone; label: string; color: string; overdue: boolean } {
  if (d.status === 'Cumplido') return { left: 0, tone: 'ok', label: 'Cumplido', color: 'var(--ok)', overdue: false };
  if (d.status === 'No aplica') return { left: 0, tone: '', label: 'No aplica', color: '#9aa4ae', overdue: false };
  const due = dueOf(d, extra);
  const left = businessDaysUntil(due, extra);
  if (left < 0) return { left, tone: 'danger', label: `Vencido hace ${-left} d.h.`, color: 'var(--danger)', overdue: true };
  if (left === 0) return { left, tone: 'danger', label: 'Vence hoy', color: 'var(--danger)', overdue: false };
  if (left <= 2) return { left, tone: 'warn', label: `Faltan ${left} d.h.`, color: '#d08a1e', overdue: false };
  return { left, tone: 'info', label: `Faltan ${left} d.h.`, color: 'var(--ok)', overdue: false };
}
