import { MenuItem } from '../../../interfaces/menu.interface';

const LOCAL_FEATURE_MENU: MenuItem[] = [
  {
    id_modulo: 'local-dashboard',
    label: 'Dashboard',
    icon: 'fa-solid fa-gauge',
    children: [
      {
        id_formulario: 'local-dashboard-inicio',
        label: 'Inicio',
        link: '/emergencia',
        icon: 'fa-solid fa-chart-pie',
      },
    ],
  },
  {
    id_modulo: 'local-pacientes',
    label: 'Pacientes',
    icon: 'fa-solid fa-users',
    children: [
      {
        id_formulario: 'local-pacientes-tablero',
        label: 'Panel de Pacientes',
        link: '/emergencia/atencion-medica',
        icon: 'fa-solid fa-hospital-user',
      },
    ],
  },
  {
    id_modulo: 'local-admision',
    label: 'Admisión',
    icon: 'fa-solid fa-clipboard-list',
    children: [
      {
        id_formulario: 'local-admision-nueva',
        label: 'Registro Admisión',
        link: '/emergencia/admision',
        icon: 'fa-solid fa-file-circle-plus',
      },
      {
        id_formulario: 'local-admision-listado',
        label: 'Listado de admisiones',
        icon: 'fa-solid fa-list',
      },
    ],
  },
  {
    id_modulo: 'local-triaje',
    label: 'Triaje',
    icon: 'fa-solid fa-heart-pulse',
    children: [
      {
        id_formulario: 'local-pacientes-triaje',
        label: 'Panel de Pacientes',
        link: '/emergencia/pacientes-triaje',
        icon: 'fa-solid fa-list-check',
      },
    ],
  },
  {
    id_modulo: 'local-topico-medico',
    label: 'Tópico Médico',
    icon: 'fa-solid fa-user-doctor',
    children: [
      {
        id_formulario: 'local-atencion-medica-listado',
        label: 'Panel Pacientes',
        link: '/emergencia/atencion-medica',
        icon: 'fa-solid fa-stethoscope',
      },
    ],
  },
  {
    id_modulo: 'local-enfermeria',
    label: 'Enfermería',
    icon: 'fa-solid fa-user-nurse',
    children: [
      {
        id_formulario: 'local-enfermeria-topico',
        label: 'Panel Pacientes',
        icon: 'fa-solid fa-syringe',
      },
    ],
  },
  {
    id_modulo: 'local-observacion',
    label: 'Observación',
    icon: 'fa-solid fa-bed',
    children: [
      {
        id_formulario: 'local-observacion-sala',
        label: 'Sala de observación',
        icon: 'fa-solid fa-hospital',
      },
    ],
  },
  {
    id_modulo: 'local-reportes',
    label: 'Reportes',
    icon: 'fa-solid fa-chart-column',
    children: [
      {
        id_formulario: 'local-reportes-gestion',
        label: 'Gestión y reportes',
        icon: 'fa-solid fa-file-lines',
      },
    ],
  },
  {
    id_modulo: 'local-rol-guardias',
    label: 'Rol de guardias',
    icon: 'fa-solid fa-calendar-days',
    children: [
      {
        id_formulario: 'local-rol-guardias-matriz',
        label: 'Programación de guardias',
        link: '/emergencia/rol-guardias',
        icon: 'fa-solid fa-calendar-check',
      },
    ],
  },
];

export function mergeLocalFeatureMenu(remoteMenu: MenuItem[]): MenuItem[] {
  const menu = remoteMenu.map(cloneMenuItem);
  const registeredRemoteLinks = new Set(menu.flatMap(collectLinks));

  for (const localModule of LOCAL_FEATURE_MENU) {
    const missingChildren = (localModule.children ?? []).filter((item) => {
      if (item.children?.length) {
        return !collectLinks(item).some((link) => registeredRemoteLinks.has(link));
      }

      const link = normalizeLink(item.link);
      return !link || !registeredRemoteLinks.has(link);
    });

    if (!missingChildren.length) continue;

    const existingModule = menu.find(
      (item) => normalizeLabel(item.label) === normalizeLabel(localModule.label),
    );

    if (existingModule) {
      existingModule.children = [...(existingModule.children ?? []), ...missingChildren.map(cloneMenuItem)];
    } else {
      menu.push({ ...cloneMenuItem(localModule), children: missingChildren.map(cloneMenuItem) });
    }
  }

  return menu;
}

function cloneMenuItem(item: MenuItem): MenuItem {
  return {
    ...item,
    children: item.children?.map(cloneMenuItem),
  };
}

function collectLinks(item: MenuItem): string[] {
  const links = item.children?.flatMap(collectLinks) ?? [];
  const link = normalizeLink(item.link);

  return link ? [link, ...links] : links;
}

function normalizeLabel(label: string): string {
  return label.trim().toLocaleLowerCase();
}

function normalizeLink(link: string | undefined): string {
  return link?.trim().replace(/\/+$/, '') ?? '';
}
