// Definición declarativa de cada módulo: campos del formulario y columnas.
import type { BaseRecord, CollectionName, Dataset } from '../../shared/model.ts';
import { liveOf } from './store.ts';
// Fecha local (Perú), no UTC: después de las 7 p. m. la fecha UTC ya es la del día siguiente.
import { today } from './dates.ts';

export type FieldType =
  | 'text'
  | 'textarea'
  | 'select'
  | 'date'
  | 'time'
  | 'number'
  | 'money'
  | 'email'
  | 'tel'
  | 'url'
  | 'checkbox'
  | 'color'
  | 'client'
  | 'member'
  | 'matter'
  | 'ref'
  | 'fee'
  | 'area';

export interface FieldDef {
  key: string;
  label: string;
  type: FieldType;
  required?: boolean;
  options?: readonly string[];
  wide?: boolean;
  placeholder?: string;
  help?: string;
  show?: (v: Record<string, unknown>) => boolean;
}

export interface EntityDef {
  collection: CollectionName;
  singular: string;
  /** Género gramatical del nombre (para «nuevo/nueva», «el/la»). */
  fem?: boolean;
  plural: string;
  path: string;
  fields: FieldDef[];
  statusKey?: string;
  statusOptions?: readonly string[];
  defaults?: () => Record<string, unknown>;
  title: (r: BaseRecord) => string;
}


export const CASE_STATUS = ['En trámite', 'Con sentencia', 'En apelación', 'En casación', 'En ejecución', 'Suspendido', 'Archivado', 'Concluido'] as const;
export const PROC_STATUS = ['En trámite', 'En evaluación', 'Resuelto', 'Apelado', 'Concluido', 'Archivado'] as const;
export const MATTER_STATUS = ['Abierto', 'En curso', 'En espera', 'Cerrado'] as const;
export const TASK_STATUS = ['Pendiente', 'En curso', 'En revisión', 'Completada'] as const;
export const PRIORITIES = ['Alta', 'Media', 'Baja'] as const;
export const DEADLINE_STATUS = ['Pendiente', 'Cumplido', 'No aplica'] as const;
export const NOTIF_STATUS = ['Pendiente de revisión', 'Revisada', 'Atendida'] as const;
export const NOTE_KINDS = ['Llamada', 'Reunión', 'WhatsApp', 'Correo', 'Acuerdo', 'Nota interna'] as const;
export const EVENT_STATUS = ['Programada', 'Realizada', 'Reprogramada', 'Cancelada'] as const;
export const EVENT_KINDS = ['Audiencia', 'Informe oral', 'Reunión con cliente', 'Diligencia', 'Lectura de sentencia', 'Otro'] as const;
export const ACTION_KINDS = ['Escrito presentado', 'Resolución', 'Audiencia', 'Informe oral', 'Diligencia', 'Notificación', 'Requerimiento', 'Otro'] as const;
export const ACTIVE_CASE = new Set<string>(['En trámite', 'Con sentencia', 'En apelación', 'En casación', 'En ejecución', 'Suspendido']);
export const ACTIVE_PROC = new Set<string>(['En trámite', 'En evaluación', 'Apelado']);

