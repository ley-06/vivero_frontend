import { TestBed } from '@angular/core/testing';
import { HttpClient, provideHttpClient, withInterceptors } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { Router, provideRouter } from '@angular/router';

import { authInterceptor } from './auth.interceptor';

describe('authInterceptor', () => {

    beforeEach(() => {
        TestBed.configureTestingModule({
            providers: [
                provideRouter([]),
                provideHttpClient(withInterceptors([authInterceptor])),
                provideHttpClientTesting()
            ]
        });
        sessionStorage.setItem('token', 'prueba');
    });

    afterEach(() => sessionStorage.clear());

    const responder = (estado: number) => {
        TestBed.inject(HttpClient).get('/api/x').subscribe({ error: () => {} });

        const peticion = TestBed.inject(HttpTestingController).expectOne('/api/x');
        expect(peticion.request.headers.get('Authorization')).toBe('Bearer prueba');
        peticion.flush({}, { status: estado, statusText: 'Error' });
    };

    it('cierra la sesión y manda al login si el token ya no vale', () => {
        const navegar = spyOn(TestBed.inject(Router), 'navigate');

        responder(401);

        expect(sessionStorage.getItem('token')).toBeNull();
        expect(navegar).toHaveBeenCalledWith(['/login']);
    });

    it('conserva la sesión ante otros errores', () => {
        responder(403);

        expect(sessionStorage.getItem('token')).toBe('prueba');
    });
});
