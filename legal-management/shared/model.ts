// Modelo de datos compartido entre el frontend y la Netlify Function.

export const APP_ID = 'legal-management';
export const SCHEMA_VERSION = 1;

export interface BaseRecord {
  id: string;
  createdAt: string;
  updatedAt: string;
  /** Marca de borrado lógico: el registro se conserva para que el borrado se sincronice. */
  deletedAt?: string | null;
  /** Dispositivo que hizo el último cambio (desempate en la fusión). */
  updatedBy?: string;
  [key: string]: unknown;
}

export const COLLECTIONS = [
  'clients',
  'matters',
  'cases',
  'procedures',
  'actions',
  'notifications',
  'deadlines',
  'events',
  'documents',
  'fees',
  'payments',
  'expenses',
  'team',
  'tasks',
  'notes',
  'audit',
] as const;

export type CollectionName = (typeof COLLECTIONS)[number];

export type Collections = Record<CollectionName, BaseRecord[]>;

export interface Settings {
  firmName: string;
  firmRuc: string;
  firmAddress: string;
  firmPhone: string;
  firmEmail: string;
  currency: 'PEN' | 'USD';
  /** Días inhábiles adicionales (AAAA-MM-DD): feriados regionales, suspensiones del PJ, etc. */
  extraHolidays: string[];
  matterTypes: string[];
  lockMinutes: number;
  updatedAt: string;
  updatedBy?: string;
}

export interface Dataset {
  app: typeof APP_ID;
  schema: number;
  revision: number;
  updatedAt: string;
  settings: Settings;
  collections: Collections;
}

export const DEFAULT_MATTERS = [
  'Civil',
  'Penal',
  'Laboral',
  'Familia',
  'Comercial',
  'Constitucional',
  'Contencioso administrativo',
  'Tributario',
  'Administrativo',
  'Arbitraje',
  'Propiedad intelectual',
  'Consumidor',
];

export function defaultSettings(now = new Date(0).toISOString()): Settings {
  return {
    firmName: 'Estudio Jurídico',
    firmRuc: '',
    firmAddress: '',
    firmPhone: '',
    firmEmail: '',
    currency: 'PEN',
    extraHolidays: [],
    matterTypes: [...DEFAULT_MATTERS],
    lockMinutes: 15,
    updatedAt: now,
  };
}

export function emptyCollections(): Collections {
  const c = {} as Collections;
  for (const name of COLLECTIONS) c[name] = [];
  return c;
}

export function emptyDataset(): Dataset {
  return {
    app: APP_ID,
    schema: SCHEMA_VERSION,
    revision: 0,
    updatedAt: new Date(0).toISOString(),
    settings: defaultSettings(),
    collections: emptyCollections(),
  };
}

/** Lo que se guarda en el Bin de JSONBin. */
export interface BinDocument {
  app: typeof APP_ID;
  schema: number;
  security: {
    /** SHA-256 del código de vinculación. El código en sí nunca se guarda. */
    codeHash: string;
    codeIssuedAt: string;
  };
  data: Dataset;
  /** Contenido que había en el Bin antes de Legal Management: se conserva intacto. */
  legacy?: unknown;
  legacyPreservedAt?: string;
}

export type ChangeSet = Partial<Record<CollectionName, BaseRecord[]>>;
