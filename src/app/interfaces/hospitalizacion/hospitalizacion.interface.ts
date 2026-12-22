import type { PaletteColor } from '../util.interface';

export const COLOR_ESTADO_HOSPITALIZACION: Record<string, PaletteColor> = {
  PEND: 'warning',
  EVAL: 'primary',
  OBS: 'danger',
  APRO: 'success',
  ESPC: 'warning',
  CAMA: 'purple',
  INGP: 'info',
  HOSP: 'success',
  CANC: 'secondary',
  VENC: 'danger',
  FIR: 'success',
};

export function colorEstadoHospitalizacion(codigo?: string | null): PaletteColor {
  return COLOR_ESTADO_HOSPITALIZACION[(codigo ?? '').toUpperCase()] ?? 'secondary';
}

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
  atencion_id: number;
  hospitalizacion_id?: number | null;
  paciente_historia_clinica: string | null;
  paciente_documento: string | null;
  paciente_nombres: string | null;
  paciente_apellido_paterno: string | null;
  paciente_apellido_materno: string | null;
  paciente_edad?: number | null;
  paciente_sexo?: string | null;
  diagnostico_id: number;
  diagnostico_codigo: string;
  diagnostico_nombre: string;
  diagnostico_tipo_nombre?: string | null;
  diagnostico_clasificacion_nombre?: string | null;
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
  descripcion_motivo?: string | null;
  tipo_hosp?: string | null;
  dias_aprox_hos?: number | null;
  ind_aislamiento?: number | null;
  prioridad_id?: number | null;
  prioridad_codigo?: string | null;
  prioridad_nombre?: string | null;
  servicio_origen_nombre?: string | null;
  orden_estado_codigo?: string | null;
  orden_estado_nombre?: string | null;
  emitida?: boolean;
  observacion: string | null;
  fecha_registro: string | null;
}

export interface HospitalizacionContexto {
  ordenes: OrdenHospitalizacion[];
  motivos: MotivoHospitalizacion[];
  prioridades?: PrioridadOrdenMedica[];
  tipos_estancia?: TipoEstanciaHospitalizacion[];
  servicios_destino?: ServicioDestinoHospitalizacion[];
  tipos_dieta?: TipoDietaHospitalizacion[];
}

export interface HospitalizacionOrdenesContexto {
  ordenes: OrdenHospitalizacion[];
}

export interface HospitalizacionAdmisionPiso {
  admision_piso_id: number;
  atencion_id: number;
  orden_medica_id: number;
  hospitalizacion_id: number | null;
  paciente_id: number;
  paciente_historia_clinica: string | null;
  paciente_documento: string | null;
  paciente_nombres: string | null;
  paciente_apellido_paterno: string | null;
  paciente_apellido_materno: string | null;
  paciente_edad?: number | null;
  paciente_sexo?: string | null;
  diagnostico_codigo: string | null;
  diagnostico_nombre: string | null;
  especialidad_nombre: string | null;
  tipo_estancia_nombre: string | null;
  estancia_estado_id: number | null;
  admision_estado_id: number;
  admision_estado_codigo?: string | null;
  admision_estado_nombre: string | null;
  fecha_hora_hosp: string | null;
  fecha_orden: string | null;
  observacion: string | null;
}

export interface HospitalizacionCamaDisponible {
  cama_id: number;
  cama_codigo: string | null;
  cama_estado_id: number;
  cama_estado_codigo: string | null;
  tipo_cama_id: number;
  cama_estado_nombre: string | null;
  tipo_cama_nombre: string | null;
  ambiente_codigo: string | null;
  ambiente_nombre: string | null;
  ambiente_id: number;
  tipo_ambiente_id: number;
  tipo_ambiente_nombre: string | null;
  piso_id: number | null;
  piso_codigo: string | null;
  piso_nombre: string | null;
  area_id: number | null;
  area_codigo: string | null;
  area_nombre: string | null;
  upss_id: number | null;
  upss_codigo: string | null;
  upss_nombre: string | null;
  upss_especialidad_id: number | null;
  especialidad_nombre: string | null;
  sector_id: number | null;
  sector_nombre: string | null;
  asignacion_cama_id: number | null;
  paciente_id: number | null;
  paciente_documento: string | null;
  paciente_nombres: string | null;
  paciente_apellido_paterno: string | null;
  paciente_apellido_materno: string | null;
  paciente_edad?: number | null;
  paciente_sexo?: string | null;
}

export interface HospitalizacionPaciente {
  asignacion_cama_id: number;
  estancia_id: number;
  hospitalizacion_id: number;
  admision_piso_id: number;
  atencion_id: number;
  paciente_id: number;
  paciente_historia_clinica: string | null;
  paciente_grado_codigo: string | null;
  paciente_grado_nombre: string | null;
  paciente_edad: number | null;
  paciente_sexo: string | null;
  especialidad_id: number | null;
  especialidad_codigo: string | null;
  especialidad_nombre: string | null;
  upss_especialidad_id: number | null;
  paciente_documento: string | null;
  paciente_nombres: string | null;
  paciente_apellido_paterno: string | null;
  paciente_apellido_materno: string | null;
  cama_id: number;
  cama_codigo: string | null;
  cama_estado_id: number;
  cama_estado_codigo: string | null;
  cama_estado_nombre: string | null;
  ambiente_id: number;
  ambiente_codigo: string | null;
  ambiente_nombre: string | null;
  tipo_cama_codigo: string | null;
  tipo_cama_nombre: string | null;
  servicio_nombre: string | null;
  condicion_codigo: string | null;
  condicion_nombre: string | null;
  medico_apellido_paterno: string | null;
  medico_apellido_materno: string | null;
  medico_nombres: string | null;
  medico_sexo: string | null;
  diagnostico_codigo: string | null;
  diagnostico_nombre: string | null;
  piso_nombre: string | null;
  sector_nombre: string | null;
  fecha_asignacion: string | null;
  fecha_hora_ingreso: string | null;
}

export interface AsignarCamaHospitalizacionRequest {
  admision_piso_id: number;
  cama_id: number;
}

export interface MoverPacienteHospitalizacionRequest {
  admision_piso_id: number;
  tipo_mov_id: 6 | 7;
  ambiente_destino_id: number;
  cama_destino_id: number;
}

export interface MoverPacienteHospitalizacionResponse {
  movimiento_id: number;
  cama_origen_id: number;
  cama_destino_id: number;
  ambiente_origen_id: number;
  ambiente_destino_id: number;
  asignacion_cama_id: number;
}

export interface GuardarHospitalizacionRequest {
  atencion_id: number;
  prioridad_id: number;
  diagnostico_ids: number[];
  motivo_id: number;
  observacion: string;
  tipo_hosp?: string | null;
  tipo_estancia_id?: number | null;
  servicio_destino_id?: number | null;
  estado_clinico?: string | null;
  tipo_dieta_id?: number | null;
  tipo_reposo?: string | null;
  ind_aislamiento?: number | null;
  dias_aprox_hos?: number | null;
  descripcion_motivo?: string | null;
}
import { PrioridadOrdenMedica } from '../emergencia/interconsulta.interface';
