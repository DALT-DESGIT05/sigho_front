import { ComponentFixture, TestBed } from '@angular/core/testing';
import { AccionesPacienteCitadoComponent } from './acciones-paciente-citado.component';

describe('AccionesPacienteCitadoComponent', () => {
  let component: AccionesPacienteCitadoComponent;
  let fixture: ComponentFixture<AccionesPacienteCitadoComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [AccionesPacienteCitadoComponent],
    }).compileComponents();

    fixture = TestBed.createComponent(AccionesPacienteCitadoComponent);
    component = fixture.componentInstance;
    await fixture.whenStable();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
