export type CondicionEvolutiva = 'FAVORABLE' | 'ESTACIONARIO' | 'DESFAVORABLE' | 'CRITICO';

export interface EvaluacionMedicaData {
  id_eva_medica?: number | null;
  id_tipo_nota?: number | null;
  id_tipo_evaluac?: number | null;
  id_prog_per?: number | null;
  tiempo_enfermedad: string;
  motivo_consulta: string;
  anamnesis: string;
  examen_regional: string;
  signos_y_sintomas: string;
  relato: string;
  plan_tratamiento?: string;
  hallazgos_clinicos?: string | null;
  conclusiones_medicas?: string | null;
  tipo_reg_evaluac: 1 | 2;
  condi_evolutiva?: CondicionEvolutiva;
}

export interface EvaluacionMedicaResponse extends EvaluacionMedicaData {
  evaluacion_id: number;
  atencion_id: number;
  fecha_hora: string;
  condiciones_evolutivas: readonly { value: CondicionEvolutiva; label: string }[];
  tipos_reevaluacion: readonly TipoReevaluacion[];
}

export interface TipoReevaluacion {
  id: number;
  codigo: string;
  nombre: string;
  finalidad: string | null;
}

export interface FuncionBiologica {
  funcion_id: number;
  codigo: string;
  nombre: string;
  estado_id: number | null;
  estado_codigo: string | null;
  estado_nombre: string | null;
  observacion: string | null;
}

export interface ExamenRegional {
  examen_id: number;
  codigo: string;
  nombre: string;
  estado_id: number | null;
  estado_codigo: string | null;
  estado_nombre: string | null;
  estado_tipo: 'CONSERVADO' | 'PATOLOGICO' | 'NO_EVALUADO' | null;
  observacion: string | null;
}

export interface EstadoExamenRegional {
  estado_id: number;
  estado_codigo: string | null;
  estado_nombre: string;
  estado_tipo: 'CONSERVADO' | 'PATOLOGICO' | 'NO_EVALUADO' | null;
}

export interface ExamenRegionalContexto {
  tipo_reg_evaluac: 1 | 2;
  estados: EstadoExamenRegional[];
  examenes_regionales: ExamenRegional[];
}

export interface GuardarEvaluacionRequest {
  atencion_id: number;
  evaluacion: EvaluacionMedicaData;
  funciones_biologicas?: readonly FuncionBiologica[];
  examenes_regionales?: readonly ExamenRegional[];
}
