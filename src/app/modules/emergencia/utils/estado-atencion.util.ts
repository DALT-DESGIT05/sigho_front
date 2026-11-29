export interface EstadoAtencionVisual {
  clase: string;
  texto_fallback: string;
  descripcion: string;
}

export interface BadgeEstadoAtencion {
  texto: string;
  clases: string;
  title: string;
}

export interface ContextoFallbackEstadoAtencion {
  estado_seguimiento?: string | null;
  fecha_hora_llamada_med?: string | null;
}

const MAPA_ESTADOS_ATENCION: Readonly<Record<string, EstadoAtencionVisual>> = {
  SIAT_01: {
    clase: 'amber',
    texto_fallback: 'Pendiente de atención',
    descripcion: 'Paciente clasificado en triaje que espera atención médica.',
  },
  SIAT_02: {
    clase: 'primary',
    texto_fallback: 'Llamado a atención',
    descripcion: 'Paciente convocado para ingresar al consultorio.',
  },
  SIAT_03: {
    clase: 'success',
    texto_fallback: 'En atención',
    descripcion: 'El médico está realizando la evaluación clínica.',
  },
  SIAT_04: {
    clase: 'orange',
    texto_fallback: 'En reevaluación',
    descripcion: 'Paciente requiere una nueva evaluación médica.',
  },
  SIAT_05: {
    clase: 'purple',
    texto_fallback: 'En espera de resultados',
    descripcion: 'Espera resultados de laboratorio o imágenes.',
  },
  SIAT_06: {
    clase: 'info',
    texto_fallback: 'Derivado',
    descripcion: 'Fue referido a otro servicio o establecimiento.',
  },
  SIAT_07: {
    clase: 'success-dark',
    texto_fallback: 'Alta médica',
    descripcion: 'Médico autorizó su salida.',
  },
  SIAT_08: {
    clase: 'secondary',
    texto_fallback: 'Retiro voluntario',
    descripcion: 'Paciente decide retirarse sin completar la atención.',
  },
  SIAT_09: {
    clase: 'danger-dark',
    texto_fallback: 'Fallecido',
    descripcion: 'Se registró el fallecimiento del paciente durante el proceso de atención.',
  },
  SIAT_10: {
    clase: 'secondary',
    texto_fallback: 'Anulado',
    descripcion: 'Atención anulada.',
  },
  PTRI: {
    clase: 'secondary',
    texto_fallback: 'Por triar',
    descripcion: 'Paciente registrado en emergencia que aún no pasa por triaje.',
  },
  TRI: {
    clase: 'success',
    texto_fallback: 'Triado',
    descripcion: 'Triaje completado.',
  },
  ETRI: {
    clase: 'warning',
    texto_fallback: 'En triaje',
    descripcion: 'Paciente en evaluación de triaje.',
  },
  REEV: {
    clase: 'danger',
    texto_fallback: 'Reevaluación',
    descripcion: 'Paciente requiere reevaluación en triaje.',
  },
};

/**
 * Resuelve la presentación del badge para estados de atención y seguimiento de Emergencia.
 */
export function resolver_badge_estado_atencion(
  codigo: string | null | undefined,
  nombre_fallback?: string | null,
  contexto?: ContextoFallbackEstadoAtencion,
): BadgeEstadoAtencion {
  const codigo_normalizado = (codigo ?? '').trim().toUpperCase();
  const nombre_limpio = (nombre_fallback ?? '').trim();
  const config = MAPA_ESTADOS_ATENCION[codigo_normalizado];

  if (config) {
    return {
      texto: nombre_limpio || config.texto_fallback,
      clases: config.clase,
      title: config.descripcion,
    };
  }

  if (contexto?.fecha_hora_llamada_med) {
    return {
      texto: nombre_limpio || 'En atención',
      clases: 'success',
      title: MAPA_ESTADOS_ATENCION['SIAT_03'].descripcion,
    };
  }

  if (contexto?.estado_seguimiento === 'TRIADO') {
    return {
      texto: nombre_limpio || 'Triado',
      clases: 'success',
      title: MAPA_ESTADOS_ATENCION['TRI'].descripcion,
    };
  }

  return {
    texto: nombre_limpio || '-',
    clases: 'secondary',
    title: '',
  };
}
