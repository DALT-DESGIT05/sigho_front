import { ComponentFixture, TestBed } from '@angular/core/testing';
import { DashboardSaludPageComponent } from './dashboard-salud-page.component';

describe('DashboardSaludPageComponent', () => {
  let component: DashboardSaludPageComponent;
  let fixture: ComponentFixture<DashboardSaludPageComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [DashboardSaludPageComponent],
    }).compileComponents();

    fixture = TestBed.createComponent(DashboardSaludPageComponent);
    component = fixture.componentInstance;
    await fixture.whenStable();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
