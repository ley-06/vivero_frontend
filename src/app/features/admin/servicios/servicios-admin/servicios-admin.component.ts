
import { Component, OnInit, computed, inject, signal } from '@angular/core';
import {
    HttpClient,
    HttpErrorResponse,
    HttpHeaders
} from '@angular/common/http';
import { Router } from '@angular/router';

import { environment } from '../../../../../environments/environment';
import { AuthService } from '../../../../core/auth/auth.service';
import { IconoComponent } from '../../../../shared/icono/icono.component';
import {
    SeccionDetalle,
    VentanaDetalleComponent
} from '../../../../shared/ventana-detalle/ventana-detalle.component';

type TipoServicio =
    | 'poda'
    | 'mantenimiento'
    | 'siembra'
    | 'diseno'
    | 'entrega';

type FiltroTipo = '' | TipoServicio;

interface Servicio {
    id_servicio: number;
    tipo: TipoServicio;
    nombre: string;
    costo: number | string;
    descripcion: string | null;
    activo: boolean;
}

interface ServiciosResponse {
    status?: string;
    message?: string;
    total?: number;
    servicios?: Servicio[];
    data?: Servicio[];
}

interface ServicioResponse {
    status?: string;
    message?: string;
    servicio?: Servicio;
}

@Component({
    selector: 'app-servicios-admin',
    standalone: true,
    imports: [IconoComponent, VentanaDetalleComponent],
    templateUrl: './servicios-admin.component.html',
    styleUrl: './servicios-admin.component.css'
})
export class ServiciosAdminComponent implements OnInit {

    private readonly http = inject(HttpClient);
    private readonly authService = inject(AuthService);
    private readonly router = inject(Router);

    private readonly serviciosUrl = `${environment.apiUrl}/servicios`;

    readonly serviciosPorPagina = 8;

    servicios = signal<Servicio[]>([]);
    cargando = signal(true);
    error = signal('');
    mensaje = signal('');
    errorAccion = signal('');

    textoBusqueda = signal('');
    tipoSeleccionado = signal<FiltroTipo>('');

    busquedaAplicada = signal('');
    tipoAplicado = signal<FiltroTipo>('');

    paginaActual = signal(1);
    procesando = signal<number[]>([]);

    servicioAEliminar = signal<Servicio | null>(null);
    eliminando = signal(false);
    errorEliminar = signal('');

    visibles = computed(() => {
        const busqueda = this.normalizar(this.busquedaAplicada());
        const tipo = this.tipoAplicado();

        return this.servicios().filter(servicio => {
            const coincideTipo =
                !tipo || this.normalizarTipo(servicio.tipo) === tipo;

            const coincideBusqueda =
                !busqueda ||
                this.normalizar(this.nombreSinSeed(servicio.nombre))
                    .includes(busqueda) ||
                this.normalizar(servicio.descripcion ?? '')
                    .includes(busqueda) ||
                this.normalizar(this.etiquetaTipo(servicio.tipo))
                    .includes(busqueda);

            return coincideTipo && coincideBusqueda;
        });
    });

    totalPaginas = computed(() =>
        Math.max(
            1,
            Math.ceil(this.visibles().length / this.serviciosPorPagina)
        )
    );

    serviciosPaginados = computed(() => {
        const inicio =
            (this.paginaActual() - 1) * this.serviciosPorPagina;

        return this.visibles().slice(
            inicio,
            inicio + this.serviciosPorPagina
        );
    });

    numerosPaginas = computed(() => [this.paginaActual()]);

    rangoDesde = computed(() =>
        this.visibles().length === 0
            ? 0
            : (this.paginaActual() - 1) * this.serviciosPorPagina + 1
    );

    rangoHasta = computed(() =>
        Math.min(
            this.paginaActual() * this.serviciosPorPagina,
            this.visibles().length
        )
    );

    servicioVisto = signal<Servicio | null>(null);

    ngOnInit(): void {
        const aviso = (history.state as { mensaje?: string } | null)?.mensaje;

        if (aviso) {
            this.avisarExito(aviso);
        }

        this.cargarServicios();
    }

    verDetalle(servicio: Servicio): void {
        this.servicioVisto.set(servicio);
    }

