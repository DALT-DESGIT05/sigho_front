// Registrar programación médica
export interface StoreProgramacionMedico {
  persona: number;
  especialidad: number;
  fecha_inicio: string;
  fecha_fin: string;
  turno: number;
  actividad_medica_ipress: number;
  hora_inicio: string;
  hora_fin: string;
}

// Filtros para consultar programaciones por mes
export interface FiltrosProgramacionMedicoMes {
  persona: number;
  especialidad: number;
  mes: number;
  anio: number;
}

// Respuesta de Laravel
// Respuesta de Laravel
export interface ProgramacionMedicoMes {
  codigo_programacion_medico: number;
  fecha: string;
  hora_inicio: string | null;
  hora_fin: string | null;
  cant_cupos: number;
  intervalo: number;
  actividad_medica_ipress: number;
  actividad_medica_descripcion: string | null; // NUEVO
  turno: number;
  turno_descripcion: string | null; // NUEVO
  publicado: number;
}

export interface ProgramacionMedico {
  id: number;
  fecha: string;
  turno: string;
  actividad_medica: string;
  hora_inicio: string;
  hora_termino: string;
  cupos: number;
  reservados: number | string;
  adicionales: number | string;
  disponibles: number | string;
}

/** Atención registrada dentro de una programación médica. */
export interface AtencionProgramacionMedico {
  hora_cita: string | null;
}

/** Programaciones médicas publicadas para la reserva de citas. */
export interface ProgramacionMedicoInternet {
  codigo_programacion_medico: number;
  fecha: string;
  cant_cupos: number;
  cant_reservado: number;
  hora_inicio: string;
  hora_fin: string | null;
  intervalo: number;
  turno_descripcion: string;
  atenciones: AtencionProgramacionMedico[];
}
