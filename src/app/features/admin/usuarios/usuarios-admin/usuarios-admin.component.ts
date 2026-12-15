
import { Component, OnInit, computed, inject, signal } from '@angular/core';
import {
    HttpClient,
    HttpErrorResponse,
    HttpHeaders
} from '@angular/common/http';
import { RouterLink } from '@angular/router';
import { finalize } from 'rxjs';

import { environment } from '../../../../../environments/environment';
import { AuthService } from '../../../../core/auth/auth.service';
import { IconoComponent } from '../../../../shared/icono/icono.component';
import {
    SeccionDetalle,
    VentanaDetalleComponent
} from '../../../../shared/ventana-detalle/ventana-detalle.component';

type Rol = 'administrador' | 'trabajador' | 'cliente';
type FiltroRol = '' | Rol;

interface ClienteFicha {
    id_cliente?: number;
    ci?: string | null;
    direccion?: string | null;
}

interface TrabajadorFicha {
    id_trabajador?: number;
    especialidad?: string | null;
    salario_mensual?: number | string | null;
    salario_final?: number | string | null;
}

interface UsuarioFila {
    id_usuario: number;
    nombre: string;
    apellidos: string;
    usuario: string;
    rol: Rol;
    telefono: string | null;
    cliente?: ClienteFicha | null;
    trabajador?: TrabajadorFicha | null;
}

interface UsuariosResponse {
    total?: number;
    usuarios?: UsuarioFila[];
    data?: UsuarioFila[];
}

const ESPECIALIDADES: Record<string, string> = {
    poda: 'Poda',
    mantenimiento: 'Mantenimiento',
    siembra: 'Siembra',
    diseno: 'Diseño',
    entrega: 'Entrega',
    dependiente: 'Dependiente'
};

@Component({
    selector: 'app-usuarios-admin',
    standalone: true,
    imports: [RouterLink, IconoComponent, VentanaDetalleComponent],
    templateUrl: './usuarios-admin.component.html',
    styleUrl: './usuarios-admin.component.css'
})
export class UsuariosAdminComponent implements OnInit {

    private readonly http = inject(HttpClient);
    private readonly authService = inject(AuthService);

    private readonly usuariosUrl = `${environment.apiUrl}/usuarios`;

    // Cuenta del administrador conectado.
    readonly miId = this.authService.obtenerUsuario()?.id_usuario ?? 0;

    // =====================================================
    // ESTADO DE LA LISTA
    // =====================================================

    usuarios = signal<UsuarioFila[]>([]);
    cargando = signal(true);
    error = signal('');

    mensaje = signal('');

    textoBusqueda = signal('');
    rolSeleccionado = signal<FiltroRol>('');

    busquedaAplicada = signal('');
    rolAplicado = signal<FiltroRol>('');

    // =====================================================
    // PAGINACIÓN
    // =====================================================

    readonly usuariosPorPagina = 8;

    paginaActual = signal(1);

    visibles = computed<UsuarioFila[]>(() => {

        const texto = this.normalizar(this.busquedaAplicada());
        const rol = this.rolAplicado();

        return this.usuarios().filter(usuario => {

            if (rol && usuario.rol !== rol) {
                return false;
            }

            if (!texto) {
                return true;
            }

            return this.normalizar(
                `${usuario.nombre} ${usuario.apellidos} ${usuario.usuario}`
            ).includes(texto);
        });
    });

    totalPaginas = computed(() => {

        return Math.max(
            1,
            Math.ceil(this.visibles().length / this.usuariosPorPagina)
        );
    });

    usuariosPaginados = computed(() => {

        const inicio = (this.paginaActual() - 1) * this.usuariosPorPagina;
        const fin = inicio + this.usuariosPorPagina;

        return this.visibles().slice(inicio, fin);
    });

    numerosPaginas = computed(() => {

        return Array.from(
            { length: this.totalPaginas() },
            (_, indice) => indice + 1
        );
    });

    rangoDesde = computed(() => {

        if (this.visibles().length === 0) {
            return 0;
        }

        return (this.paginaActual() - 1) * this.usuariosPorPagina + 1;
    });

    rangoHasta = computed(() => {

        return Math.min(
            this.paginaActual() * this.usuariosPorPagina,
            this.visibles().length
        );
    });

    // =====================================================
    // ELIMINACIÓN
    // =====================================================

    usuarioAEliminar = signal<UsuarioFila | null>(null);
    eliminando = signal(false);
    errorEliminar = signal('');

    // =====================================================
    // INICIALIZACIÓN
    // =====================================================

    ngOnInit(): void {

        const aviso = (history.state as { mensaje?: string } | null)?.mensaje;

        if (aviso) {
            this.avisarExito(aviso);
        }

        this.cargarUsuarios();
    }

