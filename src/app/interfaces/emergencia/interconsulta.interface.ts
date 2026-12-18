export interface PrioridadOrdenMedica {
  prioridad_id: number;
  codigo: string;
  nombre: string;
  descripcion: string;
  color: string;
}

export interface AreaInterconsulta {
  area_id: number;
  nombre: string;
}

export interface EspecialidadInterconsulta {
  especialidad_id: number;
  nombre: string;
  area_id?: number | null;
}

export interface PersonalInterconsulta {
  programacion_personal_id: number | null;
  especialidad_id: number;
  especialidad: string;
  nombre_completo: string;
  turno: string;
  hora_inicio: string;
  hora_fin: string;
}

export interface OrdenInterconsulta {
  interconsulta_id: number;
  orden_id: number;
  prioridad_id: number;
  prioridad_codigo: string;
  prioridad_nombre: string;
  diagnostico_id: number;
  diagnostico_codigo: string;
  diagnostico_nombre: string;
  diagnostico_clasif?: string | null;
  especialidad_id: number;
  especialidad_nombre: string;
  area_id: number;
  area_nombre: string;
  upss_nombre?: string | null;
  programacion_personal_id: number | null;
  personal_nombre: string;
  que_solicita: string;
  observaciones: string | null;
  solicita_examen?: string | null;
  modalidad_atencion?: string | null;
  lugar_evaluacion?: string | null;
  estado_codigo: string;
  estado_nombre: string;
  fecha_hora_orden: string;
}

export interface InterconsultaContexto {
  ordenes: OrdenInterconsulta[];
  areas: AreaInterconsulta[];
  especialidades: EspecialidadInterconsulta[];
  personal: PersonalInterconsulta[];
  prioridades: PrioridadOrdenMedica[];
}

export interface GuardarInterconsultaRequest {
  atencion_id: number;
  eva_medica_id?: number | null;
  prioridad_id: number;
  diagnostico_id: number;
  especialidad_id: number;
  area_id: number;
  programacion_personal_id: number | null;
  que_solicita: string;
  observaciones: string;
  modalidad_atencion?: string;
  lugar_evaluacion?: string;
  solicita_examen?: string;
}
