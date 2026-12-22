import { ComponentFixture, TestBed } from '@angular/core/testing';
import { GestionAuditoriaComponent } from './gestion-auditoria.component';

describe('GestionAuditoriaComponent', () => {
  let component: GestionAuditoriaComponent;
  let fixture: ComponentFixture<GestionAuditoriaComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [GestionAuditoriaComponent],
    }).compileComponents();

    fixture = TestBed.createComponent(GestionAuditoriaComponent);
    component = fixture.componentInstance;
    await fixture.whenStable();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
