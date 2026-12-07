export interface TipoEstanciaHospitalizacion {
  tipo_estancia_id: number;
  codigo: string;
  nombre: string;
}

export interface TipoDietaHospitalizacion {
  tipo_dieta_id: number;
  codigo: string;
  nombre: string;
  indicacion_clinica?: string | null;
}

export interface ServicioDestinoHospitalizacion {
  servicio_id: number;
  codigo?: string;
  nombre: string;
  tipo_estancia_id?: number | null;
}

export interface MotivoHospitalizacion {
  motivo_id: number;
  codigo: string;
  nombre: string;
}

export interface OrdenHospitalizacion {
  orden_hospitalizacion_id: number;
  diagnostico_id: number;
  diagnostico_codigo: string;
  diagnostico_nombre: string;
  motivo_id: number;
  motivo_codigo: string;
  motivo_nombre: string;
  tipo_estancia_id?: number | null;
  tipo_estancia_codigo?: string | null;
  tipo_estancia_nombre?: string | null;
  servicio_destino_id?: number | null;
  servicio_destino_nombre?: string | null;
  estado_clinico?: string | null;
  tipo_dieta_id?: number | null;
  tipo_dieta_nombre?: string | null;
  tipo_reposo?: string | null;
  ind_aislamiento?: number | null;
  orden_estado_codigo?: string | null;
  orden_estado_nombre?: string | null;
  emitida?: boolean;
  observacion: string | null;
  fecha_registro: string | null;
}

export interface HospitalizacionContexto {
  ordenes: OrdenHospitalizacion[];
  motivos: MotivoHospitalizacion[];
  tipos_estancia?: TipoEstanciaHospitalizacion[];
  servicios_destino?: ServicioDestinoHospitalizacion[];
  tipos_dieta?: TipoDietaHospitalizacion[];
}

export interface GuardarHospitalizacionRequest {
  atencion_id: number;
  diagnostico_ids: number[];
  motivo_id: number;
  observacion: string;
  tipo_estancia_id?: number | null;
  servicio_destino_id?: number | null;
  estado_clinico?: string | null;
  tipo_dieta_id?: number | null;
  tipo_reposo?: string | null;
  ind_aislamiento?: number | null;
}
