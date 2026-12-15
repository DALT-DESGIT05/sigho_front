import { describe, expect, it } from 'vitest';
import {
  calcular_proteinas_requeridas,
  calcular_requerimientos_nutricionales,
  calcular_valor_distribuido,
  validar_factor_proteico,
  validar_grasas_porcentaje,
} from './nutricion-calculos.util';

describe('nutrition calculations', () => {
  it('calculates macronutrients and formula volume', () => {
    const resultado = calcular_requerimientos_nutricionales({
      pesoKg: 70,
      caloriasKcalDia: 2000,
      factorProteico: 1.2,
      grasasPorcentaje: 30,
      densidadEnergetica: 1.5,
    });

    expect(resultado?.proteinasGramos).toBeCloseTo(84, 2);
    expect(resultado?.carbohidratosGramos).toBeCloseTo(266, 2);
    expect(resultado?.grasasGramos).toBeCloseTo(66.67, 2);
    expect(resultado?.volumenMililitros).toBeCloseTo(1333.33, 2);
    expect(resultado?.esConsistente).toBe(true);
  });

  it('rejects parameters whose protein and fat energy exceed prescribed calories', () => {
    const resultado = calcular_requerimientos_nutricionales({
      pesoKg: 300,
      caloriasKcalDia: 500,
      factorProteico: 2,
      grasasPorcentaje: 40,
      densidadEnergetica: null,
    });

    expect(resultado).toBeNull();
  });

  it('calculates a proportional meal value', () => {
    expect(calcular_valor_distribuido(2000, 25)).toBe(500);
  });

  it('calculates required protein independently from the remaining nutrients', () => {
    expect(calcular_proteinas_requeridas(70, 1.2)).toBeCloseTo(84, 2);
    expect(calcular_proteinas_requeridas(0, 1.2)).toBeNull();
  });

  it.each([0.7, 2.1, 1.25])('rejects invalid protein factor %s', (factorProteico) => {
    expect(validar_factor_proteico(factorProteico)).not.toBeNull();
  });

  it.each([0.8, 1.2, 2])('accepts valid protein factor %s', (factorProteico) => {
    expect(validar_factor_proteico(factorProteico)).toBeNull();
  });

  it.each([19, 41, 30.5])('rejects invalid fat percentage %s', (grasasPorcentaje) => {
    expect(validar_grasas_porcentaje(grasasPorcentaje)).not.toBeNull();
  });

  it.each([20, 30, 40])('accepts valid fat percentage %s', (grasasPorcentaje) => {
    expect(validar_grasas_porcentaje(grasasPorcentaje)).toBeNull();
  });
});
