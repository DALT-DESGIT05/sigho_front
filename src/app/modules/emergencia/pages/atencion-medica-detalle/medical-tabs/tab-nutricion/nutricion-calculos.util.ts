export interface NutricionParametrosCalculo {
  pesoKg: number;
  caloriasKcalDia: number;
  factorProteico: number;
  grasasPorcentaje: number;
  densidadEnergetica: number | null;
}

export interface NutricionResultadosCalculo {
  proteinasGramos: number;
  carbohidratosGramos: number;
  grasasGramos: number;
  volumenMililitros: number | null;
  energiaMacronutrientes: number;
  diferenciaEnergetica: number;
  esConsistente: boolean;
}

const CALORIAS_POR_GRAMO_PROTEINA = 4;
const CALORIAS_POR_GRAMO_CARBOHIDRATO = 4;
const CALORIAS_POR_GRAMO_GRASA = 9;
const TOLERANCIA_ENERGETICA_PORCENTAJE = 0.02;
const TOLERANCIA_ENERGETICA_MINIMA = 10;
export const FACTOR_PROTEICO_MINIMO = 0.8;
export const FACTOR_PROTEICO_MAXIMO = 2;
export const FACTOR_PROTEICO_INCREMENTO = 0.1;
export const FACTOR_PROTEICO_INICIAL = 1.2;
export const GRASAS_PORCENTAJE_MINIMO = 20;
export const GRASAS_PORCENTAJE_MAXIMO = 40;
export const GRASAS_PORCENTAJE_INCREMENTO = 1;
export const GRASAS_PORCENTAJE_INICIAL = 30;

export function calcular_requerimientos_nutricionales(
  parametros: NutricionParametrosCalculo,
): NutricionResultadosCalculo | null {
  if (!son_parametros_validos(parametros)) {
    return null;
  }

  const proteinasGramos = calcular_proteinas_requeridas(parametros.pesoKg, parametros.factorProteico);
  if (proteinasGramos === null) {
    return null;
  }
  const grasasGramos = parametros.caloriasKcalDia * (parametros.grasasPorcentaje / 100) / CALORIAS_POR_GRAMO_GRASA;
  const carbohidratosGramos = (
    parametros.caloriasKcalDia
    - proteinasGramos * CALORIAS_POR_GRAMO_PROTEINA
    - grasasGramos * CALORIAS_POR_GRAMO_GRASA
  ) / CALORIAS_POR_GRAMO_CARBOHIDRATO;

  if (carbohidratosGramos < 0) {
    return null;
  }

  const volumenMililitros = parametros.densidadEnergetica === null
    ? null
    : parametros.caloriasKcalDia / parametros.densidadEnergetica;
  const energiaMacronutrientes =
    proteinasGramos * CALORIAS_POR_GRAMO_PROTEINA
    + carbohidratosGramos * CALORIAS_POR_GRAMO_CARBOHIDRATO
    + grasasGramos * CALORIAS_POR_GRAMO_GRASA;
  const diferenciaEnergetica = energiaMacronutrientes - parametros.caloriasKcalDia;
  const tolerancia = Math.max(
    TOLERANCIA_ENERGETICA_MINIMA,
    parametros.caloriasKcalDia * TOLERANCIA_ENERGETICA_PORCENTAJE,
  );

  return {
    proteinasGramos,
    carbohidratosGramos,
    grasasGramos,
    volumenMililitros,
    energiaMacronutrientes,
    diferenciaEnergetica,
    esConsistente: Math.abs(diferenciaEnergetica) <= tolerancia,
  };
}

export function calcular_valor_distribuido(valorDiario: number, porcentaje: number | null): number {
  return valorDiario * (porcentaje ?? 0) / 100;
}

export function calcular_proteinas_requeridas(pesoKg: number, factorProteico: number): number | null {
  if (pesoKg <= 0 || validar_factor_proteico(factorProteico) !== null) {
    return null;
  }

  return pesoKg * factorProteico;
}

export function validar_factor_proteico(factorProteico: number): string | null {
  if (!Number.isFinite(factorProteico)) {
    return 'Ingrese un factor proteico válido.';
  }
  if (factorProteico < FACTOR_PROTEICO_MINIMO) {
    return `El factor proteico no puede ser menor que ${FACTOR_PROTEICO_MINIMO.toFixed(1)} g/kg/día.`;
  }
  if (factorProteico > FACTOR_PROTEICO_MAXIMO) {
    return `El factor proteico no puede superar ${FACTOR_PROTEICO_MAXIMO.toFixed(1)} g/kg/día.`;
  }

  const pasos = factorProteico / FACTOR_PROTEICO_INCREMENTO;
  if (Math.abs(pasos - Math.round(pasos)) > 0.000001) {
    return `El factor proteico debe registrarse en incrementos de ${FACTOR_PROTEICO_INCREMENTO.toFixed(1)} g/kg/día.`;
  }

  return null;
}

export function validar_grasas_porcentaje(grasasPorcentaje: number): string | null {
  if (!Number.isFinite(grasasPorcentaje)) {
    return 'Ingrese un porcentaje de grasas válido.';
  }
  if (grasasPorcentaje < GRASAS_PORCENTAJE_MINIMO) {
    return `El porcentaje de grasas no puede ser menor que ${GRASAS_PORCENTAJE_MINIMO}%.`;
  }
  if (grasasPorcentaje > GRASAS_PORCENTAJE_MAXIMO) {
    return `El porcentaje de grasas no puede superar ${GRASAS_PORCENTAJE_MAXIMO}%.`;
  }

  const pasos = grasasPorcentaje / GRASAS_PORCENTAJE_INCREMENTO;
  if (Math.abs(pasos - Math.round(pasos)) > 0.000001) {
    return `El porcentaje de grasas debe registrarse en incrementos de ${GRASAS_PORCENTAJE_INCREMENTO}%.`;
  }

  return null;
}

function son_parametros_validos(parametros: NutricionParametrosCalculo): boolean {
  return parametros.pesoKg > 0
    && parametros.caloriasKcalDia > 0
    && validar_factor_proteico(parametros.factorProteico) === null
    && validar_grasas_porcentaje(parametros.grasasPorcentaje) === null
    && (parametros.densidadEnergetica === null || parametros.densidadEnergetica > 0);
}
