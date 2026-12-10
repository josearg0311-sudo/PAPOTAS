// Estudio de ejemplo para conocer el sistema.
import { store } from './store.ts';
import { addDays, addMonths, computeDueDate, today } from './dates.ts';

export function loadDemo() {
  const t = today();
  const ex = store.data.settings.extraHolidays;
  const S = store.save.bind(store);
  const a = S('team', { name: 'Carla Mendoza Ríos', role: 'Socio', position: 'Socia fundadora', barNumber: 'CAL 45120', email: 'cmendoza@estudio.pe', phone: '987654321', color: '#142638', active: true, hourlyRate: 450 });
  const b = S('team', { name: 'Jorge Salazar Paredes', role: 'Asociado', position: 'Asociado senior — litigios', barNumber: 'CAL 61877', email: 'jsalazar@estudio.pe', color: '#2C5D8A', active: true, hourlyRate: 280 });
  const c = S('team', { name: 'Lucía Fernández Quispe', role: 'Practicante', position: 'Practicante pre profesional', color: '#B08D57', active: true });
  if (!store.currentUser) store.setCurrentUser(a.id);

  const c1 = S('clients', { kind: 'Persona jurídica', name: 'Inmobiliaria Los Cedros S.A.C.', docType: 'RUC', docNumber: '20512345678', contactPerson: 'Ricardo Vela (Gerente General)', email: 'legal@loscedros.pe', phone: '014567890', address: 'Av. Javier Prado Este 1234, San Isidro', status: 'Activo' });
  const c2 = S('clients', { kind: 'Persona natural', name: 'María Elena Torres Gutiérrez', docType: 'DNI', docNumber: '41234567', email: 'metorres@gmail.com', phone: '956123478', address: 'Jr. Las Begonias 455, Lince', status: 'Activo' });
  const c3 = S('clients', { kind: 'Persona jurídica', name: 'Transportes Andinos E.I.R.L.', docType: 'RUC', docNumber: '20601234561', contactPerson: 'Pedro Huamán', phone: '944112233', status: 'Activo' });

  const m1 = S('matters', { title: 'Recuperación de inmueble — Lote 14, Surco', clientId: c1.id, kind: 'Judicial', area: 'Civil', responsibleId: b.id, status: 'En curso', openedAt: addDays(t, -120), agreedFee: 18000 });
  const m2 = S('matters', { title: 'Despido arbitrario', clientId: c2.id, kind: 'Judicial', area: 'Laboral', responsibleId: a.id, status: 'En curso', openedAt: addDays(t, -60) });
  const m3 = S('matters', { title: 'Reclamación de multa tributaria', clientId: c3.id, kind: 'Administrativo', area: 'Tributario', responsibleId: a.id, status: 'En curso', openedAt: addDays(t, -30) });

  const k1 = S('cases', { number: '04512-2026-0-1801-JR-CI-05', clientId: c1.id, matterId: m1.id, area: 'Civil', court: '5.° Juzgado Especializado en lo Civil de Lima', district: 'Lima', judge: 'Dra. Rosa Villanueva Castro', clerk: 'Abg. Martín Rojas', responsibleId: b.id, counterparty: 'Juan Pérez Lozano', ourRole: 'Demandante', proceedingType: 'Sumarísimo', instance: 'Primera instancia', status: 'En trámite', startedAt: addDays(t, -110), amount: 0, claim: 'Desalojo por ocupación precaria del inmueble ubicado en el Lote 14, Mz. B, Urb. Las Gardenias, Santiago de Surco.' });
  const k2 = S('cases', { number: '01877-2026-0-1801-JR-LA-12', clientId: c2.id, matterId: m2.id, area: 'Laboral', court: '12.° Juzgado Especializado de Trabajo Permanente de Lima', district: 'Lima', judge: 'Dr. Luis Alberto Campos', responsibleId: a.id, counterparty: 'Comercial Pacífico S.A.', ourRole: 'Demandante', proceedingType: 'Proceso laboral', instance: 'Primera instancia', status: 'En trámite', startedAt: addDays(t, -55), amount: 85000, claim: 'Indemnización por despido arbitrario y pago de beneficios sociales.' });
  const p1 = S('procedures', { number: '0150340012345', entity: 'SUNAT', clientId: c3.id, matterId: m3.id, area: 'Tributario', procedureType: 'Reclamación', authority: 'Intendencia Regional Lima', responsibleId: a.id, status: 'En trámite', startedAt: addDays(t, -25), amount: 12450 });

  S('actions', { ref: `case:${k1.id}`, date: addDays(t, -110), kind: 'Escrito presentado', title: 'Demanda de desalojo por ocupación precaria', responsibleId: b.id });
  S('actions', { ref: `case:${k1.id}`, date: addDays(t, -95), kind: 'Resolución', resolutionNumber: 'Resolución N.° 1', title: 'Admite a trámite la demanda y corre traslado', responsibleId: b.id });
  S('actions', { ref: `case:${k1.id}`, date: addDays(t, -40), kind: 'Resolución', resolutionNumber: 'Resolución N.° 4', title: 'Cita a audiencia única', responsibleId: b.id });
  S('actions', { ref: `case:${k2.id}`, date: addDays(t, -55), kind: 'Escrito presentado', title: 'Demanda de indemnización por despido arbitrario', responsibleId: a.id });
  S('actions', { ref: `case:${k2.id}`, date: addDays(t, -3), kind: 'Resolución', resolutionNumber: 'Resolución N.° 3', title: 'Tiene por contestada la demanda; programa audiencia de juzgamiento', responsibleId: a.id });
  S('actions', { ref: `procedure:${p1.id}`, date: addDays(t, -25), kind: 'Escrito presentado', title: 'Recurso de reclamación contra Resolución de Multa', responsibleId: a.id });

  const n1 = S('notifications', { ref: `case:${k2.id}`, notifiedAt: addDays(t, -2), channel: 'Casilla electrónica (SINOE)', resolutionNumber: 'Resolución N.° 3', title: 'Programa audiencia de juzgamiento', status: 'Pendiente de revisión', responsibleId: a.id });
  S('notifications', { ref: `procedure:${p1.id}`, notifiedAt: addDays(t, -1), channel: 'Casilla electrónica de la entidad', title: 'Requerimiento de información adicional', status: 'Pendiente de revisión', responsibleId: a.id });

  const dl = (title: string, ref: string, start: string, days: number, resp: string, extra: Record<string, unknown> = {}) =>
    S('deadlines', { title, ref, startDate: start, days, mode: 'habiles', dueDate: computeDueDate(start, days, 'habiles', ex), responsibleId: resp, priority: 'Alta', status: 'Pendiente', ...extra });
  dl('Presentar alegatos', `case:${k1.id}`, addDays(t, -4), 3, b.id);
  dl('Ofrecer medios probatorios adicionales', `case:${k2.id}`, addDays(t, -2), 5, a.id, { notificationId: n1.id });
  dl('Absolver requerimiento SUNAT', `procedure:${p1.id}`, addDays(t, -1), 2, a.id);
  dl('Subsanar observaciones', `case:${k1.id}`, addDays(t, -30), 3, c.id, { status: 'Cumplido' });

  S('events', { title: 'Audiencia única', kind: 'Audiencia', date: addDays(t, 6), startTime: '10:00', endTime: '11:30', location: 'Sala 3 — Sede Alzamora Valdez (virtual: Google Meet)', ref: `case:${k1.id}`, clientId: c1.id, responsibleId: b.id, status: 'Programada' });
  S('events', { title: 'Audiencia de juzgamiento', kind: 'Audiencia', date: addDays(t, 18), startTime: '09:00', endTime: '10:00', location: 'Google Meet', ref: `case:${k2.id}`, clientId: c2.id, responsibleId: a.id, status: 'Programada' });
  S('events', { title: 'Reunión de estrategia con el cliente', kind: 'Reunión con cliente', date: addDays(t, 2), startTime: '16:00', endTime: '17:00', location: 'Oficina', clientId: c3.id, ref: `procedure:${p1.id}`, responsibleId: a.id, status: 'Programada' });

  S('documents', { title: 'Demanda de desalojo (versión presentada)', category: 'Demanda', date: addDays(t, -110), ref: `case:${k1.id}`, clientId: c1.id, version: '2', url: 'https://drive.google.com/' });
  S('documents', { title: 'Contrato de locación de servicios profesionales', category: 'Contrato', date: addDays(t, -120), clientId: c1.id, version: '1' });

  const f1 = S('fees', { concept: 'Patrocinio — proceso de desalojo (1.ª instancia)', clientId: c1.id, ref: `matter:${m1.id}`, mode: 'Por etapas', currency: 'PEN', amount: 12000, issuedAt: addDays(t, -110), dueAt: addDays(t, -80), receiptType: 'Factura', receiptNumber: 'E001-215' });
  const f2 = S('fees', { concept: 'Patrocinio laboral — cuota inicial', clientId: c2.id, ref: `case:${k2.id}`, mode: 'Cuota litis', currency: 'PEN', amount: 3500, issuedAt: addDays(t, -50), dueAt: addDays(t, -20), receiptType: 'Recibo por honorarios', receiptNumber: 'E001-88' });
  const f3 = S('fees', { concept: 'Reclamación tributaria', clientId: c3.id, ref: `procedure:${p1.id}`, mode: 'Monto fijo', currency: 'PEN', amount: 4800, issuedAt: addDays(t, -20), dueAt: addDays(t, 10), receiptType: 'Factura', receiptNumber: 'E001-231' });
  S('payments', { feeId: f1.id, date: addDays(t, -100), amount: 6000, method: 'Transferencia', reference: 'Op. 884512' });
  S('payments', { feeId: f1.id, date: addDays(t, -35), amount: 3000, method: 'Transferencia', reference: 'Op. 901233' });
  S('payments', { feeId: f2.id, date: addDays(t, -45), amount: 1500, method: 'Yape / Plin' });
  S('payments', { feeId: f3.id, date: addDays(t, -5), amount: 2400, method: 'Depósito' });
  S('expenses', { concept: 'Arancel judicial — ofrecimiento de pruebas', category: 'Tasa judicial', date: addDays(t, -108), ref: `case:${k1.id}`, clientId: c1.id, currency: 'PEN', amount: 92.5, reimbursable: true, reimbursed: false });
  S('expenses', { concept: 'Cédulas de notificación', category: 'Cédulas de notificación', date: addDays(t, -108), ref: `case:${k1.id}`, clientId: c1.id, currency: 'PEN', amount: 24.6, reimbursable: true, reimbursed: true });

  S('tasks', { title: 'Preparar teoría del caso para audiencia única', ref: `case:${k1.id}`, responsibleId: b.id, dueDate: addDays(t, 4), priority: 'Alta', status: 'En curso' });
  S('tasks', { title: 'Revisar notificación SINOE y calendarizar', ref: `case:${k2.id}`, responsibleId: c.id, dueDate: t, priority: 'Alta', status: 'Pendiente' });
  S('tasks', { title: 'Recopilar comprobantes de pago para SUNAT', ref: `procedure:${p1.id}`, responsibleId: c.id, dueDate: addDays(t, 1), priority: 'Media', status: 'Pendiente' });
  S('tasks', { title: 'Emitir factura de la segunda etapa', ref: `matter:${m1.id}`, responsibleId: a.id, priority: 'Baja', status: 'Completada' });

  // Plan de pagos en cuotas y bitácora de comunicaciones.
  for (let i = 0; i < 3; i++) {
    S('fees', { concept: `Asesoría laboral preventiva — cuota ${i + 1}/3`, clientId: c3.id, mode: 'Monto fijo', currency: 'PEN', amount: 1200, issuedAt: addDays(t, -15), dueAt: addMonths(addDays(t, -15), i + 1), receiptType: 'Recibo por honorarios', planId: 'plan_demo', installment: i + 1, installments: 3 });
  }
  S('notes', { clientId: c1.id, kind: 'Llamada', date: addDays(t, -3), title: 'Gerente confirma asistencia a la audiencia única', detail: 'Pide que le enviemos la agenda de la audiencia por correo.', ref: `case:${k1.id}`, responsibleId: b.id, followUp: addDays(t, 3) });
  S('notes', { clientId: c2.id, kind: 'Reunión', date: addDays(t, -10), title: 'Revisamos boletas de pago y liquidación', detail: 'Se compromete a traer las boletas de 2024 que faltan.', ref: `case:${k2.id}`, responsibleId: a.id, followUp: addDays(t, -1) });
  S('notes', { clientId: c3.id, kind: 'WhatsApp', date: addDays(t, -1), title: 'Enviamos el requerimiento de SUNAT', responsibleId: a.id });
}
