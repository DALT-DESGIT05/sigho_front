export interface AntecedenteHabito {
  antecedente_habito_id: number;
  id_habitos: number;
  habito_codigo: string;
  habito_nombre: string;
  tiempo_consumo: number | null;
  fecha_inicio_consu: string | null;
  fecha_termino_cons: string | null;
  ind_act_realiza: number | null;
  observacion: string | null;
  estado_codigo: string;
  estado_nombre: string;
  fecha_registro: string;
}

export interface HabitoCatalogo {
  id_habitos: number;
  codigo: string;
  nombre: string;
}

export interface AntecedenteHabitoContexto {
  antecedentes_habitos: AntecedenteHabito[];
  habitos: HabitoCatalogo[];
}

export interface RegistrarAntecedenteHabitoRequest {
  atencion_id: number;
  antecedente_habito_id?: number;
  id_habitos: number;
  tiempo_consumo: number | null;
  fecha_inicio_consu: string | null;
  fecha_termino_cons: string | null;
  ind_act_realiza: number | null;
  observacion: string | null;
}
