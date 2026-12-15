import { HttpErrorResponse, HttpInterceptorFn } from '@angular/common/http';
import { inject } from '@angular/core';
import { Router } from '@angular/router';
import { catchError, throwError } from 'rxjs';

import { AuthService } from './auth.service';

export const authInterceptor: HttpInterceptorFn = (req, next) => {

    const authService = inject(AuthService);
    const router = inject(Router);
    const token = authService.obtenerToken();

    if (!token) {
        return next(req);
    }

    const solicitud = req.clone({
        setHeaders: {
            Authorization: `Bearer ${token}`
        }
    });

    // Con sesión iniciada, un 401 significa que el token caducó o dejó de valer.
    return next(solicitud).pipe(
        catchError((error: unknown) => {
            if (
                error instanceof HttpErrorResponse &&
                error.status === 401 &&
                !req.url.endsWith('/auth/login')
            ) {
                authService.cerrarSesion();
                router.navigate(['/login']);
            }

            return throwError(() => error);
        })
    );
};
