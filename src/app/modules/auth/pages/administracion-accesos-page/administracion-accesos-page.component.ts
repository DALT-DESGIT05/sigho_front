import { ChangeDetectionStrategy, Component, signal } from '@angular/core';
import { GestionUsuariosComponent } from '../../components/administracion-accesos-page/gestion-usuarios/gestion-usuarios.component';
import { GestionRolesComponent } from '../../components/administracion-accesos-page/gestion-roles/gestion-roles.component';
import { GestionPermisosComponent } from '../../components/administracion-accesos-page/gestion-permisos/gestion-permisos.component';
import { GestionContrasenasComponent } from '../../components/administracion-accesos-page/gestion-contrasenas/gestion-contrasenas.component';
import { GestionVistasMenusComponent } from '../../components/administracion-accesos-page/gestion-vistas-menus/gestion-vistas-menus.component';
import { GestionOperacionesComponent } from '../../components/administracion-accesos-page/gestion-operaciones/gestion-operaciones.component';
import { GestionAuditoriaComponent } from '../../components/administracion-accesos-page/gestion-auditoria/gestion-auditoria.component';
import { AsignacionMedicosComponent } from '../../components/administracion-accesos-page/asignacion-medicos/asignacion-medicos.component';
import { AsignacionEnfermeriaComponent } from '../../components/administracion-accesos-page/asignacion-enfermeria/asignacion-enfermeria.component';
import { CardGeneralComponent } from '../../../../components/card-general/card-general.component';
import { CardComponent } from '../../../../components/card/card.component';
import { ButtonComponent } from '../../../../components/button/button.component';
import { FieldsetComponent } from '../../../../components/fieldset/fieldset.component';

@Component({
  selector: 'app-administracion-accesos-page',
  standalone: true,
  imports:[
            CardGeneralComponent,
            CardComponent,
            ButtonComponent,
            FieldsetComponent,
            GestionUsuariosComponent,
            GestionRolesComponent,
            GestionPermisosComponent,
            GestionContrasenasComponent,
            AsignacionMedicosComponent,
            AsignacionEnfermeriaComponent,
            GestionVistasMenusComponent,
            GestionOperacionesComponent,
            GestionAuditoriaComponent
          ],
  templateUrl: './administracion-accesos-page.component.html',
  styleUrl: './administracion-accesos-page.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush
})
export class AdministracionAccesosPageComponent {

  readonly opcionSeleccionada = signal('usuarios');
  readonly menuContraido = signal(false);
  readonly categoriasExpandidas = signal<string[]>(['seguridad','asistencial','configuracion','seguimiento' ]);

  readonly categorias = [
    {
      codigo: 'seguridad',
      titulo: 'Seguridad y accesos',
      opciones: [
        {
          codigo: 'usuarios',
          titulo: 'Usuarios',
          descripcion: 'Administrar cuentas',
          imagen: 'usuarios'
        },
        {
          codigo: 'roles',
          titulo: 'Roles',
          descripcion: 'Perfiles de acceso',
          imagen: 'roles'
        },
        {
          codigo: 'permisos',
          titulo: 'Permisos',
          descripcion: 'Privilegios del sistema',
          imagen: 'permisos'
        },
        {
          codigo: 'contrasenas',
          titulo: 'Contraseñas',
          descripcion: 'Recuperar accesos',
          imagen: 'contrasena'
        }
      ]
    },

    {
      codigo: 'configuracion',
      titulo: 'Configuración del sistema',
      opciones: [
        {
          codigo: 'vistas-menus',
          titulo: 'Vistas y menús',
          descripcion: 'Configurar navegación',
          imagen: 'vistas_menus'
        },
        {
          codigo: 'operaciones',
          titulo: 'Operaciones',
          descripcion: 'Catálogo de acciones',
          imagen: 'operaciones'
        }
      ]
    },
    {
      codigo: 'seguimiento',
      titulo: 'Control y seguimiento',
      opciones: [
        {
          codigo: 'auditoria',
          titulo: 'Auditoría',
          descripcion: 'Historial de cambios',
          imagen: 'auditoria'
        }
      ]
    },

     {
      codigo: 'asistencial',
      titulo: 'Asignaciones asistenciales',
      opciones: [
        {
          codigo: 'asignacion-medicos',
          titulo: 'Asignación de médicos',
          descripcion: 'Especialidades asistenciales',
          imagen: 'asignacion_medicos'
        },
        {
          codigo: 'asignacion-enfermeria',
          titulo: 'Asignación de enfermería',
          descripcion: 'Especialidades de trabajo',
          imagen: 'asignacion_enfermeria'
        }
      ]
    },
  ] as const;

  seleccionarOpcion(codigo: string): void {
    this.opcionSeleccionada.set(codigo);
  }

  alternarMenu(): void {
    this.menuContraido.update(valor => !valor);
  }

  alternarCategoria(codigo: string): void {
    this.categoriasExpandidas.update(categorias =>
      categorias.includes(codigo)
        ? categorias.filter(item => item !== codigo)
        : [...categorias, codigo]
    );
  }
}
