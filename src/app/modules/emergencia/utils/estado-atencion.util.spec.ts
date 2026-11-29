import { describe, expect, it } from 'vitest';
import { resolver_badge_estado_atencion } from './estado-atencion.util';

describe('resolver_badge_estado_atencion', () => {
  it.each([
    ['SIAT_01', 'Pendiente de atención', 'amber'],
    ['SIAT_02', 'Llamado a atención', 'primary'],
    ['SIAT_03', 'En atención', 'success'],
    ['SIAT_04', 'En reevaluación', 'orange'],
    ['SIAT_05', 'En espera de resultados', 'purple'],
    ['SIAT_06', 'Derivado', 'info'],
    ['SIAT_07', 'Alta médica', 'success-dark'],
    ['SIAT_08', 'Retiro voluntario', 'secondary'],
    ['SIAT_09', 'Fallecido', 'danger-dark'],
    ['SIAT_10', 'Anulado', 'secondary'],
    ['PTRI', 'Por triar', 'secondary'],
    ['TRI', 'Triado', 'success'],
    ['ETRI', 'En triaje', 'warning'],
    ['REEV', 'Reevaluación', 'danger'],
  ])('maps %s to badge class %s', (codigo, nombre, clase_esperada) => {
    const resultado = resolver_badge_estado_atencion(codigo, nombre);

    expect(resultado.texto).toBe(nombre);
    expect(resultado.clases).toBe(clase_esperada);
    expect(resultado.title.length).toBeGreaterThan(0);
  });

  it('normalizes lowercase and whitespace in state codes and falls back safely for unknown codes', () => {
    expect(resolver_badge_estado_atencion(' siat_04 ', null)).toEqual({
      texto: 'En reevaluación',
      clases: 'orange',
      title: 'Paciente requiere una nueva evaluación médica.',
    });

    expect(resolver_badge_estado_atencion('DESCONOCIDO', 'Estado futuro')).toEqual({
      texto: 'Estado futuro',
      clases: 'secondary',
      title: '',
    });
  });

  it('uses fallback context when codigo is absent', () => {
    expect(
      resolver_badge_estado_atencion(null, null, {
        fecha_hora_llamada_med: '2026-11-28 10:00:00',
      }),
    ).toMatchObject({
      texto: 'En atención',
      clases: 'success',
    });

    expect(
      resolver_badge_estado_atencion('PRE', 'Preregistrada', {
        estado_seguimiento: 'TRIADO',
      }),
    ).toMatchObject({
      texto: 'Preregistrada',
      clases: 'success',
    });
  });
});