    cerrarDetalle(): void {
        this.servicioVisto.set(null);
    }

    seccionesDetalle(servicio: Servicio): SeccionDetalle[] {
        return [
            {
                titulo: 'Información del servicio',
                campos: [
                    { etiqueta: 'Tipo', valor: this.etiquetaTipo(servicio.tipo) },
                    { etiqueta: 'Costo', valor: this.formatearCosto(servicio.costo) },
                    { etiqueta: 'Estado', valor: servicio.activo ? 'Activo' : 'Inactivo' },
                    { etiqueta: 'Descripción', valor: servicio.descripcion?.trim() || '—', ancho: true }
                ]
            }
        ];
    }

    private obtenerHeaders(): HttpHeaders {
        const token = this.authService.obtenerToken();

        let headers = new HttpHeaders();

        if (token) {
            headers = headers.set('Authorization', `Bearer ${token}`);
        }

        return headers;
    }

    private mensajeError(error: HttpErrorResponse): string {
        if (error.status === 0) {
            return 'No se pudo conectar con el servidor.';
        }

        return error.error?.message ||
            error.error?.mensaje ||
            'Ha ocurrido un error al procesar la solicitud.';
    }

    cargarServicios(mostrarCarga = true): void {
        if (mostrarCarga) {
            this.cargando.set(true);
        }

        this.error.set('');

        this.http.get<ServiciosResponse | Servicio[]>(
            this.serviciosUrl,
            { headers: this.obtenerHeaders() }
        ).subscribe({
            next: respuesta => {
                let lista: Servicio[] = [];

                if (Array.isArray(respuesta)) {
                    lista = respuesta;
                } else {
                    lista = respuesta.servicios ?? respuesta.data ?? [];
                }

                this.servicios.set(
                    [...lista].sort(
                        (a, b) => b.id_servicio - a.id_servicio
                    )
                );

                this.paginaActual.set(1);
                this.cargando.set(false);
            },
            error: error => {
                this.error.set(this.mensajeError(error));
                this.cargando.set(false);
            }
        });
    }

    escribirBusqueda(evento: Event): void {
        const input = evento.target as HTMLInputElement;
        this.textoBusqueda.set(input.value);
    }

    buscar(evento?: Event): void {
        evento?.preventDefault();

        this.busquedaAplicada.set(this.textoBusqueda().trim());
        this.tipoAplicado.set(this.tipoSeleccionado());
        this.paginaActual.set(1);
    }

    seleccionarTipo(tipo: FiltroTipo): void {
        this.tipoSeleccionado.set(tipo);
        this.tipoAplicado.set(tipo);
        this.paginaActual.set(1);
    }

    limpiarFiltros(): void {
        this.textoBusqueda.set('');
        this.tipoSeleccionado.set('');
        this.busquedaAplicada.set('');
        this.tipoAplicado.set('');
        this.paginaActual.set(1);
    }

    abrirNuevo(): void {
        this.router.navigate(['/admin/servicios/nuevo']);
    }

    abrirEditar(servicio: Servicio): void {
        this.router.navigate([
            '/admin/servicios/editar',
            servicio.id_servicio
        ]);
    }

    irAPagina(pagina: number): void {
        if (
            pagina >= 1 &&
            pagina <= this.totalPaginas() &&
            pagina !== this.paginaActual()
        ) {
            this.paginaActual.set(pagina);
        }
    }

    paginaAnterior(): void {
        this.irAPagina(this.paginaActual() - 1);
    }

    paginaSiguiente(): void {
        this.irAPagina(this.paginaActual() + 1);
    }

    estaProcesando(id: number): boolean {
        return this.procesando().includes(id);
    }

