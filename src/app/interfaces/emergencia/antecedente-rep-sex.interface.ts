export interface CatalogoRepSexItem {
  codigo: string;
  nombre: string;
}

export interface CicloMenstrualCatalogo extends CatalogoRepSexItem {
  id_ciclo: number;
}

export interface OrientacionSexualCatalogo extends CatalogoRepSexItem {
  id_orien_sex: number;
}

export interface ResultadoPapCatalogo extends CatalogoRepSexItem {
  id_resul_pap: number;
}

export interface MetodoAnticonceptivoCatalogo extends CatalogoRepSexItem {
  id_met_anticon: number;
}

export interface ResultadoMamografiaCatalogo extends CatalogoRepSexItem {
  id_resul_mamograf: number;
}

export interface AntecedenteRepSex {
  antecedente_rep_sex_id: number;
  id_ciclo: number;
  ciclo_nombre: string;
  id_orien_sex: number;
  orientacion_nombre: string;
  id_resul_pap: number | null;
  resultado_pap_nombre: string | null;
  id_met_anticon: number | null;
  metodo_anticonceptivo_nombre: string | null;
  id_resul_mamograf: number | null;
  resultado_mamografia_nombre: string | null;
  fur: string | null;
  dur_ciclo: number | null;
  dur_mes: number | null;
  gestas: number | null;
  partos: number | null;
  abortos: number | null;
  hijos_vivos: number | null;
  ult_par_abor: string | null;
  desea_embarazo: number | null;
  tiempo_uso_met: number | null;
  comentario: string | null;
  fecha_ult_pap: string | null;
  obs_ginecologica: string | null;
  ini_vida_sex: number | null;
  parejas_sex: number | null;
  acti_sex_actual: number | null;
  uso_preservativo: number | null;
  ets: number | null;
  obs_sexuales: string | null;
  fecha_registro: string;
}

export interface AntecedenteRepSexContexto {
  antecedentes_rep_sex: AntecedenteRepSex[];
  ciclos: CicloMenstrualCatalogo[];
  orientaciones: OrientacionSexualCatalogo[];
  resultados_pap: ResultadoPapCatalogo[];
  metodos_anticonceptivos: MetodoAnticonceptivoCatalogo[];
  resultados_mamografia: ResultadoMamografiaCatalogo[];
}

export interface RegistrarAntecedenteRepSexRequest {
  atencion_id: number;
  antecedente_rep_sex_id?: number;
  id_ciclo: number;
  id_orien_sex: number;
  id_resul_pap: number | null;
  id_met_anticon: number | null;
  id_resul_mamograf: number | null;
  fur: string | null;
  dur_ciclo: number | null;
  dur_mes: number | null;
  gestas: number | null;
  partos: number | null;
  abortos: number | null;
  hijos_vivos: number | null;
  ult_par_abor: string | null;
  desea_embarazo: number;
  tiempo_uso_met: number | null;
  comentario: string | null;
  fecha_ult_pap: string | null;
  obs_ginecologica: string | null;
  ini_vida_sex: number | null;
  parejas_sex: number | null;
  acti_sex_actual: number;
  uso_preservativo: number;
  ets: number;
  obs_sexuales: string | null;
}
