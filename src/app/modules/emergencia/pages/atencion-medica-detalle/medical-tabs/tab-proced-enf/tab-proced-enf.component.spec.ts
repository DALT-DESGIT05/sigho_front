import { ComponentFixture, TestBed } from '@angular/core/testing';
import { vi } from 'vitest';
import { UtilService } from '../../../../../../services/util.service';
import { TabProcedEnfComponent } from './tab-proced-enf.component';

describe('TabProcedEnfComponent', () => {
  let fixture: ComponentFixture<TabProcedEnfComponent>;
  let component: TabProcedEnfComponent;

  const mock_util_service = {
    mostrar_alerta: vi.fn(),
    mostrar_error: vi.fn(),
    confirmar_accion: vi.fn().mockResolvedValue(true),
    color_alerta: vi.fn(() => 'secondary'),
    situacion_examen_badge_class: vi.fn(() => 'secondary'),
  };

  beforeEach(async () => {
    vi.clearAllMocks();
    await TestBed.configureTestingModule({
      imports: [TabProcedEnfComponent],
      providers: [{ provide: UtilService, useValue: mock_util_service }],
    }).compileComponents();

    fixture = TestBed.createComponent(TabProcedEnfComponent);
    component = fixture.componentInstance;
    fixture.componentRef.setInput('detalle', {
      atencion_id: 101,
      fecha_hora_llamada_med: '2026-11-28 10:00:00',
    });
    fixture.detectChanges();
  });

  it('muestra las 2 cards y selecciona Indicaciones Med. por defecto', () => {
    expect(component.categorias_indicacion).toHaveLength(2);
    expect(component.sub_pestana_indicacion()).toBe('indicaciones_med');
  });

  it('renderiza solo un campo de descripción en Otras Indicaciones y valida requerido', async () => {
    component.seleccionar_categoria_indicacion('otras_indicaciones');
    fixture.detectChanges();

    const el = fixture.nativeElement as HTMLElement;
    expect(el.querySelectorAll('app-table')).toHaveLength(0);
    expect(el.querySelectorAll('app-text-area')).toHaveLength(1);

    await component.guardar_otra_indicacion();

    expect(component.mostrar_errores_otra()).toBe(true);
    expect(mock_util_service.confirmar_accion).not.toHaveBeenCalled();
  });

  it('solicita confirmación y guarda la descripción cuando es válida', async () => {
    component.seleccionar_categoria_indicacion('otras_indicaciones');
    component.actualizar_descripcion_otra('  Reposo absoluto en cama.  ');

    await component.guardar_otra_indicacion();

    expect(mock_util_service.confirmar_accion).toHaveBeenCalled();
    expect(component.otra_indicacion_model().descripcion).toBe('Reposo absoluto en cama.');
  });
});
