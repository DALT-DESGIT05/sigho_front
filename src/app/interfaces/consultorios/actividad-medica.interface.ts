export interface ActividadMedica {
  codigo_actividad_medica_ipress: number;
  codigo_actividad_medica: number;
  nombre_actividad_medica: string;
}

export interface ActividadMedicaInternet {
  codigo_actividad_medica: number;
  nombre_actividad_medica: string;
}

export interface ActividadMedicaProgramacion {
  codigo_actividad_medica_especialidad: number;
  codigo_actividad_medica: number;
  nombre_actividad_medica: string;
  intervalo: number;
}
export type ActividadMedicaConsultaExterna = ActividadMedicaInternet;
