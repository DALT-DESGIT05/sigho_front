import { ComponentFixture, TestBed } from '@angular/core/testing';
import { BsModalService } from 'ngx-bootstrap/modal';
import { vi } from 'vitest';
import { UtilService } from '../../../../../../services/util.service';
import { TabProcedimientosComponent } from './tab-procedimientos.component';

describe('TabProcedimientosComponent', () => {
  let fixture: ComponentFixture<TabProcedimientosComponent>;
  let component: TabProcedimientosComponent;

  const mock_util_service = {
    mostrar_alerta: vi.fn(),
    mostrar_error: vi.fn(),
    confirmar_accion: vi.fn().mockResolvedValue(true),
    situacion_examen_badge_class: vi.fn(() => 'secondary'),
  };

  beforeEach(async () => {
    vi.clearAllMocks();
    await TestBed.configureTestingModule({
      imports: [TabProcedimientosComponent],
      providers: [
        { provide: BsModalService, useValue: { show: vi.fn(() => ({ hide: vi.fn() })) } },
        { provide: UtilService, useValue: mock_util_service },
      ],
    }).compileComponents();

    fixture = TestBed.createComponent(TabProcedimientosComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('inicia con formulario inválido cuando falta el procedimiento', () => {
    expect(component.procedimiento_form().invalid()).toBe(true);
  });

  it('no guarda cuando el formulario es inválido y activa mostrar_errores', async () => {
    await component.guardar_procedimiento();

    expect(component.mostrar_errores()).toBe(true);
    expect(component.procedimientos()).toHaveLength(0);
  });

  it('solicita confirmación y agrega un procedimiento cuando es válido', async () => {
    component.actualizar_select('id_rest_serv_espec', 1);
    component.actualizar_cantidad(2);
    component.actualizar_texto('des_indicaciones', 'Limpieza con suero fisiológico.');

    await component.guardar_procedimiento();

    expect(mock_util_service.confirmar_accion).toHaveBeenCalled();
    expect(component.procedimientos()).toHaveLength(1);
    expect(component.procedimientos()[0]).toMatchObject({
      id_rest_serv_espec: 1,
      cantidad: 2,
      estado_nombre: 'REGISTRADO',
    });
  });
});