export const ENTITIES: Record<string, EntityDef> = {
  clients: {
    collection: 'clients',
    singular: 'cliente',
    plural: 'Clientes',
    path: '/clientes',
    statusKey: 'status',
    statusOptions: ['Activo', 'Prospecto', 'Inactivo'],
    defaults: () => ({ kind: 'Persona natural', docType: 'DNI', status: 'Activo' }),
    title: (r) => String(r.name ?? ''),
    fields: [
      { key: 'kind', label: 'Tipo de cliente', type: 'select', options: ['Persona natural', 'Persona jurídica'] },
      { key: 'status', label: 'Estado', type: 'select', options: ['Activo', 'Prospecto', 'Inactivo'] },
      { key: 'name', label: 'Nombre o razón social', type: 'text', required: true, wide: true },
      { key: 'docType', label: 'Documento', type: 'select', options: ['DNI', 'RUC', 'Carné de extranjería', 'Pasaporte'] },
      { key: 'docNumber', label: 'Número de documento', type: 'text' },
      { key: 'contactPerson', label: 'Representante / contacto', type: 'text', show: (v) => v.kind === 'Persona jurídica' },
      { key: 'email', label: 'Correo electrónico', type: 'email' },
      { key: 'phone', label: 'Teléfono / WhatsApp', type: 'tel' },
      { key: 'address', label: 'Dirección', type: 'text', wide: true },
      { key: 'notes', label: 'Notas', type: 'textarea', wide: true },
    ],
  },
  matters: {
    collection: 'matters',
    singular: 'asunto',
    plural: 'Asuntos jurídicos',
    path: '/asuntos',
    statusKey: 'status',
    statusOptions: MATTER_STATUS,
    defaults: () => ({ status: 'Abierto', kind: 'Consultoría', openedAt: today() }),
    title: (r) => String(r.title ?? ''),
    fields: [
      { key: 'title', label: 'Asunto', type: 'text', required: true, wide: true, placeholder: 'Ej.: Desalojo por ocupación precaria — Inmueble Surco' },
      { key: 'clientId', label: 'Cliente', type: 'client', required: true },
      { key: 'kind', label: 'Tipo', type: 'select', options: ['Judicial', 'Administrativo', 'Consultoría', 'Arbitral', 'Notarial', 'Corporativo', 'Otro'] },
      { key: 'area', label: 'Materia', type: 'area' },
      { key: 'responsibleId', label: 'Abogado responsable', type: 'member' },
      { key: 'status', label: 'Estado', type: 'select', options: MATTER_STATUS },
      { key: 'openedAt', label: 'Fecha de apertura', type: 'date' },
      { key: 'agreedFee', label: 'Honorario pactado', type: 'money' },
      { key: 'description', label: 'Descripción', type: 'textarea', wide: true },
    ],
  },
  cases: {
    collection: 'cases',
    singular: 'expediente',
    plural: 'Expedientes judiciales',
    path: '/expedientes',
    statusKey: 'status',
    statusOptions: CASE_STATUS,
    defaults: () => ({ status: 'En trámite', instance: 'Primera instancia', ourRole: 'Demandante', startedAt: today() }),
    title: (r) => String(r.number ?? ''),
    fields: [
      { key: 'number', label: 'N.° de expediente', type: 'text', required: true, placeholder: '00123-2026-0-1801-JR-CI-05' },
      { key: 'clientId', label: 'Cliente', type: 'client', required: true },
      { key: 'matterId', label: 'Asunto relacionado', type: 'matter' },
      { key: 'area', label: 'Materia jurídica', type: 'area', required: true },
      { key: 'court', label: 'Órgano jurisdiccional', type: 'text', required: true, placeholder: '5.° Juzgado Civil de Lima', wide: true },
      { key: 'district', label: 'Distrito judicial', type: 'text', placeholder: 'Lima' },
      { key: 'judge', label: 'Juez', type: 'text' },
      { key: 'clerk', label: 'Especialista / secretario', type: 'text' },
      { key: 'responsibleId', label: 'Abogado responsable', type: 'member' },
      { key: 'counterparty', label: 'Contraparte', type: 'text' },
      { key: 'ourRole', label: 'Nuestro cliente es', type: 'select', options: ['Demandante', 'Demandado', 'Agraviado', 'Imputado', 'Tercero', 'Otro'] },
      { key: 'proceedingType', label: 'Vía procedimental', type: 'select', options: ['Conocimiento', 'Abreviado', 'Sumarísimo', 'Ejecutivo', 'Cautelar', 'No contencioso', 'Proceso laboral', 'Proceso penal', 'Constitucional', 'Otro'] },
      { key: 'instance', label: 'Instancia', type: 'select', options: ['Primera instancia', 'Segunda instancia', 'Casación', 'Ejecución'] },
      { key: 'status', label: 'Estado', type: 'select', options: CASE_STATUS },
      { key: 'startedAt', label: 'Fecha de inicio', type: 'date' },
      { key: 'amount', label: 'Cuantía (petitorio)', type: 'money' },
      { key: 'claim', label: 'Pretensión', type: 'textarea', wide: true },
    ],
  },
  procedures: {
    collection: 'procedures',
    singular: 'procedimiento',
    plural: 'Procedimientos administrativos',
    path: '/procedimientos',
    statusKey: 'status',
    statusOptions: PROC_STATUS,
    defaults: () => ({ status: 'En trámite', startedAt: today(), procedureType: 'Reclamación' }),
    title: (r) => String(r.number ?? ''),
    fields: [
      { key: 'number', label: 'N.° de expediente administrativo', type: 'text', required: true },
      { key: 'entity', label: 'Entidad', type: 'text', required: true, placeholder: 'SUNAT, INDECOPI, SUNAFIL, Municipalidad…' },
      { key: 'clientId', label: 'Cliente', type: 'client', required: true },
      { key: 'matterId', label: 'Asunto relacionado', type: 'matter' },
      { key: 'area', label: 'Materia', type: 'area' },
      { key: 'procedureType', label: 'Tipo de procedimiento', type: 'select', options: ['Reclamación', 'Apelación', 'Sancionador', 'Fiscalización', 'Licencia / autorización', 'Queja', 'Reconsideración', 'Otro'] },
      { key: 'authority', label: 'Autoridad / órgano a cargo', type: 'text' },
      { key: 'responsibleId', label: 'Abogado responsable', type: 'member' },
      { key: 'counterparty', label: 'Contraparte / denunciante', type: 'text' },
      { key: 'status', label: 'Estado', type: 'select', options: PROC_STATUS },
      { key: 'startedAt', label: 'Fecha de inicio', type: 'date' },
      { key: 'amount', label: 'Monto en controversia', type: 'money' },
      { key: 'claim', label: 'Objeto del procedimiento', type: 'textarea', wide: true },
    ],
  },
  actions: {
    collection: 'actions',
    singular: 'actuación',
    fem: true,
    plural: 'Actuaciones procesales',
    path: '/actuaciones',
    defaults: () => ({ date: today(), kind: 'Escrito presentado' }),
    title: (r) => String(r.title ?? ''),
    fields: [
      { key: 'clientId', label: 'Cliente', type: 'client', required: true, wide: true },
      { key: 'ref', label: 'Expediente o asunto del cliente', type: 'ref', required: true, wide: true },
      { key: 'date', label: 'Fecha', type: 'date', required: true },
      { key: 'kind', label: 'Tipo', type: 'select', options: ACTION_KINDS },
      { key: 'resolutionNumber', label: 'N.° de resolución', type: 'text', show: (v) => v.kind === 'Resolución', placeholder: 'Resolución N.° 5' },
      { key: 'responsibleId', label: 'Responsable', type: 'member' },
      { key: 'title', label: 'Sumilla', type: 'text', required: true, wide: true },
      { key: 'detail', label: 'Detalle', type: 'textarea', wide: true },
    ],
  },
  notifications: {
    collection: 'notifications',
    singular: 'notificación',
    fem: true,
    plural: 'Notificaciones',
    path: '/notificaciones',
    statusKey: 'status',
    statusOptions: NOTIF_STATUS,
    defaults: () => ({ notifiedAt: today(), channel: 'Casilla electrónica (SINOE)', status: 'Pendiente de revisión' }),
    title: (r) => String(r.title ?? ''),
    fields: [
      { key: 'clientId', label: 'Cliente', type: 'client', required: true, wide: true },
      { key: 'ref', label: 'Expediente o asunto del cliente', type: 'ref', required: true, wide: true },
      { key: 'notifiedAt', label: 'Fecha de notificación', type: 'date', required: true },
      { key: 'channel', label: 'Medio', type: 'select', options: ['Casilla electrónica (SINOE)', 'Casilla electrónica de la entidad', 'Cédula física', 'Correo electrónico', 'En audiencia', 'Otro'] },
      { key: 'resolutionNumber', label: 'Resolución notificada', type: 'text', placeholder: 'Resolución N.° 7' },
      { key: 'status', label: 'Estado', type: 'select', options: NOTIF_STATUS },
      { key: 'title', label: 'Sumilla / contenido', type: 'text', required: true, wide: true },
      { key: 'responsibleId', label: 'Responsable', type: 'member' },
      { key: 'notes', label: 'Notas', type: 'textarea', wide: true },
    ],
  },
  deadlines: {
    collection: 'deadlines',
    singular: 'plazo',
    plural: 'Plazos procesales',
    path: '/plazos',
    statusKey: 'status',
    statusOptions: DEADLINE_STATUS,
    defaults: () => ({ startDate: today(), days: 3, mode: 'habiles', priority: 'Alta', status: 'Pendiente' }),
    title: (r) => String(r.title ?? ''),
    fields: [
      { key: 'clientId', label: 'Cliente', type: 'client', required: true, wide: true },
      { key: 'title', label: 'Acto a realizar', type: 'text', required: true, wide: true, placeholder: 'Ej.: Absolver traslado de la demanda' },
      { key: 'ref', label: 'Expediente o asunto del cliente', type: 'ref', wide: true },
      { key: 'startDate', label: 'Fecha de notificación', type: 'date', required: true, help: 'El plazo corre desde el día siguiente.' },
      { key: 'days', label: 'Días de plazo', type: 'number', required: true },
      { key: 'mode', label: 'Cómputo', type: 'select', options: ['habiles', 'calendario'] },
      { key: 'responsibleId', label: 'Responsable', type: 'member' },
      { key: 'priority', label: 'Prioridad', type: 'select', options: PRIORITIES },
      { key: 'status', label: 'Estado', type: 'select', options: DEADLINE_STATUS },
      { key: 'notes', label: 'Notas', type: 'textarea', wide: true },
    ],
  },
  events: {
    collection: 'events',
    singular: 'evento',
    plural: 'Calendario y audiencias',
    path: '/calendario',
    statusKey: 'status',
    statusOptions: EVENT_STATUS,
    defaults: () => ({ date: today(), startTime: '09:00', endTime: '10:00', kind: 'Audiencia', status: 'Programada' }),
    title: (r) => String(r.title ?? ''),
    fields: [
      { key: 'clientId', label: 'Cliente', type: 'client', wide: true },
      { key: 'title', label: 'Título', type: 'text', required: true, wide: true, placeholder: 'Audiencia única' },
      { key: 'kind', label: 'Tipo', type: 'select', options: EVENT_KINDS },
      { key: 'status', label: 'Estado', type: 'select', options: EVENT_STATUS },
      { key: 'date', label: 'Fecha', type: 'date', required: true },
      { key: 'startTime', label: 'Hora de inicio', type: 'time' },
      { key: 'endTime', label: 'Hora de fin', type: 'time' },
      { key: 'location', label: 'Lugar o enlace (Google Meet, sala)', type: 'text', wide: true },
      { key: 'ref', label: 'Expediente o asunto del cliente', type: 'ref', wide: true },
      { key: 'responsibleId', label: 'Responsable', type: 'member' },
      { key: 'notes', label: 'Notas', type: 'textarea', wide: true },
    ],
  },
  documents: {
    collection: 'documents',
    singular: 'documento',
    plural: 'Documentos',
    path: '/documentos',
    defaults: () => ({ date: today(), category: 'Escrito', version: '1' }),
    title: (r) => String(r.title ?? ''),
    fields: [
      { key: 'clientId', label: 'Cliente', type: 'client', wide: true },
      { key: 'title', label: 'Nombre del documento', type: 'text', required: true, wide: true },
      { key: 'category', label: 'Categoría', type: 'select', options: ['Demanda', 'Contestación', 'Escrito', 'Resolución', 'Sentencia', 'Contrato', 'Poder', 'Medio probatorio', 'Informe', 'Comprobante', 'Otro'] },
      { key: 'date', label: 'Fecha', type: 'date' },
      { key: 'ref', label: 'Expediente o asunto del cliente', type: 'ref', wide: true },
      { key: 'version', label: 'Versión', type: 'text' },
      { key: 'url', label: 'Enlace al archivo', type: 'url', wide: true, placeholder: 'https://drive.google.com/…', help: 'El archivo se guarda en tu nube (Drive, OneDrive, Dropbox); aquí queda el registro y el enlace.' },
      { key: 'notes', label: 'Notas', type: 'textarea', wide: true },
    ],
  },
  fees: {
    collection: 'fees',
    singular: 'honorario',
    plural: 'Honorarios',
    path: '/finanzas',
    defaults: () => ({ issuedAt: today(), mode: 'Monto fijo', receiptType: 'Recibo por honorarios', currency: 'PEN' }),
    title: (r) => String(r.concept ?? ''),
    fields: [
      { key: 'clientId', label: 'Cliente', type: 'client', required: true, wide: true },
      { key: 'concept', label: 'Concepto', type: 'text', required: true, wide: true, placeholder: 'Patrocinio en primera instancia' },
      { key: 'ref', label: 'Expediente o asunto del cliente', type: 'ref' },
      { key: 'mode', label: 'Modalidad', type: 'select', options: ['Monto fijo', 'Por hora', 'Cuota litis', 'Por etapas', 'Iguala mensual', 'Éxito'] },
      { key: 'currency', label: 'Moneda', type: 'select', options: ['PEN', 'USD'] },
      { key: 'amount', label: 'Monto', type: 'money', required: true },
      { key: 'issuedAt', label: 'Fecha de emisión', type: 'date', required: true },
      { key: 'dueAt', label: 'Fecha de vencimiento', type: 'date' },
      { key: 'receiptType', label: 'Comprobante', type: 'select', options: ['Recibo por honorarios', 'Factura', 'Boleta', 'Sin comprobante'] },
      { key: 'receiptNumber', label: 'N.° de comprobante', type: 'text', placeholder: 'E001-123' },
      { key: 'notes', label: 'Notas', type: 'textarea', wide: true },
    ],
  },
  payments: {
    collection: 'payments',
    singular: 'pago',
    plural: 'Pagos',
    path: '/finanzas',
    defaults: () => ({ date: today(), method: 'Transferencia' }),
    title: (r) => String(r.reference ?? 'Pago'),
    fields: [
      { key: 'clientId', label: 'Cliente', type: 'client', required: true, wide: true, help: 'Primero el cliente; luego elige cuál de sus honorarios se paga.' },
      { key: 'feeId', label: 'Honorario', type: 'fee', required: true, wide: true },
      { key: 'date', label: 'Fecha de pago', type: 'date', required: true },
      { key: 'amount', label: 'Monto', type: 'money', required: true },
      { key: 'method', label: 'Medio de pago', type: 'select', options: ['Transferencia', 'Depósito', 'Efectivo', 'Yape / Plin', 'Tarjeta', 'Cheque'] },
      { key: 'reference', label: 'N.° de operación', type: 'text' },
      { key: 'notes', label: 'Notas', type: 'textarea', wide: true },
    ],
  },
  expenses: {
    collection: 'expenses',
    singular: 'gasto',
    plural: 'Gastos del caso',
    path: '/finanzas',
    defaults: () => ({ date: today(), category: 'Tasa judicial', currency: 'PEN', reimbursable: true, reimbursed: false }),
    title: (r) => String(r.concept ?? ''),
    fields: [
      { key: 'clientId', label: 'Cliente', type: 'client', required: true, wide: true },
      { key: 'concept', label: 'Concepto', type: 'text', required: true, wide: true },
      { key: 'category', label: 'Categoría', type: 'select', options: ['Tasa judicial', 'Cédulas de notificación', 'Copias certificadas', 'Peritaje', 'Notaría', 'Registros Públicos', 'Movilidad', 'Otro'] },
      { key: 'date', label: 'Fecha', type: 'date', required: true },
      { key: 'ref', label: 'Expediente o asunto del cliente', type: 'ref' },
      { key: 'currency', label: 'Moneda', type: 'select', options: ['PEN', 'USD'] },
      { key: 'amount', label: 'Monto', type: 'money', required: true },
      { key: 'reimbursable', label: 'Reembolsable por el cliente', type: 'checkbox' },
      { key: 'reimbursed', label: 'Ya reembolsado', type: 'checkbox', show: (v) => !!v.reimbursable },
    ],
  },
  team: {
    collection: 'team',
    singular: 'integrante',
    plural: 'Equipo de trabajo',
    path: '/equipo',
    defaults: () => ({ role: 'Asociado', active: true, color: '#2C5D8A' }),
    title: (r) => String(r.name ?? ''),
    fields: [
      { key: 'name', label: 'Nombre completo', type: 'text', required: true, wide: true },
      { key: 'role', label: 'Rol en el sistema', type: 'select', options: ['Administrador', 'Socio', 'Asociado', 'Practicante', 'Asistente'] },
      { key: 'position', label: 'Cargo', type: 'text', placeholder: 'Abogado asociado senior' },
      { key: 'barNumber', label: 'Registro CAL / colegiatura', type: 'text' },
      { key: 'email', label: 'Correo', type: 'email' },
      { key: 'phone', label: 'Teléfono', type: 'tel' },
      { key: 'hourlyRate', label: 'Tarifa por hora', type: 'money' },
      { key: 'color', label: 'Color en agenda', type: 'color' },
      { key: 'active', label: 'Activo', type: 'checkbox' },
    ],
  },
  tasks: {
    collection: 'tasks',
    singular: 'tarea',
    fem: true,
    plural: 'Tareas',
    path: '/tareas',
    statusKey: 'status',
    statusOptions: TASK_STATUS,
    defaults: () => ({ status: 'Pendiente', priority: 'Media' }),
    title: (r) => String(r.title ?? ''),
    fields: [
      { key: 'clientId', label: 'Cliente', type: 'client', wide: true },
      { key: 'title', label: 'Tarea', type: 'text', required: true, wide: true },
      { key: 'responsibleId', label: 'Responsable', type: 'member' },
      { key: 'dueDate', label: 'Fecha límite', type: 'date' },
      { key: 'priority', label: 'Prioridad', type: 'select', options: PRIORITIES },
      { key: 'status', label: 'Estado', type: 'select', options: TASK_STATUS },
      { key: 'ref', label: 'Expediente o asunto del cliente', type: 'ref', wide: true },
      { key: 'description', label: 'Descripción', type: 'textarea', wide: true },
    ],
  },
  notes: {
    collection: 'notes',
    singular: 'nota',
    fem: true,
    plural: 'Bitácora del cliente',
    path: '/clientes',
    defaults: () => ({ date: today(), kind: 'Llamada' }),
    title: (r) => String(r.title ?? ''),
    fields: [
      { key: 'clientId', label: 'Cliente', type: 'client', required: true, wide: true },
      { key: 'kind', label: 'Tipo', type: 'select', options: NOTE_KINDS },
      { key: 'date', label: 'Fecha', type: 'date', required: true },
      { key: 'title', label: 'Resumen', type: 'text', required: true, wide: true, placeholder: 'Ej.: Confirma que enviará los recibos el lunes' },
      { key: 'detail', label: 'Detalle y acuerdos', type: 'textarea', wide: true },
      { key: 'ref', label: 'Expediente o asunto del cliente', type: 'ref', wide: true },
      { key: 'followUp', label: 'Volver a contactar el', type: 'date', help: 'Aparece en «Lo que viene» del cliente y en el Dashboard hasta que lo marques como hecho.' },
      { key: 'responsibleId', label: 'Responsable', type: 'member' },
    ],
  },
};

