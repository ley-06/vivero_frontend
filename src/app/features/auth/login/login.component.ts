
import { Component, inject } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { HttpErrorResponse } from '@angular/common/http';

import { AuthService, rutaInicial } from '../../../core/auth/auth.service';

@Component({
    selector: 'app-login',
    standalone: true,
    imports: [FormsModule, RouterLink],
    templateUrl: './login.component.html',
    styleUrl: './login.component.scss'
})
export class LoginComponent {

    private authService = inject(AuthService);
    private router = inject(Router);

    usuario = '';
    contrasena = '';

    mostrarContrasena = false;

    error = '';
    cargando = false;

    anio = new Date().getFullYear();

    iniciarSesion(): void {

        this.error = '';

        if (!this.usuario.trim() || !this.contrasena) {
            this.error = 'Completa todos los campos.';
            return;
        }

        if (this.cargando) {
            return;
        }

        this.cargando = true;

        this.authService.iniciarSesion({
            usuario: this.usuario.trim(),
            contrasena: this.contrasena
        }).subscribe({

            next: respuesta => {

                this.cargando = false;

                const destino = rutaInicial(respuesta.usuario);

                if (destino === '/') {
                    this.error = 'No se reconoce el rol de este usuario.';
                    this.authService.cerrarSesion();
                    return;
                }

                // Redirigir a la primera opción del menú.
                this.router.navigate([destino]);
            },

            error: (err: HttpErrorResponse) => {

                this.cargando = false;

                if (err.status === 0) {
                    this.error =
                        'No se pudo conectar con el servidor. Comprueba que el backend esté funcionando.';
                    return;
                }

                const mensaje = err.error?.message;

                this.error = typeof mensaje === 'string'
                    ? mensaje
                    : 'No fue posible iniciar sesión. Comprueba tus datos.';
            }
        });
    }
}
