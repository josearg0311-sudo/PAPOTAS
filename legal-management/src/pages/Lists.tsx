// Páginas de listado de los módulos.
import { useState } from 'react';
import { useNavigate } from 'react-router';
import { ENTITIES, ACTIVE_CASE, ACTIVE_PROC } from '../lib/entities.ts';
import { liveOf, useData } from '../lib/store.ts';
import { deadlineState, dueOf } from '../lib/deadlines.ts';
import { EntityList } from '../components/EntityList.tsx';
import { PageHead, Seg } from '../components/ui.tsx';
import {
  actionCols, caseCols, clientCols, deadlineCols, deadlineFormProps, documentCols, matterCols, notificationCols, notificationFormProps, procedureCols,
} from '../components/modules.tsx';

export function ClientsPage() {
  const nav = useNavigate();
  const data = useData();
  const n = liveOf(data, 'clients').length;
  return (
    <>
      <PageHead eyebrow="Gestión jurídica" title="Clientes" subtitle={`${n} cliente${n === 1 ? '' : 's'} registrados`} />
      <EntityList def={ENTITIES.clients} columns={clientCols} onOpen={(r) => nav(`/clientes/${r.id}`)} sort={(a, b) => String(a.name).localeCompare(String(b.name))} emptyText="Registra a tu primer cliente para relacionarlo con asuntos y expedientes." />
    </>
  );
}

export function MattersPage() {
  const nav = useNavigate();
  return (
    <>
      <PageHead eyebrow="Gestión jurídica" title="Asuntos jurídicos" subtitle="Encargos del cliente que agrupan expedientes, procedimientos, documentos y honorarios." />
      <EntityList def={ENTITIES.matters} columns={matterCols} onOpen={(r) => nav(`/asuntos/${r.id}`)} />
    </>
  );
}

function ActiveFilter({ value, onChange }: { value: 'activos' | 'todos'; onChange: (v: 'activos' | 'todos') => void }) {
  return <Seg options={[{ id: 'activos', label: 'Activos' }, { id: 'todos', label: 'Todos' }]} value={value} onChange={onChange} />;
}

export function CasesPage() {
  const nav = useNavigate();
  const [scope, setScope] = useState<'activos' | 'todos'>('activos');
  return (
    <>
      <PageHead eyebrow="Gestión jurídica" title="Expedientes judiciales" subtitle="Procesos ante el Poder Judicial y el Tribunal Constitucional." />
      <EntityList
        def={ENTITIES.cases}
        columns={caseCols}
        onOpen={(r) => nav(`/expedientes/${r.id}`)}
        filter={scope === 'activos' ? (r) => ACTIVE_CASE.has(String(r.status)) : undefined}
        extraFilters={<ActiveFilter value={scope} onChange={setScope} />}
      />
    </>
  );
}

export function ProceduresPage() {
  const nav = useNavigate();
  const [scope, setScope] = useState<'activos' | 'todos'>('activos');
  return (
    <>
      <PageHead eyebrow="Gestión jurídica" title="Procedimientos administrativos" subtitle="SUNAT, INDECOPI, SUNAFIL, OSCE, municipalidades y demás entidades." />
      <EntityList
        def={ENTITIES.procedures}
        columns={procedureCols}
        onOpen={(r) => nav(`/procedimientos/${r.id}`)}
        filter={scope === 'activos' ? (r) => ACTIVE_PROC.has(String(r.status)) : undefined}
        extraFilters={<ActiveFilter value={scope} onChange={setScope} />}
      />
    </>
  );
}

export function ActionsPage() {
  return (
    <>
      <PageHead eyebrow="Gestión jurídica" title="Actuaciones procesales" subtitle="Escritos, resoluciones, audiencias y diligencias de todos los expedientes." />
      <EntityList def={ENTITIES.actions} columns={actionCols} sort={(a, b) => String(b.date).localeCompare(String(a.date))} />
    </>
  );
}

export function NotificationsPage() {
  const data = useData();
  const pending = liveOf(data, 'notifications').filter((n) => n.status === 'Pendiente de revisión').length;
  return (
    <>
      <PageHead eyebrow="Gestión jurídica" title="Notificaciones" subtitle={pending ? `${pending} pendiente${pending === 1 ? '' : 's'} de revisión` : 'Todas las notificaciones están revisadas.'} />
      <EntityList def={ENTITIES.notifications} columns={notificationCols} formProps={notificationFormProps(data)} sort={(a, b) => String(b.notifiedAt).localeCompare(String(a.notifiedAt))} />
    </>
  );
}

export function DeadlinesPage() {
  const data = useData();
  const extra = data.settings.extraHolidays;
  const [scope, setScope] = useState<'pendientes' | 'todos'>('pendientes');
  return (
    <>
      <PageHead eyebrow="Gestión jurídica" title="Plazos procesales" subtitle="Cómputo automático en días hábiles con feriados nacionales del Perú y días inhábiles configurados." />
      <EntityList
        def={ENTITIES.deadlines}
        columns={deadlineCols(extra)}
        formProps={deadlineFormProps(data)}
        filter={scope === 'pendientes' ? (r) => r.status === 'Pendiente' : undefined}
        sort={(a, b) => dueOf(a, extra).localeCompare(dueOf(b, extra)) || deadlineState(a, extra).left - deadlineState(b, extra).left}
        extraFilters={<Seg options={[{ id: 'pendientes', label: 'Pendientes' }, { id: 'todos', label: 'Todos' }]} value={scope} onChange={setScope} />}
      />
    </>
  );
}

export function DocumentsPage() {
  return (
    <>
      <PageHead eyebrow="Gestión jurídica" title="Documentos" subtitle="Registro documental vinculado a clientes y expedientes, con enlace al archivo en tu nube." />
      <EntityList def={ENTITIES.documents} columns={documentCols} sort={(a, b) => String(b.date).localeCompare(String(a.date))} />
    </>
  );
}