// ---- Referencias entre módulos ----

export type RefKind = 'case' | 'procedure' | 'matter';
export const REF_COLLECTION: Record<RefKind, CollectionName> = { case: 'cases', procedure: 'procedures', matter: 'matters' };
export const REF_PATH: Record<RefKind, string> = { case: '/expedientes', procedure: '/procedimientos', matter: '/asuntos' };

export function parseRef(ref: unknown): { kind: RefKind; id: string } | null {
  if (typeof ref !== 'string' || !ref.includes(':')) return null;
  const [kind, id] = ref.split(':');
  if (kind !== 'case' && kind !== 'procedure' && kind !== 'matter') return null;
  return { kind, id };
}

export function findById(data: Dataset, name: CollectionName, id: unknown): BaseRecord | undefined {
  if (!id) return undefined;
  return data.collections[name].find((r) => r.id === id && !r.deletedAt);
}

export function refRecord(data: Dataset, ref: unknown): BaseRecord | undefined {
  const p = parseRef(ref);
  return p ? findById(data, REF_COLLECTION[p.kind], p.id) : undefined;
}

export function refLabel(data: Dataset, ref: unknown): string {
  const p = parseRef(ref);
  if (!p) return '—';
  const r = findById(data, REF_COLLECTION[p.kind], p.id);
  if (!r) return '(eliminado)';
  return p.kind === 'matter' ? String(r.title) : String(r.number);
}

