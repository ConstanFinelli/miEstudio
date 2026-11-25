import type { EventoCalendario } from '../types/academic';

const escapeIcsText = (text: string): string =>
  text
    .replace(/\\/g, '\\\\')
    .replace(/;/g, '\\;')
    .replace(/,/g, '\\,')
    .replace(/\r?\n/g, '\\n');

const formatIcsDateTime = (dateStr: string, timeStr: string, fallbackTime = '09:00'): string => {
  const cleanDate = (dateStr.includes('T') ? dateStr.split('T')[0] : dateStr).replace(/-/g, '');
  const cleanTime = (timeStr || fallbackTime).replace(/[^0-9:]/g, '');
  const [hh = '09', mm = '00'] = cleanTime.split(':');
  return `${cleanDate}T${hh.padStart(2, '0')}${mm.padStart(2, '0')}00`;
};

/**
 * Genera y descarga un archivo .ics (RFC 5545) con recordatorios 24h antes,
 * compatible con Google Calendar, Apple Calendar y Outlook.
 */
export const exportEventsToIcs = (events: EventoCalendario[], filename = 'miestudio-calendario.ics'): void => {
  const nowStamp = new Date().toISOString().replace(/[-:]/g, '').split('.')[0] + 'Z';

  const lines: string[] = [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    'PRODID:-//miEstudio//Calendario Academico//ES',
    'CALSCALE:GREGORIAN',
    'METHOD:PUBLISH',
    'X-WR-CALNAME:miEstudio - Exámenes y Entregas',
  ];

  events.forEach((ev) => {
    if (!ev.fecha) return;
    const dtStart = formatIcsDateTime(ev.fecha, ev.horarioInicio || '09:00', '09:00');
    const dtEnd = formatIcsDateTime(ev.fecha, ev.horarioFin || ev.horarioInicio || '11:00', '11:00');
    const descParts: string[] = [];
    if (ev.materiaNombre) descParts.push(`Materia: ${ev.materiaNombre}`);
    if (ev.tipo) descParts.push(`Tipo: ${ev.tipo}`);
    if (ev.modalidad) descParts.push(`Modalidad: ${ev.modalidad}`);
    if (ev.impactoAcademico) descParts.push(`Impacto: ${ev.impactoAcademico}`);

    lines.push(
      'BEGIN:VEVENT',
      `UID:${ev.id}@miestudio.app`,
      `DTSTAMP:${nowStamp}`,
      `DTSTART:${dtStart}`,
      `DTEND:${dtEnd}`,
      `SUMMARY:${escapeIcsText(ev.titulo)}`,
      `DESCRIPTION:${escapeIcsText(descParts.join(' | '))}`,
      ...(ev.aula ? [`LOCATION:${escapeIcsText(ev.aula)}`] : []),
      'BEGIN:VALARM',
      'TRIGGER:-PT24H',
      'ACTION:DISPLAY',
      `DESCRIPTION:${escapeIcsText('Recordatorio: ' + ev.titulo)}`,
      'END:VALARM',
      'END:VEVENT'
    );
  });

  lines.push('END:VCALENDAR');

  const blob = new Blob([lines.join('\r\n')], { type: 'text/calendar;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
};
