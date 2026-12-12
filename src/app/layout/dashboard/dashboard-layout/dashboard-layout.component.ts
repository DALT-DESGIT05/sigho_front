import { ImagenPipe } from '../../../pipes/imagen.pipe';
import { Component, DestroyRef, computed, inject, OnInit, viewChild } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import {
  RouterModule,
  RouterOutlet,
  ActivatedRoute,
  Router,
  NavigationEnd,
  IsActiveMatchOptions,
} from '@angular/router';
import { AuthService } from '../../../services/auth/auth.service';
import { LoginService } from '../../../services/auth/login.service';
import { UtilService } from '../../../services/util.service';
import { filter, map } from 'rxjs/operators';
import { CommonModule } from '@angular/common';
import { ImageLazyComponent } from '../../../components/image-lazy/image-lazy.component';
import { MenuService } from '../../../services/menu.service';
import { MenuItem } from '../../../interfaces/menu.interface';
import { Last_activity_component } from '../../../components/last-activity/last-activity.component';
import { ButtonComponent } from '../../../components/button/button.component';
import { ModalComponent } from '../../../components/modal/modal.component';
import { mergeLocalFeatureMenu, mergeLocalHospitalizacionMenu } from './local-feature-menu';
import { SidebarService } from '../../../services/sidebar.service';

@Component({
  selector: 'app-dashboard-layout',
  standalone: true,
  imports: [ImagenPipe, RouterOutlet, RouterModule, CommonModule, ImageLazyComponent, Last_activity_component, ButtonComponent, ModalComponent],
  templateUrl: './dashboard-layout.component.html',
  styleUrl: './dashboard-layout.component.scss',
  host: { '(window:resize)': 'onWindowResize()', '(document:click)': 'onDocumentClick($event)' },
})
export class DashboardLayoutComponent implements OnInit {
  private authService = inject(AuthService);
  private login_service = inject(LoginService);
  private route = inject(ActivatedRoute);
  private router = inject(Router);
  private menuService = inject(MenuService);
  private sidebarService = inject(SidebarService);
  private utilService = inject(UtilService);
  private readonly destroyRef = inject(DestroyRef);

  isSidebarOpen = false;
  isSidebarCollapsed = false;
  isHeaderScrolled = false;
  isProfileMenuOpen = false;
  openMenuGroups: Record<string, boolean> = {};

  pageTitle: string = '';
  breadcrumbs: any[] = [];

  public usuario = computed(() => this.authService.currentUser());
  public nombreUsuarioCompleto = computed(() => {
    const user = this.usuario();
    const apellidos = [user?.apellido_paterno, user?.apellido_materno]
      .filter((parte): parte is string => !!parte?.trim())
      .map((parte) => parte.trim().toUpperCase())
      .join(' ');
    const nombres = (user?.nombres || '')
      .trim()
      .toLowerCase()
      .replace(/\b\w/g, (letra) => letra.toUpperCase());

    if (apellidos && nombres) {
      return `${apellidos}, ${nombres}`;
    }

    return apellidos || nombres || 'Usuario';
  });
  public roles_usuario = computed(() => this.authService.get_roles());
  readonly profileModal = viewChild<ModalComponent>('profileModal');

  public ipress_nombre = computed(() => this.authService.b_ipress_sigla());
  public contrasena_cambiada = computed(() => this.authService.b_contrasena_cambiada());
  public es_ipress = computed(() => !!this.ipress_nombre());

  menuItems: MenuItem[] = [];
  isMenuLoading = true;
  activeMenuPath: MenuItem[] = [];

  ngOnInit() {
    this.updateHeaderScrollState();

    this.router.events
      .pipe(
        filter((event): event is NavigationEnd => event instanceof NavigationEnd),
        map(() => this.buildNavigationState()),
        takeUntilDestroyed(this.destroyRef)
      )
      .subscribe(({ title, breadcrumbs }) => {
       this.pageTitle = title;
       this.breadcrumbs = breadcrumbs;
        this.cargarMenu();
        this.syncActiveMenuGroup();
      });

    const initialNavigation = this.buildNavigationState();
    this.pageTitle = initialNavigation.title;
    this.breadcrumbs = initialNavigation.breadcrumbs;

    this.cargarMenu();


    if (this.contrasena_cambiada() === 1) {
      this.router.navigateByUrl('perfil/perfil-usuario');
    }

    this.syncActiveMenuGroup();
  }

