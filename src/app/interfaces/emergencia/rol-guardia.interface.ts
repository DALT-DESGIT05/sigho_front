export interface RolGuardiaDia {
  dia: number;
  fecha: string;
  dia_semana: string;
  es_fin_semana: boolean;
}

export interface RolGuardiaTurnoCelda {
  dia: number;
  id_prog_per: number | null;
  id_horario_turno: number | null;
  turno_codigo: string | null;
  turno_desc: string | null;
  horas: number;
}

export interface RolGuardiaPersonal {
  id_persona: number;
  nombre_completo: string;
  /** M_TIPO_PERSONAL.COD_TIP_PERSONAL: 'MED' (médico) o 'TEC' (técnica en enfermería). */
  tipo_personal_codigo: string | null;
  tipo_personal: string | null;
  id_especialidad: number;
  especialidad: string;
  turnos: RolGuardiaTurnoCelda[];
  total_horas: number;
  horas_objetivo: number;
}

export interface RolGuardiaMatriz {
  mes: number;
  anio: number;
  id_especialidad: number | null;
  dias: RolGuardiaDia[];
  personal: RolGuardiaPersonal[];
}

export interface TurnoGuardiaCatalogo {
  id_horario_turno: number;
  descripcion: string;
  codigo: string;
  horas: number;
}

export interface EspecialidadGuardiaCatalogo {
  id_especialidad: number;
  nombre: string;
}

export interface GuardarCeldaGuardiaRequest {
  id_persona: number;
  id_especialidad: number;
  fecha: string;
  id_horario_turno: number | null;
}

export interface GuardarCeldaGuardiaResponse {
  id_persona: number;
  id_especialidad: number;
  dia: number;
  fecha: string;
  id_horario_turno: number | null;
  turno_codigo: string | null;
  total_horas: number;
}

export interface ObtenerMatrizGuardiaRequest {
  mes: number;
  anio: number;
  id_especialidad?: number | null;
}
