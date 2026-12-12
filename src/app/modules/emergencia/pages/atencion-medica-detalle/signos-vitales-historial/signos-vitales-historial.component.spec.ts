import { ApplicationRef } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { of } from 'rxjs';
import { provideEchartsCore } from 'ngx-echarts';
import * as echarts from 'echarts';
import { CatalogoEmergenciaService } from '../../../../../services/emergencia/catalogo-emergencia.service';
import { ControlVitalHistorial } from '../../../../../interfaces/emergencia/signos-vitales.interface';
import { SignosVitalesHistorialComponent } from './signos-vitales-historial.component';

class ResizeObserverMock {
  observe(): void {}
  unobserve(): void {}
  disconnect(): void {}
}
(window as unknown as { ResizeObserver: unknown }).ResizeObserver = ResizeObserverMock;

describe('SignosVitalesHistorialComponent', () => {
  let fixture: ComponentFixture<SignosVitalesHistorialComponent>;
  let component: SignosVitalesHistorialComponent;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [SignosVitalesHistorialComponent],
      providers: [
        provideEchartsCore({ echarts }),
        {
          provide: CatalogoEmergenciaService,
          useValue: {
            obtenerSignosVitales: () => of({ data: { parametros: [] } }),
          },
        },
      ],
    }).compileComponents();

    fixture = TestBed.createComponent(SignosVitalesHistorialComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('uses the same BMI classification presentation as triage', () => {
    component.peso = '90';
    component.talla = '165';

    expect(component.imc()).toBe('33.06');
    expect(component.imcDescripcion()).toBe('Obesidad grado I');
    expect(component.imcStatus()).toBe('danger');
  });

  it('opens the larger chart modal when clicking the vital signs chart', () => {
    expect(component.modalGraficoVisible()).toBe(false);
    const chartCard = fixture.nativeElement.querySelector('.vitales-grafico-card') as HTMLElement;
    chartCard.click();
    fixture.detectChanges();

    expect(component.modalGraficoVisible()).toBe(true);
  });

  it('keeps an EVA-only control from replacing the latest visible vital signs', () => {
    const control_eva: ControlVitalHistorial = {
      id_control_vital: 2,
      id_eva_medica: 8,
      fecha_hora: '2026-12-11 09:30:00',
      observaciones: null,
      origen_codigo: 'EME',
      origen_nombre: 'Atención médica',
      detalles: [{
        control_vital_detalle_id: 2,
        parametro_codigo: 'EVA',
        componente_codigo: null,
        valor: 5,
        alerta_id: null,
        alerta_codigo: null,
        alerta_color: null,
        alerta_genera: null,
      }],
    };
    const control_clinico: ControlVitalHistorial = {
      id_control_vital: 1,
      id_eva_medica: null,
      fecha_hora: '2026-12-11 09:29:00',
      observaciones: null,
      origen_codigo: 'EME',
      origen_nombre: 'Atención médica',
      detalles: [{
        control_vital_detalle_id: 1,
        parametro_codigo: 'FC',
        componente_codigo: null,
        valor: 70,
        alerta_id: null,
        alerta_codigo: null,
        alerta_color: null,
        alerta_genera: null,
      }],
    };

    fixture.componentRef.setInput('mostrarGrafico', false);
    fixture.componentRef.setInput('historial', [control_eva, control_clinico]);
    fixture.detectChanges();

    expect(component.registroActivo()?.id_control_vital).toBe(1);
    expect(component.historial_grafico_ascendente().map((control) => control.id_control_vital)).toEqual([1]);
    expect(component.historialAscendente().map((control) => control.id_control_vital)).toEqual([1, 2]);
  });
});
