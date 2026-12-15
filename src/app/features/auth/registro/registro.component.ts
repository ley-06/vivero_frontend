
import { Component, inject } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { HttpErrorResponse } from '@angular/common/http';

import { AuthService } from '../../../core/auth/auth.service';

@Component({
    selector: 'app-registro',
    standalone: true,
    imports: [FormsModule, RouterLink],
    templateUrl: './registro.component.html',
    styleUrl: './registro.component.css'
})
export class RegistroComponent {

    private authService = inject(AuthService);
    private router = inject(Router);

    nombre = '';
    apellidos = '';
    ci = '';
    direccion = '';
    telefono = '';
    usuario = '';
    contrasena = '';
    confirmarContrasena = '';

    mostrarContrasena = false;
    mostrarConfirmacion = false;

    error = '';
    cargando = false;

    anio = new Date().getFullYear();

    // ==========================================
    // FILTRAR NOMBRE Y APELLIDOS AL ESCRIBIR
    // ==========================================

    filtrarNombre(
        event: Event,
        campo: 'nombre' | 'apellidos'
    ): void {

        const input = event.target as HTMLInputElement;

        // Eliminar inmediatamente números y cualquier signo.
        const valorLimpio = input.value.replace(
            /[^a-zA-ZáéíóúÁÉÍÓÚüÜñÑ ]/g,
            ''
        );

        // Actualizar el valor visible del input.
        input.value = valorLimpio;

        // Actualizar el modelo de Angular.
        this[campo] = valorLimpio;
    }

    // ==========================================
    // FILTRAR CI Y TELÉFONO AL ESCRIBIR
    // ==========================================

    filtrarNumeros(
        event: Event,
        campo: 'ci' | 'telefono',
        limite: number
    ): void {

        const input = event.target as HTMLInputElement;

        const valorLimpio = input.value
            .replace(/[^0-9]/g, '')
            .slice(0, limite);

        input.value = valorLimpio;

        this[campo] = valorLimpio;
    }

    // ==========================================
    // LIMPIAR NOMBRE Y APELLIDOS
    // ==========================================

    limpiarNombre(valor: string): string {

        return (valor || '').replace(
            /[^a-zA-ZáéíóúÁÉÍÓÚüÜñÑ ]/g,
            ''
        );
    }

    // ==========================================
    // LIMPIAR NÚMEROS
    // ==========================================

    limpiarNumeros(valor: string, limite: number): string {

        return (valor || '')
            .replace(/[^0-9]/g, '')
            .slice(0, limite);
    }

    // ==========================================
    // VALIDAR DATOS PERSONALES
    // ==========================================

    validarDatosPersonales(): boolean {

        const nombreValido =
            /^[a-zA-ZáéíóúÁÉÍÓÚüÜñÑ]+(?: [a-zA-ZáéíóúÁÉÍÓÚüÜñÑ]+)*$/
                .test(this.nombre.trim());

        const apellidosValidos =
            /^[a-zA-ZáéíóúÁÉÍÓÚüÜñÑ]+(?: [a-zA-ZáéíóúÁÉÍÓÚüÜñÑ]+)*$/
                .test(this.apellidos.trim());

        const ciValido =
            /^[0-9]{11}$/.test(this.ci);

        const telefonoValido =
            /^[0-9]{8}$/.test(this.telefono);

        return (
            nombreValido &&
            apellidosValidos &&
            ciValido &&
            telefonoValido
        );
    }

    // ==========================================
    // REGISTRAR USUARIO
    // ==========================================

    registrar(): void {

        this.error = '';

        if (this.cargando) {
            return;
        }

        // CAMPOS OBLIGATORIOS

        if (
            !this.nombre.trim() ||
            !this.apellidos.trim() ||
            !this.ci.trim() ||
            !this.telefono.trim() ||
            !this.usuario.trim() ||
            !this.contrasena ||
            !this.confirmarContrasena
        ) {
            this.error = 'Completa todos los campos obligatorios.';
            return;
        }

        // VALIDAR NOMBRE

        if (
            !/^[a-zA-ZáéíóúÁÉÍÓÚüÜñÑ]+(?: [a-zA-ZáéíóúÁÉÍÓÚüÜñÑ]+)*$/
                .test(this.nombre.trim())
        ) {
            this.error = 'El nombre solo puede contener letras y espacios.';
            return;
        }

        if (this.nombre.trim().length > 60) {
            this.error = 'El nombre no puede superar los 60 caracteres.';
            return;
        }

        // VALIDAR APELLIDOS

        if (
            !/^[a-zA-ZáéíóúÁÉÍÓÚüÜñÑ]+(?: [a-zA-ZáéíóúÁÉÍÓÚüÜñÑ]+)*$/
                .test(this.apellidos.trim())
        ) {
            this.error = 'Los apellidos solo pueden contener letras y espacios.';
            return;
        }

        if (this.apellidos.trim().length > 100) {
            this.error = 'Los apellidos no pueden superar los 100 caracteres.';
            return;
        }

        // VALIDAR CARNET DE IDENTIDAD

        if (!/^[0-9]{11}$/.test(this.ci)) {
            this.error =
                'El carnet de identidad debe contener exactamente 11 dígitos numéricos.';
            return;
        }

        // VALIDAR TELÉFONO

        if (!/^[0-9]{8}$/.test(this.telefono)) {
            this.error =
                'El teléfono debe contener exactamente 8 dígitos numéricos.';
            return;
        }

        // VALIDAR USUARIO

        if (
            this.usuario.trim().length < 3 ||
            this.usuario.trim().length > 50
        ) {
            this.error = 'El usuario debe tener entre 3 y 50 caracteres.';
            return;
        }

        // VALIDAR CONTRASEÑA

        if (
            this.contrasena.length < 8 ||
            this.contrasena.length > 72
        ) {
            this.error =
                'La contraseña debe tener entre 8 y 72 caracteres.';
            return;
        }

        // CONFIRMAR CONTRASEÑA

        if (this.contrasena !== this.confirmarContrasena) {
            this.error = 'Las contraseñas no coinciden.';
            return;
        }

        // ==========================================
        // PREPARAR DATOS PARA EL BACKEND
        // ==========================================

        this.cargando = true;

        const datos = {
            nombre: this.nombre.trim(),
            apellidos: this.apellidos.trim(),
            ci: this.ci,
            direccion: this.direccion.trim() || null,
            telefono: this.telefono,
            usuario: this.usuario.trim(),
            contrasena: this.contrasena
        };

        // ==========================================
        // ENVIAR REGISTRO
        // ==========================================

        this.authService.registrar(datos).subscribe({

            next: () => {

                this.cargando = false;

                this.router.navigate(['/tienda']);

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
                    : 'No fue posible completar el registro. Comprueba los datos e inténtalo nuevamente.';

            }

        });

    }

}
