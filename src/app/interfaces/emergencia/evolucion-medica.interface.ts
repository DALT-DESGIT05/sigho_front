export interface EvaluacionMedicaResumen {
  id_eva_medica: number;
  fecha_hora: string | null;
  motivo_consulta: string | null;
  signos_y_sintomas: string | null;
  plan_tratamiento: string | null;
}

export interface EvolucionMedica {
  id_evolucion: number;
  id_eva_medica: number;
  id_aten: number;
  fecha_hora: string | null;
  motivo: string | null;
  subjetivo: string | null;
  objetivo: string | null;
  analisis: string | null;
  plan: string | null;
  observaciones: string | null;
  fecha_registro: string;
}

export interface EvolucionMedicaContexto {
  evaluacion_medica: EvaluacionMedicaResumen | null;
  evoluciones: EvolucionMedica[];
  evaluaciones_medicas: EvaluacionMedicaHistorial[];
}

export interface EvaluacionMedicaHistorial {
  id_eva_medica: number;
  id_aten: number;
  id_tipo_nota: number;
  id_tipo_evaluac: number | null;
  fecha_hora: string | null;
  motivo_consulta: string | null;
  anamnesis: string | null;
  signos_y_sintomas: string | null;
  relato: string | null;
  examen_regional: string | null;
  hallazgos_clinicos: string | null;
  conclusiones_medicas: string | null;
  plan_tratamiento: string | null;
}

export interface RegistrarEvolucionMedicaRequest {
  atencion_id: number;
  fecha_hora?: string | null;
  motivo?: string | null;
  subjetivo: string;
  objetivo: string;
  analisis: string;
  plan: string;
  observaciones?: string | null;
}
