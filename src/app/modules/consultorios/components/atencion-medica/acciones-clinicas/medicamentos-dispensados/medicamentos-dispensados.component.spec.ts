import { ComponentFixture, TestBed } from '@angular/core/testing';
import { MedicamentosDispensadosComponent } from './medicamentos-dispensados.component';

describe('MedicamentosDispensadosComponent', () => {
  let component: MedicamentosDispensadosComponent;
  let fixture: ComponentFixture<MedicamentosDispensadosComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [MedicamentosDispensadosComponent],
    }).compileComponents();

    fixture = TestBed.createComponent(MedicamentosDispensadosComponent);
    component = fixture.componentInstance;
    await fixture.whenStable();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
