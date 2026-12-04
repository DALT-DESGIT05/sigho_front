import {ChangeDetectionStrategy,Component, signal} from '@angular/core';
import { GestionUsuariosComponent } from '../../components/administracion-accesos-page/gestion-usuarios/gestion-usuarios.component';
import { GestionRolesComponent } from '../../components/administracion-accesos-page/gestion-roles/gestion-roles.component';
import { GestionPermisosComponent } from '../../components/administracion-accesos-page/gestion-permisos/gestion-permisos.component';
import { GestionContrasenasComponent } from '../../components/administracion-accesos-page/gestion-contrasenas/gestion-contrasenas.component';
import { CardGeneralComponent } from '../../../../components/card-general/card-general.component';
import { CardComponent } from '../../../../components/card/card.component';

@Component({
  selector: 'app-administracion-accesos-page',
  standalone: true,
  imports:[
            CardGeneralComponent,
            CardComponent,
            GestionUsuariosComponent,
            GestionRolesComponent,
            GestionPermisosComponent,
            GestionContrasenasComponent
          ],
  templateUrl: './administracion-accesos-page.component.html',
  styleUrl: './administracion-accesos-page.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush
})
export class AdministracionAccesosPageComponent {

  readonly opcionSeleccionada = signal('usuarios');

  readonly opciones = [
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
  ] as const;

  seleccionarOpcion(codigo: string): void {
    this.opcionSeleccionada.set(codigo);
  }
}
