import { BadgeEstadoAtencion, EstadoAtencionVisual } from './estado-atencion.util';

const MAPA_ESTADOS_TRIAJE: Readonly<Record<string, EstadoAtencionVisual>> = {
  ETRI: {
    clase: 'primary',
    texto_fallback: 'En Triaje',
    descripcion: 'Atención en proceso de clasificación en triaje.',
  },
  TRI: {
    clase: 'success',
    texto_fallback: 'Triado',
    descripcion: 'Etapa de triaje finalizada satisfactoriamente.',
  },
  REEV: {
    clase: 'amber',
    texto_fallback: 'Requiere reevaluación',
    descripcion: 'El paciente necesita una nueva revisión en triaje.',
  },
  PTRI: {
    clase: 'secondary',
    texto_fallback: 'Por triar',
    descripcion: 'Caso pendiente de clasificación en triaje.',
  },
  ANU: {
    clase: 'danger',
    texto_fallback: 'Anulado',
    descripcion: 'Registro de triaje anulado.',
  },
  SIAT_10: {
    clase: 'danger',
    texto_fallback: 'Anulado',
    descripcion: 'Atención anulada.',
  },
};

export function resolver_badge_estado_triaje(
  codigo: string | null | undefined,
  nombre?: string | null,
): BadgeEstadoAtencion {
  const key = codigo?.trim().toUpperCase() ?? '';
  const visual = MAPA_ESTADOS_TRIAJE[key] ?? MAPA_ESTADOS_TRIAJE['PTRI'];
  const texto = nombre?.trim() || visual.texto_fallback;

  return {
    texto,
    clases: `status-badge status-badge--${visual.clase}`,
    title: visual.descripcion,
  };
}
