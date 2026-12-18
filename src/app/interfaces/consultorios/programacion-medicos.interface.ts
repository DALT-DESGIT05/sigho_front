// Registrar programación médica
export interface StoreProgramacionMedico {
  persona: number;
  fecha_inicio: string;
  fecha_fin: string;
  turno: number;
  actividad_medica_especialidad: number;
  hora_inicio: string;
  hora_fin: string;
  ipress_programacion: number;
}

// Filtros para consultar programaciones por mes
export interface FiltrosProgramacionMedicoMes {
  persona: number;
  upss_especialidad: number;
  mes: number;
  anio: number;
}

// Respuesta de Laravel: listado mensual de programaciones
export interface ProgramacionMedicoMes {
  codigo_programacion_medico: number;
  fecha: string;
  hora_inicio: string;
  hora_fin: string | null;
  cant_cupos: number | null;
  cant_reservado: number | null;
  cant_reservado_adi: number | null;
  canti_adi: number | null;
  intervalo: number | null;
  actividad_medica_especialidad: number;
  actividad_medica_descripcion: string | null;
  turno: number;
  turno_descripcion: string | null;
  publicado: number;
  cod_ipress_ejecucion: number;
  ipress_ejecucion_sigla: string | null;
}

// Modelo de presentación para la tabla
export interface ProgramacionMedico {
  id: number;
  fecha: string;
  turno: string;
  actividad_medica: string;
  ipress: string;
  hora_inicio: string;
  hora_termino: string;
  reservados: string;
  adicionales: string;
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

export interface DatosModalProgramacion {
  codigo_upss_especialidad: number;
  nombre_upss: string;
  codigo_especialidad: number;
  nombre_especialidad: string;
  codigo_medico: number;
  nombre_medico: string;
  fecha_inicio: string;
  fecha_termino: string;
}
export interface FiltrosHorasProgramacionMedico {
  persona: number;
  upss_especialidad: number;
  hor_mes: number;
  hor_anio: number;
}

export interface HorasProgramacionMedico {
  cant_horas: string;
  cant_minutos: number;
}

/** Filtros para consultar programaciones médicas por mes e IPRESS. */
export interface FiltrosProgramacionMedicoMesIpress
  extends FiltrosProgramacionMedicoMes {
  ipress: number;
}

/** Datos para publicar o despublicar programaciones médicas por IPRESS. */
export interface PublicacionProgramacionMedicoIpress {
  ipress: number;
  programacion_medico: number[];
}

/** Modelo de presentación para la tabla de publicación de programaciones. */
export interface PublicacionProgramacionMedico {
  id: number;
  fecha: string;
  turno: string;
  actividad_medica: string;
  ipress: string;
  horario: string;
  publicado: number;
}

/** Programaciones médicas del día por IPRESS de ejecución y especialidad. */
export interface ProgramacionMedicoDia {
  codigo_programacion_medico: number;
  codigo_horario: number;
  fecha: string;
  hora_inicio: string;
  hora_fin: string | null;
  turno: string | null;
  intervalo: number | null;
  cantidad_cupos: number | null;
  cantidad_reservados: number;
  cantidad_adicionales_reservados: number;
  cantidad_cupos_adicionales: number | null;
  publicado: number;
  ipress_ejecucion: number | null;
  codigo_persona: number;
  codigo_especialidad: number;
  nombres: string;
  apellido_paterno: string;
  apellido_materno: string | null;
  sexo: string | null;
  atenciones: AtencionProgramacionMedico[];
}
