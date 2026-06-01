import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter, Router } from '@angular/router';
import { of, throwError } from 'rxjs';
import { HttpErrorResponse } from '@angular/common/http';

import { AuthService } from '../../core/auth/auth.service';
import { LoginPageComponent } from './login-page.component';

describe('LoginPageComponent', () => {
  let fixture: ComponentFixture<LoginPageComponent>;
  let authService: {
    login: ReturnType<typeof vi.fn>;
  };

  beforeEach(async () => {
    authService = {
      login: vi.fn()
    };

    await TestBed.configureTestingModule({
      imports: [LoginPageComponent],
      providers: [
        provideRouter([]),
        {
          provide: AuthService,
          useValue: authService as unknown as AuthService
        }
      ]
    }).compileComponents();

    fixture = TestBed.createComponent(LoginPageComponent);
    fixture.detectChanges();
  });

  it('shows validation errors for an empty submit', () => {
    fixture.nativeElement
      .querySelector('form')
      .dispatchEvent(new Event('submit', { bubbles: true, cancelable: true }));
    fixture.detectChanges();

    expect(fixture.nativeElement.textContent).toContain('Enter a valid email address.');
    expect(fixture.nativeElement.textContent).toContain('Password is required.');
    expect(authService.login).not.toHaveBeenCalled();
  });

  it('logs in and redirects to dashboard', () => {
    authService.login.mockReturnValue(
      of({
        accessToken: 'jwt-token',
        tokenType: 'Bearer',
        expiresAt: '2026-05-03T11:00:00Z',
        user: {
          id: 1,
          email: 'user1@example.com',
          fullName: 'John Nguyen',
          role: 'USER'
        }
      })
    );
    const router = TestBed.inject(Router);
    const navigateByUrl = vi.spyOn(router, 'navigateByUrl').mockResolvedValue(true);

    setInputValue('#email', 'user1@example.com');
    setInputValue('#password', 'Password123!');
    fixture.nativeElement
      .querySelector('form')
      .dispatchEvent(new Event('submit', { bubbles: true, cancelable: true }));

    expect(authService.login).toHaveBeenCalledWith({
      email: 'user1@example.com',
      password: 'Password123!'
    });
    expect(navigateByUrl).toHaveBeenCalledWith('/dashboard');
  });

  it('shows API errors from failed login', () => {
    authService.login.mockReturnValue(
      throwError(
        () =>
          new HttpErrorResponse({
            error: {
              success: false,
              message: 'Invalid email or password',
              status: 401,
              path: '/api/auth/login',
              timestamp: '2026-05-03T10:00:00Z',
              errors: {}
            },
            status: 401
          })
      )
    );

    setInputValue('#email', 'user1@example.com');
    setInputValue('#password', 'wrong-password');
    fixture.nativeElement
      .querySelector('form')
      .dispatchEvent(new Event('submit', { bubbles: true, cancelable: true }));
    fixture.detectChanges();

    expect(fixture.nativeElement.textContent).toContain('Invalid email or password');
  });

  function setInputValue(selector: string, value: string): void {
    const input = fixture.nativeElement.querySelector(selector) as HTMLInputElement;
    input.value = value;
    input.dispatchEvent(new Event('input'));
  }
});