export function refUrl(ref: unknown): string | null {
  const p = parseRef(ref);
  return p ? `${REF_PATH[p.kind]}/${p.id}` : null;
}

/** Cliente asociado a un registro: directo o a través de su expediente. */
export function clientOf(data: Dataset, r: BaseRecord): BaseRecord | undefined {
  if (r.clientId) return findById(data, 'clients', r.clientId);
  if (r.feeId) {
    const fee = findById(data, 'fees', r.feeId);
    return fee ? clientOf(data, fee) : undefined;
  }
  const ref = refRecord(data, r.ref);
  return ref ? findById(data, 'clients', ref.clientId) : undefined;
}

export function nameOf(data: Dataset, name: CollectionName, id: unknown, key = 'name'): string {
  const r = findById(data, name, id);
  return r ? String(r[key] ?? '') : '—';
}

/** Saldos de un honorario. */
export function feeBalance(data: Dataset, fee: BaseRecord) {
  const paid = liveOf(data, 'payments')
    .filter((p) => p.feeId === fee.id)
    .reduce((s, p) => s + (Number(p.amount) || 0), 0);
  const amount = Number(fee.amount) || 0;
  const balance = Math.max(0, Math.round((amount - paid) * 100) / 100);
  const status = paid <= 0 ? 'Pendiente' : balance <= 0.004 ? 'Pagado' : 'Parcial';
  return { amount, paid, balance, status } as const;
}

export const art = (d: EntityDef) => (d.fem ? 'la' : 'el');
export const nuevo = (d: EntityDef) => `${d.fem ? 'Nueva' : 'Nuevo'} ${d.singular}`;
