import { ComponentFixture, TestBed } from '@angular/core/testing';
import { AsignacionEnfermeriaComponent } from './asignacion-enfermeria.component';

describe('AsignacionEnfermeriaComponent', () => {
  let component: AsignacionEnfermeriaComponent;
  let fixture: ComponentFixture<AsignacionEnfermeriaComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [AsignacionEnfermeriaComponent],
    }).compileComponents();

    fixture = TestBed.createComponent(AsignacionEnfermeriaComponent);
    component = fixture.componentInstance;
    await fixture.whenStable();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
