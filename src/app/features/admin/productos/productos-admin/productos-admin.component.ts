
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

type TipoProducto = 'planta' | 'accesorio';
type FiltroTipo = '' | TipoProducto;

interface PlantaDetalle {
    ubicacion?: string | null;
    suelo?: string | null;
    riego?: string | null;
    area?: string | null;
    proposito?: string | null;
}

interface AccesorioDetalle {
    tamano?: string | null;
}

interface ProductoAdmin {
    id_producto: number;
    tipo: TipoProducto;
    nombre: string;
    descripcion: string | null;
    precio: number | string;
    imagen: string | null;
    imagen_url?: string | null;
    activo: boolean;
    planta?: PlantaDetalle | null;
    accesorio?: AccesorioDetalle | null;
}

interface ProductosResponse {
    total?: number;
    productos?: ProductoAdmin[];
    data?: ProductoAdmin[];
}

interface ProductoResponse {
    message?: string;
    producto?: ProductoAdmin;
}

@Component({
    selector: 'app-productos-admin',
    standalone: true,
    imports: [IconoComponent, VentanaDetalleComponent],
    templateUrl: './productos-admin.component.html',
    styleUrl: './productos-admin.component.css'
})
export class ProductosAdminComponent implements OnInit {

    private readonly http = inject(HttpClient);
    private readonly authService = inject(AuthService);
    private readonly router = inject(Router);

    private readonly apiUrl = environment.apiUrl;
    private readonly productosUrl = `${this.apiUrl}/productos`;

    // =====================================================
    // ESTADO DE LA LISTA
    // =====================================================

    productos = signal<ProductoAdmin[]>([]);
    cargando = signal(true);
    error = signal('');

    mensaje = signal('');
    errorAccion = signal('');

    textoBusqueda = signal('');
    tipoSeleccionado = signal<FiltroTipo>('');

    busquedaAplicada = signal('');
    tipoAplicado = signal<FiltroTipo>('');

    procesando = signal<number[]>([]);

    // =====================================================
    // PAGINACIÓN
    // =====================================================

    readonly productosPorPagina = 8;

    paginaActual = signal(1);

    // Total de páginas según los productos filtrados.
    totalPaginas = computed(() => {
        return Math.max(
            1,
            Math.ceil(this.visibles().length / this.productosPorPagina)
        );
    });

    // Productos correspondientes a la página actual.
    productosPaginados = computed(() => {

        const inicio = (this.paginaActual() - 1) * this.productosPorPagina;
        const fin = inicio + this.productosPorPagina;

        return this.visibles().slice(inicio, fin);
    });

    // Números de páginas disponibles.
    numerosPaginas = computed(() => {
        return Array.from(
            { length: this.totalPaginas() },
            (_, indice) => indice + 1
        );
    });

    // Primer producto mostrado.
    rangoDesde = computed(() => {

        if (this.visibles().length === 0) {
            return 0;
        }

        return (this.paginaActual() - 1) * this.productosPorPagina + 1;
    });

    // Último producto mostrado.
    rangoHasta = computed(() => {

        return Math.min(
            this.paginaActual() * this.productosPorPagina,
            this.visibles().length
        );
    });

    // =====================================================
    // PRODUCTOS FILTRADOS
    // =====================================================

    visibles = computed<ProductoAdmin[]>(() => {

        const texto = this.normalizar(this.busquedaAplicada());
        const tipo = this.tipoAplicado();

        return this.productos().filter(producto =>
            (!tipo || producto.tipo === tipo) &&
            (!texto || this.normalizar(producto.nombre ?? '').includes(texto))
        );
    });

    // =====================================================
    // ESTADO DE ELIMINACIÓN
    // =====================================================

    productoAEliminar = signal<ProductoAdmin | null>(null);
    eliminando = signal(false);
    errorEliminar = signal('');

    // =====================================================
    // INICIALIZACIÓN
    // =====================================================