  onPageScroll(event: Event): void {
    this.isHeaderScrolled = (event.target as HTMLElement).scrollTop > 8;
  }

  private updateHeaderScrollState(): void {
    this.isHeaderScrolled = false;
  }

  logout(): void {
    this.closeProfileMenu();
    this.login_service.logout().pipe(takeUntilDestroyed(this.destroyRef)).subscribe({
      next: () => {
        this.utilService.mostrar_alerta('Se cerró la sesión correctamente', 'success', 1500);
      },
      error: (error) => {
        this.utilService.mostrar_error(error?.data?.message || 'Error al cerrar sesión');
      }
    });
  }

  salir(): void {
    this.closeProfileModal();
    this.logout();
  }

  toggleProfileMenu(event: Event): void {
    event.stopPropagation();
    this.isProfileMenuOpen = !this.isProfileMenuOpen;
  }

  closeProfileMenu(): void {
    this.isProfileMenuOpen = false;
  }

  onDocumentClick(event: Event): void {
    const target = event.target;
    if (target instanceof Element && !target.closest('.u-pro')) {
      this.closeProfileMenu();
    }
  }

  openProfileModal(): void {
    this.closeProfileMenu();
    this.profileModal()?.open();
  }

  closeProfileModal(): void {
    this.profileModal()?.close();
  }

  get isSidebarVisible(): boolean {
    return window.matchMedia('(max-width: 991px)').matches
      ? this.isSidebarOpen
      : !this.isSidebarCollapsed;
  }

  toggleSidebar(): void {
    if (this.isMobileViewport()) {
      this.isSidebarOpen = !this.isSidebarOpen;
      return;
    }

    this.isSidebarCollapsed = !this.isSidebarCollapsed;
    this.sidebarService.setCollapsed(this.isSidebarCollapsed);
  }

  closeSidebarOnMobile(): void {
    if (this.isMobileViewport()) {
      this.isSidebarOpen = false;
    }
  }

  onWindowResize(): void {
    if (!this.isMobileViewport()) {
      this.isSidebarOpen = false;
    }
  }

  toggleMenuGroup(option: MenuItem, parent?: MenuItem): void {
    const groupKey = this.getMenuGroupKey(option);
    const isOpen = this.openMenuGroups[groupKey];

    if (!parent) {
      this.openMenuGroups = isOpen ? {} : { [groupKey]: true };
      return;
    }

    const parentKey = this.getMenuGroupKey(parent);
    this.openMenuGroups = isOpen
      ? { [parentKey]: true }
      : { [parentKey]: true, [groupKey]: true };
  }

  getMenuGroupKey(option: MenuItem): string {
    if (option.id_modulo) return `mod-${option.id_modulo}`;
    if (option.id_formulario) return `form-${option.id_formulario}`;
    return option.label;
  }

  trackMenuOption(index: number, option: MenuItem): string {
    return option.id_modulo || option.label || String(index);
  }

  trackMenuChild(index: number, child: MenuItem): string {
    return child.id_formulario || child.label || String(index);
  }

  isMenuGroupOpen(option: MenuItem): boolean {
    return !!this.openMenuGroups[this.getMenuGroupKey(option)];
  }

  isActiveMenuGroup(option: MenuItem): boolean {
    return option.children?.some((child) => this.isActiveMenuItem(child)) || false;
  }

  isActiveMenuOption(option: MenuItem): boolean {
    return this.isActiveMenuItem(option);
  }

  getMenuLink(option: MenuItem): string {
    return option.link || '/';
  }

  get pageMenuTitle(): string {
    return this.activeMenuPath.length ? this.activeMenuPath
      .map((item) => item.label)
      .filter(Boolean)
      .join(' / ') : this.pageTitle;
  }

  get pageMenuIcon(): string {
    return this.activeMenuPath[0]?.icon || 'fa fa-circle-info';
  }

  private syncActiveMenuGroup(): void {
    const activePath = this.findActiveMenuPath(this.menuItems);
    this.activeMenuPath = activePath;
    if (activePath.length) {
      this.pageTitle = activePath[activePath.length - 1].label;
      this.breadcrumbs = activePath.map((item) => ({
        label: item.label,
        url: item.link?.trim() || undefined
      }));
    }
    this.openMenuGroups = activePath
      .filter((item) => item.children?.length)
      .reduce<Record<string, boolean>>((groups, item) => ({ ...groups, [this.getMenuGroupKey(item)]: true }), {});
  }

