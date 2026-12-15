import { TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { Router, UrlTree, provideRouter } from '@angular/router';

import {
    UsuarioAuth,
    dependienteGuard,
    especialistaGuard,
    rutaInicial
} from './auth.service';

const usuario = (rol: string, especialidad?: string) => ({
    rol,
    trabajador: especialidad ? { especialidad } : null
}) as unknown as UsuarioAuth;

describe('Perfiles y rutas', () => {

    beforeEach(() => {
        TestBed.configureTestingModule({ providers: [provideHttpClient(), provideRouter([])] });
    });

    afterEach(() => sessionStorage.clear());

    const entrar = (quien: UsuarioAuth) => {
        sessionStorage.setItem('token', 'prueba');
        sessionStorage.setItem('usuario', JSON.stringify(quien));
    };

    const pasar = (guard: typeof dependienteGuard): string | boolean => {
        const resultado = TestBed.runInInjectionContext(
            () => guard(null as never, null as never)
        ) as boolean | UrlTree;

        return resultado instanceof UrlTree
            ? TestBed.inject(Router).serializeUrl(resultado)
            : resultado;
    };

    it('manda a cada perfil a su primera opción', () => {
        expect(rutaInicial(usuario('cliente'))).toBe('/tienda');
        expect(rutaInicial(usuario('administrador'))).toBe('/admin/productos');
        expect(rutaInicial(usuario('trabajador', 'poda'))).toBe('/trabajador/solicitudes');
        expect(rutaInicial(usuario('trabajador', 'dependiente'))).toBe('/dependiente/compras');
    });

    it('separa al dependiente del especialista', () => {
        entrar(usuario('trabajador', 'dependiente'));
        expect(pasar(dependienteGuard)).toBe(true);
        expect(pasar(especialistaGuard)).toBe('/dependiente/compras');

        entrar(usuario('trabajador', 'siembra'));
        expect(pasar(especialistaGuard)).toBe(true);
        expect(pasar(dependienteGuard)).toBe('/trabajador/solicitudes');
    });

    it('sin sesión pide iniciar', () => {
        expect(pasar(dependienteGuard)).toBe('/login');
    });
});