    // =====================================================
    // AUTENTICACIÓN
    // =====================================================

    private opciones(): { headers?: HttpHeaders } {

        const token = this.authService.obtenerToken();

        return token
            ? {
                headers: new HttpHeaders({
                    Authorization: `Bearer ${token}`
                })
            }
            : {};
    }

    // =====================================================
    // MANEJO DE ERRORES
    // =====================================================

    private mensajeError(error: unknown, porDefecto: string): string {

        if (error instanceof HttpErrorResponse) {

            if (error.status === 0) {
                return 'No se pudo conectar con el servidor. Comprueba que el backend esté funcionando.';
            }

            const mensaje = error.error?.message;

            if (typeof mensaje === 'string' && mensaje.trim() !== '') {
                return mensaje;
            }
        }

        return porDefecto;
    }

    // =====================================================
    // CARGAR USUARIOS
    // =====================================================

    cargarUsuarios(mostrarCarga = true): void {

        if (mostrarCarga) {
            this.cargando.set(true);
        }

        this.error.set('');

        this.http
            .get<UsuariosResponse | UsuarioFila[]>(
                this.usuariosUrl,
                this.opciones()
            )
            .subscribe({

                next: respuesta => {

                    let lista: UsuarioFila[] = [];

                    if (Array.isArray(respuesta)) {

                        lista = respuesta;

                    } else if (Array.isArray(respuesta.usuarios)) {

                        lista = respuesta.usuarios;

                    } else if (Array.isArray(respuesta.data)) {

                        lista = respuesta.data;
                    }

                    this.usuarios.set(
                        [...lista].sort(
                            (a, b) => b.id_usuario - a.id_usuario
                        )
                    );

                    this.paginaActual.set(1);
                    this.cargando.set(false);
                },

                error: (error: unknown) => {

                    console.error(
                        'Error al cargar los usuarios:',
                        error
                    );

                    this.error.set(
                        this.mensajeError(
                            error,
                            'No fue posible cargar los usuarios.'
                        )
                    );

                    this.cargando.set(false);
                }
            });
    }

    // =====================================================
    // BÚSQUEDA Y FILTROS
    // =====================================================

    escribirBusqueda(evento: Event): void {

        const valor = (evento.target as HTMLInputElement).value;

        this.textoBusqueda.set(valor);
    }

    buscar(evento?: Event): void {

        evento?.preventDefault();

        this.busquedaAplicada.set(this.textoBusqueda());
        this.rolAplicado.set(this.rolSeleccionado());

        this.paginaActual.set(1);
    }

    seleccionarRol(rol: FiltroRol): void {

        this.rolSeleccionado.set(rol);
        this.rolAplicado.set(rol);

        this.paginaActual.set(1);
    }

    // =====================================================
    // PAGINACIÓN
    // =====================================================

    irAPagina(pagina: number): void {

        if (
            pagina < 1 ||
            pagina > this.totalPaginas() ||
            pagina === this.paginaActual()
        ) {
            return;
        }

        this.paginaActual.set(pagina);
    }

    paginaAnterior(): void {

        if (this.paginaActual() > 1) {
            this.paginaActual.update(pagina => pagina - 1);
        }
    }

    paginaSiguiente(): void {

        if (this.paginaActual() < this.totalPaginas()) {
            this.paginaActual.update(pagina => pagina + 1);
        }
    }

    private ajustarPagina(): void {

        if (this.paginaActual() > this.totalPaginas()) {
            this.paginaActual.set(this.totalPaginas());
        }
    }

    // =====================================================
    // PROTECCIÓN DE LA CUENTA PROPIA
    // =====================================================

    esMiCuenta(usuario: UsuarioFila): boolean {

        return usuario.id_usuario === this.miId;
    }

    // =====================================================
    // ELIMINAR USUARIOS
    // =====================================================

    pedirEliminar(usuario: UsuarioFila): void {

        if (this.esMiCuenta(usuario)) {
            return;
        }

        this.errorEliminar.set('');
        this.usuarioAEliminar.set(usuario);
    }

    cancelarEliminar(): void {

        if (this.eliminando()) {
            return;
        }

        this.usuarioAEliminar.set(null);
    }

