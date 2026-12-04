import type { BaseRecord } from '../../shared/model.ts';

export const ROLES = ['Administrador', 'Socio', 'Asociado', 'Practicante', 'Asistente'] as const;
export type Role = (typeof ROLES)[number];

export type Permission = 'finance' | 'security' | 'settings' | 'delete' | 'team';

const MATRIX: Record<Role, Permission[]> = {
  Administrador: ['finance', 'security', 'settings', 'delete', 'team'],
  Socio: ['finance', 'security', 'settings', 'delete', 'team'],
  Asociado: ['delete'],
  Practicante: [],
  Asistente: ['finance'],
};

export const PERMISSION_LABELS: Record<Permission, string> = {
  finance: 'Finanzas y honorarios',
  security: 'Seguridad y auditoría',
  settings: 'Configuración',
  delete: 'Eliminar registros',
  team: 'Gestionar equipo',
};

export function can(user: BaseRecord | undefined, perm: Permission): boolean {
  if (!user) return true; // Sin equipo configurado todavía: acceso completo.
  const role = (user.role as Role) ?? 'Asociado';
  return (MATRIX[role] ?? []).includes(perm);
}

export function permissionsOf(role: Role): Permission[] {
  return MATRIX[role] ?? [];
}