    ngOnInit(): void {
        this.cargarProductos();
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
    // CARGAR PRODUCTOS
    // =====================================================

    cargarProductos(mostrarCarga = true): void {

        if (mostrarCarga) {
            this.cargando.set(true);
        }

        this.error.set('');

        this.http
            .get<ProductosResponse | ProductoAdmin[]>(
                this.productosUrl,
                this.opciones()
            )
            .subscribe({

                next: respuesta => {

                    let lista: ProductoAdmin[] = [];

                    if (Array.isArray(respuesta)) {

                        lista = respuesta;

                    } else if (Array.isArray(respuesta.productos)) {

                        lista = respuesta.productos;

                    } else if (Array.isArray(respuesta.data)) {

                        lista = respuesta.data;
                    }

                    this.productos.set(
                        [...lista].sort(
                            (a, b) => b.id_producto - a.id_producto
                        )
                    );

                    // Al cargar nuevamente, comenzar desde la primera página.
                    this.paginaActual.set(1);

                    this.cargando.set(false);
                },

                error: (error: unknown) => {

                    console.error(
                        'Error al cargar los productos:',
                        error
                    );

                    this.error.set(
                        this.mensajeError(
                            error,
                            'No fue posible cargar los productos.'
                        )
                    );

                    this.cargando.set(false);
                }
            });
    }

    // =====================================================
    // NAVEGACIÓN AL FORMULARIO
    // =====================================================

    abrirNuevo(): void {
        this.router.navigate(['/admin/productos/nuevo']);
    }

    abrirEditar(producto: ProductoAdmin): void {

        this.router.navigate([
            '/admin/productos/editar',
            producto.id_producto
        ]);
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
        this.tipoAplicado.set(this.tipoSeleccionado());

        // Volver a la primera página al realizar una búsqueda.
        this.paginaActual.set(1);
    }

    seleccionarTipo(tipo: FiltroTipo): void {

        this.tipoSeleccionado.set(tipo);
        this.tipoAplicado.set(tipo);

        // Volver a la primera página al cambiar de categoría.
        this.paginaActual.set(1);
    }

    // =====================================================
    // MÉTODOS DE PAGINACIÓN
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

    // Ajustar la página si se eliminan productos y deja de existir.
    private ajustarPagina(): void {

        if (this.paginaActual() > this.totalPaginas()) {
            this.paginaActual.set(this.totalPaginas());
        }
    }

    // =====================================================
    // ACTIVAR / DESACTIVAR PRODUCTOS
    // =====================================================

    estaProcesando(id: number): boolean {
        return this.procesando().includes(id);
    }

    alternarEstado(producto: ProductoAdmin): void {

        if (this.estaProcesando(producto.id_producto)) {
            return;
        }

        this.errorAccion.set('');

        this.procesando.update(lista => [
            ...lista,
            producto.id_producto
        ]);

        this.http
            .put<ProductoResponse>(
                `${this.productosUrl}/${producto.id_producto}`,
                { activo: !producto.activo },
                this.opciones()
            )
            .subscribe({

                next: respuesta => {

                    const actualizado = respuesta.producto;

                    if (actualizado) {

                        this.productos.update(lista =>
                            lista.map(item =>
                                item.id_producto === actualizado.id_producto
                                    ? actualizado
                                    : item
                            )
                        );

                    } else {

                        this.cargarProductos(false);
                    }

                    this.procesando.update(lista =>
                        lista.filter(id => id !== producto.id_producto)
                    );
                },

                error: (error: unknown) => {

                    this.errorAccion.set(
                        this.mensajeError(
                            error,
                            'No se pudo cambiar el estado del producto.'
                        )
                    );

                    this.procesando.update(lista =>
                        lista.filter(id => id !== producto.id_producto)
                    );
                }
            });
    }

    // =====================================================
    // ELIMINAR PRODUCTOS
    // =====================================================

    pedirEliminar(producto: ProductoAdmin): void {

        this.errorEliminar.set('');
        this.productoAEliminar.set(producto);
    }

    cancelarEliminar(): void {

        if (this.eliminando()) {
            return;
        }

        this.productoAEliminar.set(null);
    }

    confirmarEliminar(): void {

        const producto = this.productoAEliminar();

        if (!producto || this.eliminando()) {
            return;
        }

        this.eliminando.set(true);
        this.errorEliminar.set('');

        this.http
            .delete<{ message?: string }>(
                `${this.productosUrl}/${producto.id_producto}`,
                this.opciones()
            )
            .subscribe({

                next: respuesta => {

                    // Eliminar el producto de la lista local.
                    this.productos.update(lista =>
                        lista.filter(
                            item => item.id_producto !== producto.id_producto
                        )
                    );

                    // Corregir la página si ya no tiene productos.
                    this.ajustarPagina();

                    this.productoAEliminar.set(null);
                    this.eliminando.set(false);

                    this.avisarExito(
                        respuesta.message ??
                        'Producto eliminado correctamente'
                    );
                },

                error: (error: unknown) => {

                    let texto = this.mensajeError(
                        error,
                        'No fue posible eliminar el producto.'
                    );

                    if (
                        error instanceof HttpErrorResponse &&
                        error.status === 409
                    ) {
                        texto += ' Puedes desactivarlo con el interruptor para que deje de mostrarse.';
                    }

                    this.errorEliminar.set(texto);
                    this.eliminando.set(false);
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
    // IMÁGENES
    // =====================================================

    obtenerImagen(producto: ProductoAdmin): string | null {

        const imagen = producto.imagen_url || producto.imagen;

        if (!imagen) {
            return null;
        }

        if (
            imagen.startsWith('http://') ||
            imagen.startsWith('https://')
        ) {
            return imagen;
        }

        const servidor = this.apiUrl.replace(/\/api\/?$/, '');
        const ruta = imagen.startsWith('/') ? imagen : `/${imagen}`;

        return `${servidor}${ruta}`;
    }

    // =====================================================
    // FORMATO
    // =====================================================

    limpiarNombre(nombre: string | null | undefined): string {

        if (!nombre) {
            return '';
        }

        return nombre
            .replace(/^\[Seed\]\s*/i, '')
            .replace(/^Seed\s*/i, '')
            .trim();
    }

    formatearPrecio(precio: number | string): string {

        return new Intl.NumberFormat('en-US', {
            minimumFractionDigits: 2,
            maximumFractionDigits: 2
        }).format(Number(precio) || 0);
    }

    private valor(texto: string | null | undefined): string {

        const limpio = (texto ?? '').toString().trim();

        return limpio === '' ? '—' : limpio;
    }

    private detalles(
        producto: ProductoAdmin
    ): { etiqueta: string; valor: string }[] {

        if (producto.tipo === 'accesorio') {
            return [
                { etiqueta: 'Tamaño', valor: this.valor(producto.accesorio?.tamano) }
            ];
        }

        return [
            { etiqueta: 'Ubicación', valor: this.valor(producto.planta?.ubicacion) },
            { etiqueta: 'Suelo', valor: this.valor(producto.planta?.suelo) },
            { etiqueta: 'Riego', valor: this.valor(producto.planta?.riego) },
            { etiqueta: 'Área', valor: this.valor(producto.planta?.area) },
            { etiqueta: 'Propósito', valor: this.valor(producto.planta?.proposito) }
        ];
    }

    // =====================================================
    // VER DETALLE
    // =====================================================

    productoVisto = signal<ProductoAdmin | null>(null);

    verDetalle(producto: ProductoAdmin): void {
        this.productoVisto.set(producto);
    }

    cerrarDetalle(): void {
        this.productoVisto.set(null);
    }

    seccionesDetalle(producto: ProductoAdmin): SeccionDetalle[] {
        return [
            {
                titulo: 'Información general',
                campos: [
                    { etiqueta: 'Precio', valor: `$${this.formatearPrecio(producto.precio)}` },
                    { etiqueta: 'Estado', valor: producto.activo ? 'Activo' : 'Inactivo' },
                    { etiqueta: 'Descripción', valor: this.valor(producto.descripcion), ancho: true }
                ]
            },
            {
                titulo: producto.tipo === 'planta' ? 'Cuidados de la planta' : 'Detalles del accesorio',
                campos: this.detalles(producto)
            }
        ];
    }

    // =====================================================
    // NORMALIZAR TEXTO PARA BÚSQUEDAS
    // =====================================================

    private normalizar(texto: string): string {

        return texto
            .toLowerCase()
            .normalize('NFD')
            .replace(/[\u0300-\u036f]/g, '')
            .trim();
    }
}