    confirmarEliminar(): void {

        const usuario = this.usuarioAEliminar();

        if (!usuario || this.eliminando()) {
            return;
        }

        this.eliminando.set(true);
        this.errorEliminar.set('');

        this.http
            .delete<{ message?: string }>(
                `${this.usuariosUrl}/${usuario.id_usuario}`,
                this.opciones()
            )
            .pipe(
                finalize(() => this.eliminando.set(false))
            )
            .subscribe({

                next: respuesta => {

                    this.usuarios.update(lista =>
                        lista.filter(
                            item => item.id_usuario !== usuario.id_usuario
                        )
                    );

                    this.ajustarPagina();

                    this.usuarioAEliminar.set(null);

                    this.avisarExito(
                        respuesta.message ??
                        'Usuario eliminado correctamente'
                    );
                },

                error: (error: unknown) => {

                    let texto = this.mensajeError(
                        error,
                        'No fue posible eliminar el usuario.'
                    );

                    if (
                        error instanceof HttpErrorResponse &&
                        error.status === 409
                    ) {
                        texto += ' Este usuario tiene compras o solicitudes registradas.';
                    }

                    this.errorEliminar.set(texto);
                }
            });
    }

    // =====================================================
    // MENSAJES
    // =====================================================

    private avisarExito(texto: string): void {

        this.mensaje.set(texto);

        setTimeout(() => {

            if (this.mensaje() === texto) {
                this.mensaje.set('');
            }

        }, 4000);
    }

    // =====================================================
    // FORMATO DE DATOS
    // =====================================================

    nombreCompleto(usuario: UsuarioFila): string {

        return `${usuario.nombre} ${usuario.apellidos}`
            .replace(/\s+/g, ' ')
            .trim();
    }

    etiquetaRol(rol: Rol): string {

        switch (rol) {
            case 'administrador':
                return 'Administrador';

            case 'trabajador':
                return 'Trabajador';

            default:
                return 'Cliente';
        }
    }

    private valor(texto: string | null | undefined): string {

        const limpio = (texto ?? '').toString().trim();

        return limpio === '' ? '—' : limpio;
    }

    private dinero(valor: number | string | null | undefined): string {

        if (valor === null || valor === undefined || valor === '') {
            return '—';
        }

        return `$${new Intl.NumberFormat('en-US', {
            minimumFractionDigits: 2,
            maximumFractionDigits: 2
        }).format(Number(valor) || 0)}`;
    }

    // =====================================================
    // DETALLES SEGÚN EL ROL
    // =====================================================

    private detalles(
        usuario: UsuarioFila
    ): { etiqueta: string; valor: string }[] {

        if (usuario.rol === 'cliente') {

            return [
                {
                    etiqueta: 'CI',
                    valor: this.valor(usuario.cliente?.ci)
                },
                {
                    etiqueta: 'Dirección',
                    valor: this.valor(usuario.cliente?.direccion)
                }
            ];
        }

        if (usuario.rol === 'trabajador') {

            const especialidad =
                usuario.trabajador?.especialidad ?? '';

            return [
                {
                    etiqueta: 'Especialidad',
                    valor: ESPECIALIDADES[especialidad] ??
                        this.valor(especialidad)
                },
                {
                    etiqueta: 'Salario mensual',
                    valor: this.dinero(
                        usuario.trabajador?.salario_mensual
                    )
                },
                {
                    etiqueta: 'Salario final',
                    valor: this.dinero(
                        usuario.trabajador?.salario_final
                    )
                }
            ];
        }

        return [
            {
                etiqueta: 'Acceso',
                valor: 'Total'
            }
        ];
    }

    // =====================================================
    // VER DETALLE
    // =====================================================

    usuarioVisto = signal<UsuarioFila | null>(null);

    verDetalle(usuario: UsuarioFila): void {
        this.usuarioVisto.set(usuario);
    }

    cerrarDetalle(): void {
        this.usuarioVisto.set(null);
    }

    seccionesDetalle(usuario: UsuarioFila): SeccionDetalle[] {

        const titulos: Record<Rol, string> = {
            administrador: 'Permisos',
            trabajador: 'Información laboral',
            cliente: 'Información del cliente'
        };

        return [
            {
                titulo: 'Cuenta',
                campos: [
                    { etiqueta: 'Nombre', valor: this.valor(usuario.nombre) },
                    { etiqueta: 'Apellidos', valor: this.valor(usuario.apellidos) },
                    { etiqueta: 'Usuario', valor: this.valor(usuario.usuario) },
                    { etiqueta: 'Teléfono', valor: this.valor(usuario.telefono) },
                    { etiqueta: 'Rol', valor: this.etiquetaRol(usuario.rol) }
                ]
            },
            {
                titulo: titulos[usuario.rol],
                campos: this.detalles(usuario)
            }
        ];
    }

    // =====================================================
    // NORMALIZAR TEXTO
    // =====================================================

    private normalizar(texto: string): string {

        return texto
            .toLowerCase()
            .normalize('NFD')
            .replace(/[\u0300-\u036f]/g, '')
            .trim();
    }
}
