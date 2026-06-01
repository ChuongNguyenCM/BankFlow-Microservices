import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';

import { AuthService } from './auth.service';

describe('AuthService', () => {
  let service: AuthService;
  let httpTesting: HttpTestingController;
  let storage: Storage;

  beforeEach(() => {
    storage = createMemoryStorage();
    vi.stubGlobal('localStorage', storage);

    TestBed.configureTestingModule({
      providers: [provideHttpClient(), provideHttpClientTesting()]
    });

    service = TestBed.inject(AuthService);
    httpTesting = TestBed.inject(HttpTestingController);
  });

  afterEach(() => {
    httpTesting.verify();
    storage.clear();
    vi.unstubAllGlobals();
  });

  it('stores the access token after login', () => {
    service.login({ email: 'user1@example.com', password: 'Password123!' }).subscribe((response) => {
      expect(response.accessToken).toBe('jwt-token');
      expect(service.token()).toBe('jwt-token');
      expect(service.isAuthenticated()).toBe(true);
    });

    const request = httpTesting.expectOne('/api/auth/login');
    expect(request.request.method).toBe('POST');
    request.flush({
      success: true,
      message: 'Login successful',
      data: {
        accessToken: 'jwt-token',
        tokenType: 'Bearer',
        expiresAt: '2026-05-03T11:00:00Z',
        user: {
          id: 1,
          email: 'user1@example.com',
          fullName: 'John Nguyen',
          role: 'USER'
        }
      }
    });
  });

  it('clears token and current user on logout', () => {
    storage.setItem('bankflow.accessToken', 'jwt-token');
    TestBed.resetTestingModule();
    TestBed.configureTestingModule({
      providers: [provideHttpClient(), provideHttpClientTesting()]
    });
    service = TestBed.inject(AuthService);
    httpTesting = TestBed.inject(HttpTestingController);

    expect(service.isAuthenticated()).toBe(true);

    service.logout();

    expect(service.token()).toBeNull();
    expect(service.currentUser()).toBeNull();
    expect(storage.getItem('bankflow.accessToken')).toBeNull();
  });

  it('loads the current user from the API', () => {
    service.loadCurrentUser().subscribe((user) => {
      expect(user.email).toBe('user1@example.com');
      expect(service.currentUser()?.status).toBe('ACTIVE');
    });

    const request = httpTesting.expectOne('/api/auth/me');
    expect(request.request.method).toBe('GET');
    request.flush({
      success: true,
      message: 'Current user loaded',
      data: {
        id: 1,
        email: 'user1@example.com',
        fullName: 'John Nguyen',
        phoneNumber: '9371234567',
        role: 'USER',
        status: 'ACTIVE'
      }
    });
  });
});

function createMemoryStorage(): Storage {
  const values = new Map<string, string>();

  return {
    get length() {
      return values.size;
    },
    clear: () => values.clear(),
    getItem: (key: string) => values.get(key) ?? null,
    key: (index: number) => Array.from(values.keys())[index] ?? null,
    removeItem: (key: string) => values.delete(key),
    setItem: (key: string, value: string) => values.set(key, value)
  };
}