    alternarEstado(servicio: Servicio): void {
        if (this.estaProcesando(servicio.id_servicio)) {
            return;
        }

        this.errorAccion.set('');

        const nuevoEstado = !servicio.activo;

        this.procesando.update(ids => [
            ...ids,
            servicio.id_servicio
        ]);

        this.http.put<ServicioResponse>(
            `${this.serviciosUrl}/${servicio.id_servicio}`,
            { activo: nuevoEstado },
            { headers: this.obtenerHeaders() }
        ).subscribe({
            next: respuesta => {
                const actualizado = respuesta?.servicio;

                this.servicios.update(lista =>
                    lista.map(item =>
                        item.id_servicio === servicio.id_servicio
                            ? actualizado ?? {
                                ...item,
                                activo: nuevoEstado
                            }
                            : item
                    )
                );

                this.procesando.update(ids =>
                    ids.filter(id => id !== servicio.id_servicio)
                );

                this.avisarExito(
                    `Servicio ${nuevoEstado ? 'activado' : 'desactivado'} correctamente.`
                );
            },
            error: error => {
                this.errorAccion.set(this.mensajeError(error));

                this.procesando.update(ids =>
                    ids.filter(id => id !== servicio.id_servicio)
                );
            }
        });
    }

    pedirEliminar(servicio: Servicio): void {
        this.servicioAEliminar.set(servicio);
        this.errorEliminar.set('');
    }

    cancelarEliminar(): void {
        if (this.eliminando()) {
            return;
        }

        this.servicioAEliminar.set(null);
        this.errorEliminar.set('');
    }

    confirmarEliminar(): void {
        const servicio = this.servicioAEliminar();

        if (!servicio || this.eliminando()) {
            return;
        }

        this.eliminando.set(true);
        this.errorEliminar.set('');

        this.http.delete(
            `${this.serviciosUrl}/${servicio.id_servicio}`,
            { headers: this.obtenerHeaders() }
        ).subscribe({
            next: () => {
                this.servicios.update(lista =>
                    lista.filter(
                        item => item.id_servicio !== servicio.id_servicio
                    )
                );

                this.servicioAEliminar.set(null);
                this.eliminando.set(false);

                this.ajustarPagina();
                this.avisarExito('Servicio eliminado correctamente.');
            },
            error: error => {
                this.errorEliminar.set(this.mensajeError(error));
                this.eliminando.set(false);
            }
        });
    }

    private ajustarPagina(): void {
        if (this.paginaActual() > this.totalPaginas()) {
            this.paginaActual.set(this.totalPaginas());
        }
    }

    etiquetaTipo(tipo: TipoServicio): string {
        const etiquetas: Record<TipoServicio, string> = {
            poda: 'Poda',
            mantenimiento: 'Mantenimiento',
            siembra: 'Siembra',
            diseno: 'Diseño',
            entrega: 'Entrega'
        };

        return etiquetas[tipo] ?? tipo;
    }

    normalizarTipo(tipo: string | null | undefined): TipoServicio | '' {
        const valor = this.normalizar(tipo ?? '');

        const equivalencias: Record<string, TipoServicio> = {
            poda: 'poda',
            mantenimiento: 'mantenimiento',
            siembra: 'siembra',
            diseno: 'diseno',
            diseño: 'diseno',
            entrega: 'entrega',
            jardineria: 'mantenimiento'
        };

        return equivalencias[valor] ?? '';
    }

    nombreSinSeed(nombre: string | null | undefined): string {
        if (!nombre) {
            return '';
        }

        return nombre
            .replace(/^\s*\[?\s*seed\s*\]?\s*[-:–—|]?\s*/i, '')
            .trim();
    }

    formatearCosto(costo: number | string): string {
        const valor = Number(costo);

        if (!Number.isFinite(valor)) {
            return '—';
        }

        return new Intl.NumberFormat('es-CU', {
            style: 'currency',
            currency: 'CUP',
            minimumFractionDigits: 2,
            maximumFractionDigits: 2
        }).format(valor);
    }

    descripcionCorta(
        descripcion: string | null,
        limite = 45
    ): string {
        const texto = descripcion?.trim();

        if (!texto) {
            return '—';
        }

        if (texto.length <= limite) {
            return texto;
        }

        return `${texto.substring(0, limite).trim()}…`;
    }

    private normalizar(valor: string): string {
        return valor
            .toLowerCase()
            .normalize('NFD')
            .replace(/[\u0300-\u036f]/g, '')
            .trim();
    }

    private avisarExito(texto: string): void {
        this.mensaje.set(texto);

        setTimeout(() => {
            if (this.mensaje() === texto) {
                this.mensaje.set('');
            }
        }, 4000);
    }
}
