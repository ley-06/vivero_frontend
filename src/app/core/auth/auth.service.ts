import { Injectable, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { CanActivateFn, Router } from '@angular/router';
import { Observable, tap } from 'rxjs';

import { environment } from '../../../environments/environment';

export type RolUsuario =
    | 'administrador'
    | 'trabajador'
    | 'cliente';

export type EspecialidadTrabajador =
    | 'poda'
    | 'mantenimiento'
    | 'siembra'
    | 'diseno'
    | 'entrega'
    | 'dependiente';

// ==========================================
// FICHA DEL CLIENTE
// ==========================================

export interface ClientePerfil {
    id_cliente: number;
    id_usuario: number;
    ci: string | null;
    direccion: string | null;
}

// ==========================================
// FICHA DEL TRABAJADOR
// ==========================================

export interface TrabajadorPerfil {
    id_trabajador: number;
    id_usuario: number;
    especialidad: EspecialidadTrabajador | null;
    salario_mensual: number | string | null;
    salario_final: number | string | null;
}

// ==========================================
// USUARIO AUTENTICADO
// ==========================================

export interface UsuarioAuth {
    id_usuario: number;
    nombre: string;
    apellidos: string;
    usuario: string;
    rol: RolUsuario;
    telefono: string | null;

    cliente?: ClientePerfil | null;
    trabajador?: TrabajadorPerfil | null;
}

// ==========================================
// RESPUESTAS
// ==========================================

export interface LoginResponse {
    status: string;
    message: string;
    token: string;
    usuario: UsuarioAuth;
}

export interface PerfilResponse {
    status: string;
    usuario: UsuarioAuth;
}

export interface UsuarioResponse {
    status: string;
    message: string;
    usuario: UsuarioAuth;
}

// ==========================================
// ACTUALIZAR USUARIO
// ==========================================

export interface ActualizarUsuarioDTO {
    nombre: string;
    apellidos: string;
    usuario: string;
    telefono: string | null;

    ci?: string | null;
    direccion?: string | null;
}

// ==========================================
// CAMBIAR CONTRASEÑA
// ==========================================

export interface CambiarContrasenaDTO {
    contrasenaActual: string;
    contrasenaNueva: string;
}

export interface CambiarContrasenaResponse {
    status: string;
    message: string;
}

// ==========================================
// PERFILES
// ==========================================

export const esDependiente = (usuario: UsuarioAuth | null): boolean =>
    usuario?.rol === 'trabajador' &&
    usuario.trabajador?.especialidad === 'dependiente';

// Primera opción del menú de cada perfil.
export const rutaInicial = (usuario: UsuarioAuth | null): string => {
    switch (usuario?.rol) {
        case 'cliente':
            return '/tienda';
        case 'administrador':
            return '/admin/productos';
        case 'trabajador':
            return esDependiente(usuario)
                ? '/dependiente/compras'
                : '/trabajador/solicitudes';
        default:
            return '/';
    }
};

// ==========================================
// SERVICIO DE AUTENTICACIÓN
// ==========================================

@Injectable({
    providedIn: 'root'
})
export class AuthService {

    private http = inject(HttpClient);

    private readonly apiUrl = `${environment.apiUrl}/auth`;
    private readonly usuariosUrl = `${environment.apiUrl}/usuarios`;

    // ==========================================
    // INICIAR SESIÓN
    // ==========================================

    iniciarSesion(
        datos: {
            usuario: string;
            contrasena: string;
        }
    ): Observable<LoginResponse> {

        return this.http
            .post<LoginResponse>(
                `${this.apiUrl}/login`,
                datos
            )
            .pipe(
                tap(respuesta => {
                    sessionStorage.setItem(
                        'token',
                        respuesta.token
                    );

                    sessionStorage.setItem(
                        'usuario',
                        JSON.stringify(respuesta.usuario)
                    );
                })
            );
    }

    // ==========================================
    // OBTENER PERFIL
    // ==========================================

    obtenerPerfil(): Observable<PerfilResponse> {

        return this.http
            .get<PerfilResponse>(`${this.apiUrl}/me`)
            .pipe(
                tap(respuesta => {
                    sessionStorage.setItem(
                        'usuario',
                        JSON.stringify(respuesta.usuario)
                    );
                })
            );
    }

    // ==========================================
    // ACTUALIZAR USUARIO
    // ==========================================

    actualizarUsuario(
        id: number,
        datos: ActualizarUsuarioDTO
    ): Observable<UsuarioResponse> {

        return this.http
            .put<UsuarioResponse>(
                `${this.usuariosUrl}/${id}`,
                datos
            )
            .pipe(
                tap(respuesta => {
                    if (respuesta.usuario) {
                        sessionStorage.setItem(
                            'usuario',
                            JSON.stringify(respuesta.usuario)
                        );
                    }
                })
            );
    }

    // ==========================================
    // CAMBIAR CONTRASEÑA
    // ==========================================

    cambiarContrasena(
        id: number,
        datos: CambiarContrasenaDTO
    ): Observable<CambiarContrasenaResponse> {

        return this.http.patch<CambiarContrasenaResponse>(
            `${this.usuariosUrl}/${id}/contrasena`,
            datos
        );
    }

    // ==========================================
    // TOKEN
    // ==========================================

    obtenerToken(): string | null {
        return sessionStorage.getItem('token');
    }

    // ==========================================
    // USUARIO GUARDADO
    // ==========================================

    obtenerUsuario(): UsuarioAuth | null {

        const datos = sessionStorage.getItem('usuario');

        if (!datos) {
            return null;
        }

        try {
            return JSON.parse(datos) as UsuarioAuth;
        } catch {
            return null;
        }
    }

    // ==========================================
    // GUARDAR USUARIO
    // ==========================================

    guardarUsuario(usuario: UsuarioAuth): void {

        sessionStorage.setItem(
            'usuario',
            JSON.stringify(usuario)
        );
    }


    // ==========================================
    // REGISTRAR CLIENTE
    // ==========================================

    registrar(
        datos: {
            nombre: string;
            apellidos: string;
            ci: string | null;
            direccion: string | null;
            telefono: string | null;
            usuario: string;
            contrasena: string;
        }
    ): Observable<LoginResponse> {

        return this.http
            .post<LoginResponse>(
                `${this.apiUrl}/register`,
                datos
            )
            .pipe(
                tap(respuesta => {

                    sessionStorage.setItem(
                        'token',
                        respuesta.token
                    );

                    sessionStorage.setItem(
                        'usuario',
                        JSON.stringify(respuesta.usuario)
                    );

                })
            );
    }


    // ==========================================
    // CERRAR SESIÓN
    // ==========================================

    cerrarSesion(): void {

        sessionStorage.removeItem('token');
        sessionStorage.removeItem('usuario');

        // Carrito, entrega y servicios elegidos no deben pasar al siguiente usuario.
        Object.keys(sessionStorage)
            .filter(clave => clave.startsWith('floralab_'))
            .forEach(clave => sessionStorage.removeItem(clave));
    }

    // ==========================================
    // VERIFICAR AUTENTICACIÓN
    // ==========================================

    estaAutenticado(): boolean {
        return !!this.obtenerToken();
    }

}

// ==========================================
// PROTECCIÓN DE RUTAS EXCLUSIVAS DEL CLIENTE
// ==========================================

export const clienteGuard: CanActivateFn = () => {

    const authService = inject(AuthService);
    const router = inject(Router);

    // Si no ha iniciado sesión, ir al login
    if (!authService.estaAutenticado()) {
        return router.createUrlTree(['/login']);
    }

    // Si el usuario no es cliente, regresar al inicio
    if (authService.obtenerUsuario()?.rol !== 'cliente') {
        return router.createUrlTree(['/']);
    }

    return true;
};

// ==========================================
// PROTECCIÓN DE RUTAS EXCLUSIVAS DEL ADMINISTRADOR
// ==========================================

export const adminGuard: CanActivateFn = () => {

    const authService = inject(AuthService);
    const router = inject(Router);

    // Verificar autenticación
    if (!authService.estaAutenticado()) {
        return router.createUrlTree(['/login']);
    }

    // Verificar rol de administrador
    if (authService.obtenerUsuario()?.rol !== 'administrador') {
        return router.createUrlTree(['/']);
    }

    return true;
};

// ==========================================
// PROTECCIÓN DE RUTAS DEL TRABAJADOR
// ==========================================

const trabajadorGuard = (dependiente: boolean): CanActivateFn => () => {

    const authService = inject(AuthService);
    const router = inject(Router);

    if (!authService.estaAutenticado()) {
        return router.createUrlTree(['/login']);
    }

    const usuario = authService.obtenerUsuario();

    if (usuario?.rol !== 'trabajador' || esDependiente(usuario) !== dependiente) {
        return router.createUrlTree([rutaInicial(usuario)]);
    }

    return true;
};

// Trabajadores con especialidad de servicio.
export const especialistaGuard = trabajadorGuard(false);

// Trabajador de mostrador.
export const dependienteGuard = trabajadorGuard(true);
