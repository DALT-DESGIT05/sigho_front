import { ComponentFixture, TestBed } from '@angular/core/testing';
import { HojaHisConsultaExternaEnfermeraPageComponent } from './hoja-his-consulta-externa-enfermera-page.component';

describe('HojaHisConsultaExternaEnfermeraPageComponent', () => {
  let component: HojaHisConsultaExternaEnfermeraPageComponent;
  let fixture: ComponentFixture<HojaHisConsultaExternaEnfermeraPageComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [HojaHisConsultaExternaEnfermeraPageComponent],
    }).compileComponents();

    fixture = TestBed.createComponent(HojaHisConsultaExternaEnfermeraPageComponent);
    component = fixture.componentInstance;
    await fixture.whenStable();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
