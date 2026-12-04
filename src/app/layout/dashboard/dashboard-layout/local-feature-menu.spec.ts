import { mergeLocalFeatureMenu } from './local-feature-menu';

describe('mergeLocalFeatureMenu', () => {
  it('adds the temporary Emergency menus when the remote menu is empty', () => {
    const menu = mergeLocalFeatureMenu([]);

    expect(menu.map((item) => item.label)).toEqual([
      'Dashboard',
      'Pacientes',
      'Admisión',
      'Triaje',
      'Tópico Médico',
      'Enfermería',
      'Observación',
      'Reportes',
      'Rol de guardias',
    ]);
    const admision = menu.find((item) => item.label === 'Admisión');
    expect(admision?.children?.map((child) => child.label)).toEqual([
      'Registro Admisión',
      'Listado de admisiones',
    ]);
    expect(menu.find((item) => item.label === 'Dashboard')?.children?.[0].link).toBe('/emergencia');
    expect(menu.find((item) => item.label === 'Pacientes')?.children?.[0].link).toBe('/emergencia/atencion-medica');
    expect(menu.find((item) => item.label === 'Triaje')?.children?.[0].link).toBe('/emergencia/pacientes-triaje');
    expect(menu.find((item) => item.label === 'Tópico Médico')?.children?.[0].link).toBe('/emergencia/atencion-medica');
    expect(menu.find((item) => item.label === 'Rol de guardias')?.children?.[0].link).toBe('/emergencia/rol-guardias');
  });

  it('does not duplicate routes already supplied by the remote menu', () => {
    const menu = mergeLocalFeatureMenu([
      {
        id_modulo: '4',
        label: 'EMERGENCIA',
        icon: 'fa fa-ambulance',
        children: [
          {
            id_formulario: '10',
            label: 'Admisión existente',
            link: '/emergencia/admision',
            icon: 'fa fa-file',
          },
        ],
      },
    ]);

    expect(menu.filter((item) => item.label.toLowerCase() === 'emergencia')).toHaveLength(1);
    expect(menu.find((item) => item.label === 'EMERGENCIA')?.children?.map((item) => item.link)).toEqual([
      '/emergencia/admision',
    ]);
  });
});
