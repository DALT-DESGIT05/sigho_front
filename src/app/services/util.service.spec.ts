import { UtilService } from './util.service';

describe('UtilService: clasificación de signos vitales', () => {
  const util = new UtilService();

  it('clasifica valores vacíos y rangos de temperatura', () => {
    expect(util.temperature_status(null, 45)).toBe('secondary');
    expect(util.temperature_status(37, 45)).toBe('success');
    expect(util.temperature_status(38.5, 45)).toBe('warning');
    expect(util.temperature_status(40, 45)).toBe('danger');
    expect(util.temperature_status(38, 0)).toBe('danger');
  });

  it('aplica rangos según la edad en los demás signos vitales', () => {
    expect(util.heart_rate_status(120, 0)).toBe('success');
    expect(util.heart_rate_status(120, 45)).toBe('warning');
    expect(util.respiratory_rate_status(35, 0)).toBe('success');
    expect(util.respiratory_rate_status(35, 45)).toBe('danger');
    expect(util.systolic_status(120, 45)).toBe('success');
    expect(util.diastolic_status(120, 45)).toBe('danger');
  });

  it('clasifica el IMC y devuelve su descripción', () => {
    expect(util.imc_status(null)).toBe('secondary');
    expect(util.imc_status(24)).toBe('success');
    expect(util.imc_status(27)).toBe('warning');
    expect(util.imc_status(31)).toBe('danger');
    expect(util.imc_descripcion(27)).toBe('Sobrepeso');
  });

  it('clasifica saturación y perímetro abdominal según los rangos existentes', () => {
    expect(util.saturation_status(null)).toBe('secondary');
    expect(util.saturation_status(91)).toBe('danger');
    expect(util.saturation_status(92)).toBe('warning');
    expect(util.saturation_status(95)).toBe('success');
    expect(util.abdominal_perimeter_status(null, 'F')).toBe('secondary');
    expect(util.abdominal_perimeter_status(79, 'F')).toBe('success');
    expect(util.abdominal_perimeter_status(80, 'FEMENINO')).toBe('warning');
    expect(util.abdominal_perimeter_status(88, 'F')).toBe('danger');
    expect(util.abdominal_perimeter_status(93, 'M')).toBe('success');
    expect(util.abdominal_perimeter_status(94, 'M')).toBe('warning');
    expect(util.abdominal_perimeter_status(102, 'M')).toBe('danger');
  });

  it('clasifica Glasgow y deja sin clasificar los valores inválidos', () => {
    expect(util.glasgow_status(0)).toBe('secondary');
    expect(util.glasgow_status(1)).toBe('danger');
    expect(util.glasgow_status(12)).toBe('danger');
    expect(util.glasgow_status(13)).toBe('warning');
    expect(util.glasgow_status(14)).toBe('warning');
    expect(util.glasgow_status(15)).toBe('success');
    expect(util.glasgow_status(null)).toBe('secondary');
    expect(util.glasgow_status(-1)).toBe('secondary');
    expect(util.glasgow_status(12.5)).toBe('secondary');
    expect(util.glasgow_status(16)).toBe('secondary');
  });
});
