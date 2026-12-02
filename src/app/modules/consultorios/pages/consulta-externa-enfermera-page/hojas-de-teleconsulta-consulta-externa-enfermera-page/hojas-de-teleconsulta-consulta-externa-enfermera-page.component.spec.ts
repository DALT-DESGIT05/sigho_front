import { ComponentFixture, TestBed } from '@angular/core/testing';
import { HojasDeTeleconsultaConsultaExternaEnfermeraPageComponent } from './hojas-de-teleconsulta-consulta-externa-enfermera-page.component';

describe('HojasDeTeleconsultaConsultaExternaEnfermeraPageComponent', () => {
  let component: HojasDeTeleconsultaConsultaExternaEnfermeraPageComponent;
  let fixture: ComponentFixture<HojasDeTeleconsultaConsultaExternaEnfermeraPageComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [HojasDeTeleconsultaConsultaExternaEnfermeraPageComponent],
    }).compileComponents();

    fixture = TestBed.createComponent(HojasDeTeleconsultaConsultaExternaEnfermeraPageComponent);
    component = fixture.componentInstance;
    await fixture.whenStable();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
