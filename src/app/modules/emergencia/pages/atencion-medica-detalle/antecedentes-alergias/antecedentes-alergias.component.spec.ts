import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { environment } from '../../../../../../environments/environments';
import { AlertDialogComponent } from '../../../../../components/alert-dialog/alert-dialog.component';
import { AlergiaContexto } from '../../../../../interfaces/emergencia/alergia.interface';
import { UtilService } from '../../../../../services/util.service';
import { AntecedentesAlergiasComponent } from './antecedentes-alergias.component';

describe('AntecedentesAlergiasComponent', () => {
  let fixture: ComponentFixture<AntecedentesAlergiasComponent>;
  let component: AntecedentesAlergiasComponent;
  let httpTesting: HttpTestingController;
  let dialogOpenSpy: ReturnType<typeof vi.spyOn>;
  let utilServiceMock: {
    confirmar_accion: ReturnType<typeof vi.fn>;
    confirmar_eliminacion: ReturnType<typeof vi.fn>;
    mostrar_alerta: ReturnType<typeof vi.fn>;
    mostrar_error: ReturnType<typeof vi.fn>;
  };

  const contextoInicial: AlergiaContexto = {
    alergias: [
      {
        alergia_id: 1,
        sustancia_id: 10,
        sustancia_codigo: 'PEN',
        sustancia_nombre: 'PENICILINA',
        tipo_id: 1,
        tipo_codigo: 'MED',
        tipo_nombre: 'MEDICAMENTO',
        gravedad_id: 43,
        gravedad_codigo: 'G',
        gravedad_nombre: 'Grave',
        via_administracion_id: null,
        via_administracion_codigo: null,
        via_administracion_nombre: null,
        reaccion: 'Urticaria',
        edad_reaccion: 12,
        fecha_ultima_reaccion: '2025-05-10',
        descripcion_adicional: 'Requirió atención',
        fecha_registro: '2026-11-28 10:00:00',
      },
    ],
    tipos: [{ tipo_id: 1, codigo: 'MED', nombre: 'MEDICAMENTO', descripcion: null }],
    sustancias: [
      { sustancia_id: 10, tipo_id: 1, codigo: 'PEN', nombre: 'PENICILINA', descripcion: null },
      { sustancia_id: 11, tipo_id: 1, codigo: 'IBU', nombre: 'IBUPROFENO', descripcion: null },
    ],
    gravedades: [
      { gravedad_id: 43, codigo: 'G', nombre: 'Grave' },
      { gravedad_id: 44, codigo: 'L', nombre: 'Leve' },
    ],
    vias: [],
  };

  beforeEach(async () => {
    dialogOpenSpy = vi.spyOn(AlertDialogComponent.prototype, 'open').mockResolvedValue(true);
    utilServiceMock = {
      confirmar_accion: vi.fn().mockResolvedValue(true),
      confirmar_eliminacion: vi.fn().mockResolvedValue(true),
      mostrar_alerta: vi.fn(),
      mostrar_error: vi.fn(),
    };

    await TestBed.configureTestingModule({
      imports: [AntecedentesAlergiasComponent],
      providers: [
        provideHttpClient(),
        provideHttpClientTesting(),
        { provide: UtilService, useValue: utilServiceMock },
      ],
    }).compileComponents();

    fixture = TestBed.createComponent(AntecedentesAlergiasComponent);
    component = fixture.componentInstance;
    fixture.componentRef.setInput('atencionId', 10);
    fixture.componentRef.setInput('habilitado', true);
    httpTesting = TestBed.inject(HttpTestingController);
    fixture.detectChanges();

    const req = httpTesting.expectOne(
      (request) =>
        request.method === 'GET' &&
        request.url === `${environment.baseUrl}v1/emergencia/alergia/index` &&
        request.params.get('atencion_id') === '10',
    );
    req.flush({ data: contextoInicial });
    fixture.detectChanges();
  });

  afterEach(() => {
    httpTesting.verify();
    vi.restoreAllMocks();
  });

  it('uses standard shared form controls without app-input-group and filters registered substances', () => {
    const element = fixture.nativeElement as HTMLElement;

    expect(element.querySelector('app-input-group')).toBeNull();
    expect(element.querySelectorAll('app-auto-complete')).toHaveLength(3);
    expect(element.querySelectorAll('app-select')).toHaveLength(1);
    expect(element.querySelectorAll('app-input-text')).toHaveLength(2);
    expect(element.querySelectorAll('app-input-date')).toHaveLength(1);
    expect(element.querySelectorAll('app-text-area')).toHaveLength(1);
    expect(element.querySelector('app-table')).toBeTruthy();

    component.actualizarSeleccion('tipo_id', 1);
    expect(component.sustanciasFiltradas().map((s) => s.sustancia_id)).toEqual([11]);
  });

  it('validates required fields, age range (0..150), and future dates via Signal Forms', async () => {
    await component.guardar();

    expect(component.error_campo('tipo_id')).toBe('Seleccione un tipo de alérgeno.');
    expect(component.error_campo('sustancia_id')).toBe('Seleccione una sustancia.');
    expect(component.error_campo('gravedad_id')).toBe('Seleccione la gravedad.');
    expect(component.error_campo('reaccion')).toBe('Ingrese la reacción producida.');
    expect(dialogOpenSpy).not.toHaveBeenCalled();

    component.actualizarTexto('edad_reaccion', '200');
    component.actualizarTexto('fecha_ultima_reaccion', '2999-01-01');
    expect(component.error_campo('edad_reaccion')).toContain('0 y 150');
    expect(component.error_campo('fecha_ultima_reaccion')).toContain('mayor a hoy');
  });

  it('registers a new allergy after confirmation and resets the form', async () => {
    component.actualizarSeleccion('tipo_id', 1);
    component.actualizarSeleccion('sustancia_id', 11);
    component.actualizarSeleccion('gravedad_id', 44);
    component.actualizarTexto('reaccion', 'Rash cutáneo');
    component.actualizarTexto('edad_reaccion', '28');
    component.actualizarTexto('descripcion_adicional', 'Sin hospitalización');

    const promesa = component.guardar();
    await new Promise((resolve) => setTimeout(resolve));

    const postReq = httpTesting.expectOne(
      (request) =>
        request.method === 'POST' &&
        request.url === `${environment.baseUrl}v1/emergencia/alergia/store`,
    );
    expect(postReq.request.body).toEqual({
      atencion_id: 10,
      sustancia_id: 11,
      gravedad_id: 44,
      via_administracion_id: null,
      reaccion: 'Rash cutáneo',
      edad_reaccion: 28,
      fecha_ultima_reaccion: null,
      descripcion_adicional: 'Sin hospitalización',
    });

    postReq.flush({ data: contextoInicial, message: 'Alergia registrada.' });
    await promesa;

    expect(dialogOpenSpy).toHaveBeenCalledTimes(1);
    expect(utilServiceMock.mostrar_alerta).toHaveBeenCalledWith('Alergia registrada.', 'success');
    expect(component.alergia_model().reaccion).toBe('');
  });

  it('edits and deletes an allergy while clearing edit state if deleted', async () => {
    component.editar(contextoInicial.alergias[0]);
    expect(component.alergia_editando()).toBe(1);
    expect(component.alergia_model().sustancia_id).toBe(10);

    const promesaDelete = component.eliminar(contextoInicial.alergias[0]);
    await new Promise((resolve) => setTimeout(resolve));

    const deleteReq = httpTesting.expectOne(
      (request) =>
        request.method === 'DELETE' &&
        request.url === `${environment.baseUrl}v1/emergencia/alergia/destroy`,
    );
    expect(deleteReq.request.body).toEqual({ atencion_id: 10, alergia_id: 1 });
    deleteReq.flush({
      data: { ...contextoInicial, alergias: [] },
      message: 'Alergia eliminada.',
    });
    await promesaDelete;

    expect(component.alergia_editando()).toBeNull();
    expect(component.alergias()).toHaveLength(0);
  });
});
