import { Component, OnInit, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { HttpErrorResponse } from '@angular/common/http';

import {
    AuthService,
    UsuarioAuth,
    esDependiente,
    ActualizarUsuarioDTO,
    CambiarContrasenaDTO
} from '../../core/auth/auth.service';
import { dinero } from '../../shared/formatos';
import { IconoComponent } from '../../shared/icono/icono.component';

@Component({
    selector: 'app-perfil',
    standalone: true,
    imports: [
        CommonModule,
        FormsModule,
        RouterLink,
        IconoComponent
    ],
    templateUrl: './perfil.component.html',
    styleUrl: './perfil.component.css'
})
export class PerfilComponent implements OnInit {

    private authService = inject(AuthService);
    private router = inject(Router);

    readonly dinero = dinero;

    get etiquetaRol(): string {
        const etiquetas: Record<string, string> = {
            administrador: 'Administrador',
            trabajador: 'Trabajador',
            cliente: 'Cliente'
        };

        return etiquetas[this.usuario?.rol ?? ''] ?? '';
    }

    // El especialista tiene su detalle de pago en "Mis ingresos".
    get esEspecialista(): boolean {
        return this.usuario?.rol === 'trabajador' && !esDependiente(this.usuario);
    }

    usuario: UsuarioAuth | null = null;
    private usuarioOriginal: UsuarioAuth | null = null;

    // Datos adicionales del cliente para el formulario.
    ciCliente = '';
    direccionCliente = '';

    private ciClienteOriginal = '';
    private direccionClienteOriginal = '';

    editando = false;
    cargando = true;
    guardando = false;
    guardandoContrasena = false;

    // ESTADO DEL FORMULARIO DE CONTRASEÑA
    mostrarFormularioContrasena = false;

    // VISIBILIDAD DE LOS CAMPOS
    mostrarContrasenaActual = false;
    mostrarContrasenaNueva = false;
    mostrarConfirmarContrasena = false;

    // VALORES DE LAS CONTRASEÑAS
    contrasenaActual = '';
    contrasenaNueva = '';
    confirmarContrasena = '';

    mensajeError = '';
    mensajeExito = '';

    ngOnInit(): void {
        if (!this.authService.estaAutenticado()) {
            this.router.navigate(['/login']);
            return;
        }

        this.cargarPerfil();
    }

    // ==========================================
    // COPIAR EL USUARIO Y SUS ASOCIACIONES
    // ==========================================

    private copiarUsuario(usuario: UsuarioAuth): UsuarioAuth {
        return {
            ...usuario,
            cliente: usuario.cliente
                ? { ...usuario.cliente }
                : usuario.cliente,
            trabajador: usuario.trabajador
                ? { ...usuario.trabajador }
                : usuario.trabajador
        };
    }

    // ==========================================
    // CARGAR INFORMACIÓN DEL PERFIL
    // ==========================================

    cargarPerfil(): void {
        this.cargando = true;
        this.mensajeError = '';

        this.authService.obtenerPerfil().subscribe({
            next: respuesta => {
                this.usuario = this.copiarUsuario(respuesta.usuario);
                this.usuarioOriginal = this.copiarUsuario(respuesta.usuario);

                this.ciCliente = respuesta.usuario.cliente?.ci ?? '';
                this.direccionCliente = respuesta.usuario.cliente?.direccion ?? '';

                this.ciClienteOriginal = this.ciCliente;
                this.direccionClienteOriginal = this.direccionCliente;

                this.cargando = false;
            },

            error: (error: HttpErrorResponse) => {
                this.cargando = false;

                if (error.status === 401) {
                    this.authService.cerrarSesion();
                    this.router.navigate(['/login']);
                    return;
                }

                this.mensajeError = this.obtenerMensajeError(
                    error,
                    'No se pudo cargar la información del perfil.'
                );
            }
        });
    }

    // ==========================================
    // EDICIÓN DEL PERFIL
    // ==========================================

    alternarEdicion(): void {
        if (!this.usuario) {
            return;
        }

        this.mensajeError = '';
        this.mensajeExito = '';

        if (this.editando) {
            this.cancelarEdicion();
            return;
        }

        this.usuarioOriginal = this.copiarUsuario(this.usuario);

        this.ciClienteOriginal = this.ciCliente;
        this.direccionClienteOriginal = this.direccionCliente;

        this.editando = true;
    }

    // RESTAURAR LOS DATOS ORIGINALES
    cancelarEdicion(): void {
        if (this.usuarioOriginal) {
            this.usuario = this.copiarUsuario(this.usuarioOriginal);
        }

        this.ciCliente = this.ciClienteOriginal;
        this.direccionCliente = this.direccionClienteOriginal;

        this.editando = false;
        this.mensajeError = '';
    }

    // ==========================================
    // NORMALIZAR LOS CAMPOS
    // ==========================================

    actualizarTelefono(valor: string | null): void {
        if (!this.usuario) {
            return;
        }

        const telefono = String(valor ?? '')
            .replace(/\D/g, '')
            .slice(0, 8);

        this.usuario.telefono = telefono || null;
    }

    actualizarCI(valor: string | null): void {
        this.ciCliente = String(valor ?? '')
            .replace(/\D/g, '')
            .slice(0, 11);
    }

    actualizarDireccion(valor: string | null): void {
        this.direccionCliente = String(valor ?? '').slice(0, 255);
    }

    // ==========================================
    // GUARDAR CAMBIOS DEL PERFIL
    // ==========================================

    guardarCambios(): void {
        if (!this.usuario || this.guardando) {
            return;
        }

        this.mensajeError = '';
        this.mensajeExito = '';

        const telefono = this.usuario.telefono?.trim() || null;

        if (telefono !== null && !/^\d{8}$/.test(telefono)) {
            this.mensajeError =
                'El teléfono debe contener exactamente 8 dígitos numéricos.';
            return;
        }

        const datos: ActualizarUsuarioDTO = {
            nombre: this.usuario.nombre.trim(),
            apellidos: this.usuario.apellidos.trim(),
            usuario: this.usuario.usuario.trim(),
            telefono
        };

        if (!datos.nombre || !datos.apellidos || !datos.usuario) {
            this.mensajeError =
                'Completa todos los campos obligatorios.';
            return;
        }

        if (datos.usuario.length < 3) {
            this.mensajeError =
                'El nombre de usuario debe tener al menos 3 caracteres.';
            return;
        }

        // CI y dirección solamente se envían para cuentas de clientes.
        if (this.usuario.rol === 'cliente') {
            const ci = this.ciCliente.trim();
            const direccion = this.direccionCliente.trim();

            if (ci && !/^\d{11}$/.test(ci)) {
                this.mensajeError =
                    'El CI debe contener exactamente 11 dígitos numéricos.';
                return;
            }

            if (direccion.length > 255) {
                this.mensajeError =
                    'La dirección no puede superar los 255 caracteres.';
                return;
            }

            datos.ci = ci || null;
            datos.direccion = direccion || null;
        }

        this.guardando = true;

        // Se utiliza id_usuario, que es el identificador obligatorio
        // del usuario autenticado. No se utiliza id_cliente.
        this.authService.actualizarUsuario(
            this.usuario.id_usuario,
            datos
        ).subscribe({
            next: respuesta => {
                const usuarioActualizado: UsuarioAuth = respuesta.usuario
                    ? this.copiarUsuario(respuesta.usuario)
                    : this.copiarUsuario(this.usuario!);

                // Si el backend devuelve el usuario sin la asociación
                // cliente, se conserva la información del formulario.
                if (usuarioActualizado.rol === 'cliente') {
                    usuarioActualizado.cliente = {
                        ...(usuarioActualizado.cliente ?? this.usuario!.cliente),
                        ci: this.ciCliente.trim() || null,
                        direccion: this.direccionCliente.trim() || null
                    } as UsuarioAuth['cliente'];
                }

                this.usuario = usuarioActualizado;
                this.usuarioOriginal = this.copiarUsuario(usuarioActualizado);

                this.ciCliente = usuarioActualizado.cliente?.ci ?? '';
                this.direccionCliente =
                    usuarioActualizado.cliente?.direccion ?? '';

                this.ciClienteOriginal = this.ciCliente;
                this.direccionClienteOriginal = this.direccionCliente;

                this.guardando = false;
                this.editando = false;

                this.mensajeExito =
                    respuesta.message ||
                    'Los datos se actualizaron correctamente.';
            },

            error: (error: HttpErrorResponse) => {
                this.guardando = false;

                if (error.status === 401) {
                    this.authService.cerrarSesion();
                    this.router.navigate(['/login']);
                    return;
                }

                this.mensajeError = this.obtenerMensajeError(
                    error,
                    'No se pudieron guardar los cambios.'
                );
            }
        });
    }

    // ==========================================
    // FORMULARIO DESPLEGABLE DE CONTRASEÑA
    // ==========================================

    alternarFormularioContrasena(): void {
        if (this.guardandoContrasena) {
            return;
        }

        this.mensajeError = '';
        this.mensajeExito = '';

        if (this.mostrarFormularioContrasena) {
            this.cancelarCambioContrasena();
            return;
        }

        this.mostrarFormularioContrasena = true;
    }

    // CANCELAR CAMBIO DE CONTRASEÑA
    cancelarCambioContrasena(): void {
        if (this.guardandoContrasena) {
            return;
        }

        this.limpiarCamposContrasena();

        this.mostrarFormularioContrasena = false;

        this.mostrarContrasenaActual = false;
        this.mostrarContrasenaNueva = false;
        this.mostrarConfirmarContrasena = false;

        this.mensajeError = '';
    }

    // ==========================================
    // CAMBIAR CONTRASEÑA
    // ==========================================

    cambiarContrasena(): void {
        if (!this.usuario || this.guardandoContrasena) {
            return;
        }

        this.mensajeError = '';
        this.mensajeExito = '';

        if (
            !this.contrasenaActual ||
            !this.contrasenaNueva ||
            !this.confirmarContrasena
        ) {
            this.mensajeError =
                'Completa los tres campos de contraseña.';
            return;
        }

        if (this.contrasenaNueva.length < 8) {
            this.mensajeError =
                'La nueva contraseña debe tener al menos 8 caracteres.';
            return;
        }

        if (this.contrasenaNueva.length > 72) {
            this.mensajeError =
                'La nueva contraseña no puede superar los 72 caracteres.';
            return;
        }

        if (this.contrasenaNueva !== this.confirmarContrasena) {
            this.mensajeError =
                'La confirmación no coincide con la nueva contraseña.';
            return;
        }

        if (this.contrasenaActual === this.contrasenaNueva) {
            this.mensajeError =
                'La nueva contraseña debe ser diferente de la actual.';
            return;
        }

        const datos: CambiarContrasenaDTO = {
            contrasenaActual: this.contrasenaActual,
            contrasenaNueva: this.contrasenaNueva
        };

        this.guardandoContrasena = true;

        this.authService.cambiarContrasena(
            this.usuario.id_usuario,
            datos
        ).subscribe({
            next: respuesta => {
                this.guardandoContrasena = false;

                this.limpiarCamposContrasena();

                this.mostrarFormularioContrasena = false;

                this.mostrarContrasenaActual = false;
                this.mostrarContrasenaNueva = false;
                this.mostrarConfirmarContrasena = false;

                this.mensajeError = '';
                this.mensajeExito =
                    respuesta.message ||
                    'La contraseña se cambió correctamente.';
            },

            error: (error: HttpErrorResponse) => {
                this.guardandoContrasena = false;

                if (error.status === 401) {
                    this.authService.cerrarSesion();
                    this.router.navigate(['/login']);
                    return;
                }

                this.mensajeError = this.obtenerMensajeError(
                    error,
                    'No se pudo cambiar la contraseña.'
                );
            }
        });
    }

    // LIMPIAR LOS CAMPOS DE CONTRASEÑA
    private limpiarCamposContrasena(): void {
        this.contrasenaActual = '';
        this.contrasenaNueva = '';
        this.confirmarContrasena = '';
    }

    // ==========================================
    // UTILIDADES DEL PERFIL
    // ==========================================

    obtenerIniciales(
        nombre?: string,
        apellidos?: string
    ): string {
        const n = (nombre || '').trim().charAt(0).toUpperCase();
        const a = (apellidos || '').trim().charAt(0).toUpperCase();

        return `${n}${a}` || 'FL';
    }

    // OBTENER NOMBRE LEGIBLE DE LA ESPECIALIDAD
    obtenerNombreEspecialidad(
        especialidad: string | null | undefined
    ): string {
        if (!especialidad) {
            return 'No registrada';
        }

        const nombres: Record<string, string> = {
            poda: 'Poda',
            mantenimiento: 'Mantenimiento',
            siembra: 'Siembra',
            diseno: 'Diseño',
            entrega: 'Entrega',
            dependiente: 'Dependiente'
        };

        return nombres[especialidad] || especialidad;
    }

    // ==========================================
    // MENSAJES DEL BACKEND
    // ==========================================

    private obtenerMensajeError(
        error: HttpErrorResponse,
        mensajePredeterminado: string
    ): string {
        return error.error?.message ||
            error.error?.mensaje ||
            mensajePredeterminado;
    }
}
