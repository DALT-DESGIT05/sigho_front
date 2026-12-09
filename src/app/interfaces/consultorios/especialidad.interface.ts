export interface Especialidad {
  codigo_especialidad: number;
  nombre_especialidad: string;
  codigo_upss_especialidad?: number;
  codigo_especialidad_interno?: string;
}

export interface EspecialidadIntervalo {
  intervalo: number;
}

/** Especialidades disponibles para la reserva de citas por internet. */
export interface EspecialidadInternet {
  codigo_upss_especialidad: number;
  codigo_especialidad: number;
  nombre_especialidad: string;
  codigo_especialidad_interno: number;
}
