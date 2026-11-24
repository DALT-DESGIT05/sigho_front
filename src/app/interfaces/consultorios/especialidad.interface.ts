export interface Especialidad {
  codigo_especialidad: number;
  nombre_especialidad: string;
}

export interface EspecialidadIntervalo {
  intervalo: number;
}
/** Especialidades disponibles para la reserva de citas por internet. */
export interface EspecialidadInternet extends Especialidad {
  codigo_actividad_medica: number;
}