  private buildNavigationState(): { title: string; breadcrumbs: Array<{ label: string; url?: string }> } {
    let current: ActivatedRoute | null = this.route;
    let title = '';
    let breadcrumbs: Array<{ label: string; url?: string }> = [];

    while (current) {
      const data = current.snapshot.data;
      if (data['title']) title = data['title'];
      if (Array.isArray(data['breadcrumbs']) && data['breadcrumbs'].length) {
        breadcrumbs = data['breadcrumbs'];
      }
      current = current.firstChild;
    }

    return { title, breadcrumbs };
  }


  cargarMenu(): void {
    this.isMenuLoading = true;

    this.menuService.loadMenu().pipe(takeUntilDestroyed(this.destroyRef)).subscribe({
      next: (menu) => {

         this.menuItems = this.sanitizarEnlacesMenu(this.menuPorRuta(menu));
        this.isMenuLoading = false;
        this.syncActiveMenuGroup();
      },
      error: (error) => {
        this.menuItems = [];
        this.isMenuLoading = false;
      }
    });
  }

  private menuPorRuta(menu: MenuItem[]): MenuItem[] {
    const url = this.router.url.split('?')[0];

    if (url === '/' || url.startsWith('/dashboard/salud')) {
      return [];
    }

    if (url.startsWith('/emergencia/hospitalizacion')) {
      return mergeLocalHospitalizacionMenu(menu);
    }

    if (url.startsWith('/emergencia')) {
      return mergeLocalFeatureMenu(menu);
    }

    return menu;
  }





  private sanitizarEnlacesMenu(items: MenuItem[]): MenuItem[] {
    if (!items) return [];

    const labelMap: Record<string, string> = {
      'dashboard de emergencia': 'Dashboard',
      'tablero de pacientes': 'Pacientes',
      'recepción y admisión': 'Admisión',
      'recepcion y admision': 'Admisión',
      'triaje y clasificación': 'Triaje',
      'triaje y clasificacion': 'Triaje',
      'atención tópico medico': 'Tópico Médico',
      'atencion topico medico': 'Tópico Médico',
      'atención tópico médico': 'Tópico Médico',
      'atencion topico médico': 'Tópico Médico',
      'atención médica': 'Tópico Médico',
      'atencion medica': 'Tópico Médico',
      'atención tópico de enfermería': 'Enfermería',
      'atencion topico de enfermeria': 'Enfermería',
      'sala de observación': 'Observación',
      'sala de observacion': 'Observación',
      'gestión y reportes': 'Reportes',
      'gestion y reportes': 'Reportes',
    };

    const simplify = (text: string | undefined): string => {
      if (!text) return '';
      const normalized = text.trim().toLowerCase();
      if (labelMap[normalized]) return labelMap[normalized];
      return text.replace(/telemedicina/gi, 'Teleconsulta');
    };

    return items.map(item => ({
      ...item,
      label: simplify(item.label),
      link: item.link ? item.link.trim() : item.link,
      children: item.children ? this.sanitizarEnlacesMenu(item.children) : item.children
    }));
  }

  isActiveLink(link: string): boolean {
    const matchOptions: IsActiveMatchOptions = {
      paths: 'exact',
      queryParams: 'ignored',
      matrixParams: 'ignored',
      fragment: 'ignored'
    };
    return this.router.isActive(link === '' ? '/' : link, matchOptions);
  }

  private isActiveMenuItem(item: MenuItem): boolean {
    if (item.link && this.isActiveLink(item.link)) {
      return true;
    }

    return item.children?.some((child) => this.isActiveMenuItem(child)) || false;
  }

  private isMobileViewport(): boolean {
    return window.matchMedia('(max-width: 991px)').matches;
  }

  private findActiveMenuPath(items: MenuItem[], parents: MenuItem[] = []): MenuItem[] {
    for (const item of items) {
      const currentPath = [...parents, item];

      if (item.link && this.isActiveLink(item.link)) {
        return currentPath;
      }

      if (item.children?.length) {
        const childPath = this.findActiveMenuPath(item.children, currentPath);
        if (childPath.length) {
          return childPath;
        }
      }
    }

    return [];
  }
}
