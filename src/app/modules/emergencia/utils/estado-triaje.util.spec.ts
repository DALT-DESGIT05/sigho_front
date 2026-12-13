import { describe, expect, it } from 'vitest';
import { badge_estado_triaje } from './estado-triaje.util';

describe('badge_estado_triaje', () => {
  it.each([
    ['PTRI', 'warning'],
    ['ETRI', 'primary'],
    ['TRI', 'success'],
    ['REEV', 'danger'],
    ['ANU', 'secondary'],
  ])('maps %s to the expected alert color', (codigo, clase_esperada) => {
    const resultado = badge_estado_triaje(codigo);

    expect(resultado.clases).toBe(`status-badge status-badge--${clase_esperada}`);
    expect(resultado.title).toBeTruthy();
  });

  it('normalizes the state code and falls back to Por triar', () => {
    expect(badge_estado_triaje(' ptri ', null)).toMatchObject({
      texto: 'Por triar',
      clases: 'status-badge status-badge--warning',
    });
  });
});
