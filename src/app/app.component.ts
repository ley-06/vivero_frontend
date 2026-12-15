
import { Component, inject } from '@angular/core';
import {
    Router,
    RouterLink,
    RouterLinkActive,
    RouterOutlet
} from '@angular/router';

import {
    AuthService,
    RolUsuario,
    esDependiente
} from './core/auth/auth.service';
import { IconoComponent } from './shared/icono/icono.component';

@Component({
    selector: 'app-root',
    standalone: true,
    imports: [
        RouterOutlet,
        RouterLink,
        RouterLinkActive,
        IconoComponent
    ],
    templateUrl: './app.component.html',
    styleUrl: './app.component.css'
})
export class AppComponent {

    private readonly authService = inject(AuthService);
    private readonly router = inject(Router);

    get mostrarSidebar(): boolean {
        const ruta = this.router.url.split('?')[0].split('#')[0];

        return this.authService.estaAutenticado()
            && !['/login', '/registro'].includes(ruta);
    }

    get usuario() {
        return this.authService.obtenerUsuario();
    }

    get rol(): RolUsuario | null {
        return this.usuario?.rol ?? null;
    }

    get esCliente(): boolean {
        return this.rol === 'cliente';
    }

    get esAdministrador(): boolean {
        return this.rol === 'administrador';
    }

    get esDependiente(): boolean {
        return esDependiente(this.usuario);
    }

    get esEspecialista(): boolean {
        return this.rol === 'trabajador' && !this.esDependiente;
    }

    get nombreCompleto(): string {
        const u = this.usuario;

        if (!u) {
            return '';
        }

        return `${u.nombre} ${u.apellidos}`.trim();
    }

    cerrarSesion(): void {
        this.authService.cerrarSesion();
        this.router.navigate(['/login']);
    }
}
