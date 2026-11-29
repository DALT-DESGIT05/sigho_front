export type PrioridadContrareferencia = 'ALTA' | 'MEDIA' | 'BAJA';

export interface DocumentoAdjuntoContrareferencia {
  id_ref_examen?: number;
  id_referencia?: number;
  ref_examen: string;
  fecha?: string;
  resul_examen: string;
  link_archivo: string | null;
}

export interface PasoTrazabilidadContrareferencia {
  titulo: string;
  fecha: string | null;
  completado: boolean;
  actual: boolean;
}

export interface ContrareferenciaCatalogoOption {
  id: number;
  nombre: string;
}

export interface ContrareferenciaContexto {
  id_referencia: number;
  nro_referencia: string;
  fecha_referencia: string;
  diagnostico_referencia: string;
  ipress_origen_nombre: string;
  medico_referencia: string;
  especialidad_referencia: string;
  prioridad: PrioridadContrareferencia;
  nro_contraref_sugerido: string;
  pasos_trazabilidad: PasoTrazabilidadContrareferencia[];
  examenes_adjuntos: DocumentoAdjuntoContrareferencia[];
  especialidades: ContrareferenciaCatalogoOption[];
  areas_recepcion: ContrareferenciaCatalogoOption[];
  ipress_destino: ContrareferenciaCatalogoOption[];
}

export interface ContrareferenciaFormValue {
  id_referencia: number;
  id_estado: number;
  id_persona_personal: number | null;
  medico_responsable_nombre: string;
  id_especialidad: number | null;
  id_cie10_dx_egreso: number | null;
  diagnostico_egreso_texto: string;
  id_area_recepcion: number | null;
  id_ipress_recepcion: number | null;
  profesional_origen_nombre: string;
  nro_contraref: string;
  fecha_ingreso: string;
  fecha_egreso: string;
  resumen_contraref: string;
  observaciones: string;
  indicaciones_seguimiento: string;
  medicacion_alta: string;
  observaciones_adicionales: string;
}

/** Contrato de persistencia alineado a T_CONTRAREFERENCIA. */
export interface ContrareferenciaPayload {
  id_referencia: number;
  id_estado: number;
  id_persona_personal: number | null;
  id_especialidad: number | null;
  id_cie10_dx_egreso: number | null;
  id_area_recepcion: number | null;
  nro_contraref: string;
  resumen_contraref: string;
  observaciones: string;
  fecha_egreso: string;
}

export interface ContrareferenciaResponse extends ContrareferenciaPayload {
  id_contraref: number;
}
