import { ComponentFixture, TestBed } from '@angular/core/testing';
import { HojaHisConsultaExternaMedicoPageComponent } from './hoja-his-consulta-externa-medico-page.component';

describe('HojaHisConsultaExternaMedicoPageComponent', () => {
  let component: HojaHisConsultaExternaMedicoPageComponent;
  let fixture: ComponentFixture<HojaHisConsultaExternaMedicoPageComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [HojaHisConsultaExternaMedicoPageComponent],
    }).compileComponents();

    fixture = TestBed.createComponent(HojaHisConsultaExternaMedicoPageComponent);
    component = fixture.componentInstance;
    await fixture.whenStable();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
