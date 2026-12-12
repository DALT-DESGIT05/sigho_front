import type { RegistrarDescansoMedicoRequest } from '../emergencia/descanso-medico.interface';

export interface TipoAlta {
  id_tipo_alta: number;
  cod_tip_alta: string;
  nomb_tip_alta: string;
}

export interface DestinoEgreso {
  id_egreso: number;
  cod_egreso: string;
  nomb_egreso: string;
}

export interface CondicionAlta {
  id_condi_alta: number;
  cod_condi_alta: string;
  nomb_condi_alta: string;
}

export interface EspecialidadConsultaExterna {
  id_especialidad: number;
  cod_especialidad: string;
  nombre: string;
}

export interface AltaPacienteCatalogos {
  tipos_alta: TipoAlta[];
  destinos: DestinoEgreso[];
  condiciones: CondicionAlta[];
  especialidades_consulta_externa: EspecialidadConsultaExterna[];
}

export interface RegistrarAltaPacienteRequest {
  tipo_alta_id: number;
  egreso_id: number;
  condi_alta_id: number;
  observaciones?: string | null;
  motivo_ret_voluntario?: string | null;
  resumen_egreso?: string | null;
  ind_act_fisica?: string | null;
  fecha_proxima_control?: string | null;
  id_espec_prox_control?: number | null;
  fech_hora_fallecimiento?: string | null;
  id_cie10_fallecimiento?: number | null;
  ind_necropsia?: boolean | null;
  ape_nom_recibe_cuerpo?: string | null;
  descanso_medico?: RegistrarDescansoMedicoRequest | null;
}
