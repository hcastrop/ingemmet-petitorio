import { ComponentFixture, TestBed } from '@angular/core/testing';

import { DrawIntersectionComponent } from './draw-intersection.component';

describe('DrawIntersectionComponent', () => {
  let component: DrawIntersectionComponent;
  let fixture: ComponentFixture<DrawIntersectionComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [DrawIntersectionComponent]
    })
    .compileComponents();

    fixture = TestBed.createComponent(DrawIntersectionComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
