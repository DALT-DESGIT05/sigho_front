export interface Diagnostico {
  diagnostico_id: number;
  cie10_id: number;
  cie10_actual_id: number;
  cie10_mod_id: number | null;
  codigo: string;
  descripcion: string;
  tipo_id: number;
  tipo_codigo: string;
  tipo_nombre: string;
  clasificacion_id: number | null;
  clasificacion_codigo: string | null;
  clasificacion_nombre: string | null;
  observacion: string | null;
  situ_dx: 'PERSISTE' | 'RESUELTO' | 'DESCARTADO' | 'MODIFICADO' | null;
}

export interface TipoDiagnostico {
  tipo_id: number;
  codigo: string;
  nombre: string;
  descripcion: string | null;
}

export interface DiagnosticoCatalogo {
  cie10_id: number;
  codigo: string;
  descripcion: string;
}

export interface DiagnosticoContexto {
  diagnosticos: Diagnostico[];
  tipos: TipoDiagnostico[];
  clasificaciones: TipoDiagnostico[];
}

export interface GuardarDiagnosticoRequest {
  atencion_id: number;
  eva_medica_id: number;
  cie10_id: number;
  tipo_id: number;
  clasificacion_id: number;
  observacion: string;
}

export interface ActualizarDiagnosticoRequest {
  atencion_id: number;
  diagnostico_id: number;
  cie10_id: number;
  tipo_id: number;
  clasificacion_id: number | null;
  observacion: string;
  situ_dx?: 'PERSISTE' | 'RESUELTO' | 'DESCARTADO' | 'MODIFICADO';
  cie10_mod_id?: number | null;
  eva_medica_id?: number | null;
}
