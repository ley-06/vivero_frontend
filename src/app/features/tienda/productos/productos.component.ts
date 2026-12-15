
import { CommonModule } from '@angular/common';
import { Component, OnInit, inject } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { HttpClient, HttpErrorResponse } from '@angular/common/http';
import { RouterLink } from '@angular/router';

import { environment } from '../../../../environments/environment';
import { AuthService } from '../../../core/auth/auth.service';
import { IconoComponent } from '../../../shared/icono/icono.component';
import { errorAgenda } from '../../../shared/agenda/agenda';
import { SelectorAgendaComponent } from '../../../shared/agenda/selector-agenda.component';

interface Producto {
    id_producto: number;
    tipo: 'planta' | 'accesorio';
    nombre: string;
    descripcion: string;
    precio: number;
    imagen: string | null;
    imagen_url?: string | null;
    activo: boolean;
}

interface ProductosResponse {
    status?: string;
    total?: number;
    productos?: Producto[];
    data?: Producto[];
}

interface ServicioEntrega {
    id_servicio: number;
    nombre: string;
    costo: number;
    activo?: boolean;
    tipo?: string;
}

interface ServiciosResponse {
    total?: number;
    servicios?: ServicioEntrega[];
    data?: ServicioEntrega[];
}

interface ProductoCarrito {
    id: number;
    nombre: string;
    precio: number;
    cantidad: number;
}

interface UsuarioGuardado {
    id_usuario: number;
    nombre?: string;
    apellidos?: string;
    rol?: string;
    telefono?: string | null;
    cliente?: {
        ci?: string | null;
        direccion?: string | null;
    } | null;
}

interface CompraResponse {
    status?: string;
    message?: string;
    compra?: unknown;
}

type CategoriaProducto = 'todos' | 'planta' | 'accesorio';

@Component({
    selector: 'app-productos',
    standalone: true,
    imports: [
        CommonModule,
        FormsModule,
        RouterLink,
        IconoComponent,
        SelectorAgendaComponent
    ],
    templateUrl: './productos.component.html',
    styleUrls: [
        './productos.component.css',
        '../../../shared/panel-lateral/panel-lateral.css'
    ]
})
export class ProductosComponent implements OnInit {

    private readonly http = inject(HttpClient);
    private readonly authService = inject(AuthService);

    private readonly apiUrl = environment.apiUrl;
    private readonly productosUrl = `${this.apiUrl}/productos`;
    private readonly serviciosUrl = `${this.apiUrl}/servicios`;
    private readonly comprasUrl = `${this.apiUrl}/compras`;

    private readonly claveCarrito = 'floralab_carrito';
    private readonly claveEntrega = 'floralab_entrega';

    productos: Producto[] = [];
    productosFiltrados: Producto[] = [];

    categoriaSeleccionada: CategoriaProducto = 'todos';
    textoBusqueda = '';

    cargando = false;
    error = '';

    totalProductos = 0;
    totalPlantas = 0;
    totalAccesorios = 0;

    carrito: ProductoCarrito[] = [];
    carritoAbierto = false;

    serviciosEntrega: ServicioEntrega[] = [];
    cargandoServicios = false;

    // La entrega siempre comienza desactivada.
    entregaActiva = false;

    fechaEntrega = '';
    idServicioEntrega = '';

    destinatario = '';
    ciDestinatario = '';
    telefonoDestinatario = '';
    direccionEntrega = '';

    errorCarrito = '';
    comprando = false;
    mensajeCompra = '';

    ngOnInit(): void {
        // Estado inicial obligatorio.
        this.entregaActiva = false;

        this.cargarProductos();

        if (this.esCliente) {
            this.cargarCarrito();
            this.cargarDatosEntrega();
            this.cargarServiciosEntrega();
        }
    }

    // =====================================================
    // USUARIO Y ROL
    // =====================================================

    get usuarioActual(): UsuarioGuardado | null {
        return this.authService.obtenerUsuario() as unknown as UsuarioGuardado | null;
    }

    get esCliente(): boolean {
        return this.usuarioActual?.rol === 'cliente';
    }

    // =====================================================
    // PRODUCTOS Y CATÁLOGO
    // =====================================================

    cargarProductos(): void {
        this.cargando = true;
        this.error = '';

        this.http.get<ProductosResponse | Producto[]>(this.productosUrl)
            .subscribe({
                next: respuesta => {
                    let lista: Producto[] = [];

                    if (Array.isArray(respuesta)) {
                        lista = respuesta;
                    } else if (Array.isArray(respuesta.productos)) {
                        lista = respuesta.productos;
                    } else if (Array.isArray(respuesta.data)) {
                        lista = respuesta.data;
                    }

                    this.productos = lista.filter(producto =>
                        producto.activo === true ||
                        (producto.activo as unknown) === 1
                    );

                    this.productos.sort((a, b) =>
                        (a.nombre ?? '').localeCompare(
                            b.nombre ?? '',
                            'es'
                        )
                    );

                    this.totalProductos = this.productos.length;

                    this.totalPlantas = this.productos.filter(
                        producto => producto.tipo === 'planta'
                    ).length;

                    this.totalAccesorios = this.productos.filter(
                        producto => producto.tipo === 'accesorio'
                    ).length;

                    this.filtrarProductos();

                    if (this.esCliente) {
                        this.sincronizarProductosCarrito();
                    }

                    this.cargando = false;
                },
                error: (error: HttpErrorResponse) => {
                    console.error('Error al cargar productos:', error);

                    this.error =
                        error.error?.message ??
                        'No fue posible cargar los productos. Comprueba la conexión con el servidor.';

                    this.cargando = false;
                }
            });
    }

    seleccionarCategoria(categoria: CategoriaProducto): void {
        this.categoriaSeleccionada = categoria;
        this.filtrarProductos();
    }

    buscarProducto(): void {
        this.filtrarProductos();
    }

    filtrarProductos(): void {
        const busqueda = this.textoBusqueda
            .trim()
            .toLocaleLowerCase();

        this.productosFiltrados = this.productos.filter(producto => {
            const coincideCategoria =
                this.categoriaSeleccionada === 'todos' ||
                producto.tipo === this.categoriaSeleccionada;

            const nombre = (producto.nombre ?? '').toLocaleLowerCase();

            const descripcion = (
                producto.descripcion ?? ''
            ).toLocaleLowerCase();

            const coincideBusqueda =
                !busqueda ||
                nombre.includes(busqueda) ||
                descripcion.includes(busqueda);

            return coincideCategoria && coincideBusqueda;
        });
    }

    obtenerImagen(producto: Producto): string | null {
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

        const ruta = imagen.startsWith('/')
            ? imagen
            : `/${imagen}`;

        return `${servidor}${ruta}`;
    }

    obtenerCategoria(tipo: string): string {
        return tipo === 'planta' ? 'Planta' : 'Accesorio';
    }

    formatearPrecio(precio: number): string {
        return new Intl.NumberFormat('en-US', {
            minimumFractionDigits: 2,
            maximumFractionDigits: 2
        }).format(Number(precio) || 0);
    }

    reintentarCarga(): void {
        this.cargarProductos();
    }

    limpiarNombre(nombre: string | null | undefined): string {
        if (!nombre) {
            return '';
        }

        return nombre
            .replace(/^\[Seed\]\s*/i, '')
            .replace(/^Seed\s*/i, '')
            .trim();
    }

    // =====================================================
    // SERVICIOS DE ENTREGA
    // =====================================================

    cargarServiciosEntrega(): void {
        if (!this.esCliente) {
            return;
        }

        this.cargandoServicios = true;

        this.http.get<ServiciosResponse | ServicioEntrega[]>(
            `${this.serviciosUrl}?tipo=entrega&activo=true`
        ).subscribe({
            next: respuesta => {
                let lista: ServicioEntrega[] = [];

                if (Array.isArray(respuesta)) {
                    lista = respuesta;
                } else if (Array.isArray(respuesta.servicios)) {
                    lista = respuesta.servicios;
                } else if (Array.isArray(respuesta.data)) {
                    lista = respuesta.data;
                }

                this.serviciosEntrega = lista
                    .filter(servicio =>
                        servicio.activo === undefined ||
                        servicio.activo === true ||
                        (servicio.activo as unknown) === 1
                    )
                    .map(servicio => ({
                        ...servicio,
                        nombre: (servicio.nombre ?? '')
                            .replace(/^\s*Entrega\s*-\s*/i, '')
                            .trim(),
                        costo: Number(servicio.costo) || 0
                    }))
                    .sort((a, b) =>
                        a.nombre.localeCompare(b.nombre, 'es')
                    );

                this.cargandoServicios = false;
            },
            error: error => {
                console.error(
                    'Error al cargar servicios de entrega:',
                    error
                );

                this.serviciosEntrega = [];
                this.cargandoServicios = false;
            }
        });
    }

    // =====================================================
    // CARRITO
    // =====================================================

    cargarCarrito(): void {
        try {
            const guardado = sessionStorage.getItem(
                this.claveCarrito
            );

            const datos = guardado ? JSON.parse(guardado) : [];

            this.carrito = Array.isArray(datos)
                ? datos
                    .filter((item: any) =>
                        Number.isInteger(Number(item.id)) &&
                        Number(item.id) > 0 &&
                        Number.isFinite(Number(item.precio)) &&
                        Number(item.precio) >= 0 &&
                        Number.isInteger(Number(item.cantidad)) &&
                        Number(item.cantidad) >= 1 &&
                        Number(item.cantidad) <= 99
                    )
                    .map((item: any) => ({
                        id: Number(item.id),
                        nombre: String(item.nombre ?? ''),
                        precio: Number(item.precio),
                        cantidad: Number(item.cantidad)
                    }))
                : [];
        } catch {
            this.carrito = [];
        }
    }

    guardarCarrito(): void {
        try {
            sessionStorage.setItem(
                this.claveCarrito,
                JSON.stringify(this.carrito)
            );
        } catch (error) {
            console.error('No se pudo guardar el carrito:', error);
        }
    }

    sincronizarProductosCarrito(): void {
        const disponibles = new Map(
            this.productos.map(producto => [
                producto.id_producto,
                producto
            ])
        );

        this.carrito = this.carrito
            .filter(item => disponibles.has(item.id))
            .map(item => {
                const producto = disponibles.get(item.id)!;

                return {
                    ...item,
                    nombre: producto.nombre,
                    precio: Number(producto.precio) || 0
                };
            });

        this.guardarCarrito();
    }

    seleccionarProducto(producto: Producto): void {
        if (!this.esCliente) {
            return;
        }

        const indice = this.carrito.findIndex(
            item => item.id === producto.id_producto
        );

        if (indice >= 0) {
            this.carrito.splice(indice, 1);
        } else {
            this.carrito.push({
                id: producto.id_producto,
                nombre: producto.nombre,
                precio: Number(producto.precio) || 0,
                cantidad: 1
            });
        }

        this.guardarCarrito();
        this.errorCarrito = '';
        this.mensajeCompra = '';
    }

    estaSeleccionado(id: number): boolean {
        return this.carrito.some(item => item.id === id);
    }

    abrirCarrito(): void {
        if (!this.esCliente) {
            return;
        }

        this.carritoAbierto = true;
        this.errorCarrito = '';
        this.mensajeCompra = '';
    }

    cerrarCarrito(): void {
        this.carritoAbierto = false;
    }

    quitarProducto(id: number): void {
        this.carrito = this.carrito.filter(
            item => item.id !== id
        );

        this.guardarCarrito();
        this.errorCarrito = '';
    }

    cambiarCantidad(id: number, cantidad: number): void {
        const item = this.carrito.find(
            producto => producto.id === id
        );

        if (!item) {
            return;
        }

        const valor = Math.max(
            1,
            Math.min(99, Math.trunc(Number(cantidad) || 1))
        );

        item.cantidad = valor;
        this.guardarCarrito();
    }

    aumentarCantidad(item: ProductoCarrito): void {
        this.cambiarCantidad(item.id, item.cantidad + 1);
    }

    disminuirCantidad(item: ProductoCarrito): void {
        this.cambiarCantidad(item.id, item.cantidad - 1);
    }

    vaciarCarrito(): void {
        if (!this.carrito.length || this.comprando) {
            return;
        }

        if (confirm('¿Deseas vaciar todo el carrito?')) {
            this.carrito = [];
            this.guardarCarrito();
            this.errorCarrito = '';
            this.mensajeCompra = '';
        }
    }

    get cantidadTotal(): number {
        return this.carrito.reduce(
            (total, item) => total + item.cantidad,
            0
        );
    }

    get subtotal(): number {
        return this.carrito.reduce(
            (total, item) =>
                total + item.precio * item.cantidad,
            0
        );
    }

    get costoEntrega(): number {
        if (!this.entregaActiva) {
            return 0;
        }

        const servicio = this.serviciosEntrega.find(
            item =>
                String(item.id_servicio) ===
                String(this.idServicioEntrega)
        );

        return servicio
            ? Number(servicio.costo) || 0
            : 0;
    }

    get totalCompra(): number {
        return this.subtotal + this.costoEntrega;
    }

    // =====================================================
    // DATOS DE ENTREGA
    // =====================================================

    cargarDatosEntrega(): void {
        // Siempre comienza desmarcada, independientemente
        // del valor que estuviera guardado anteriormente.
        this.entregaActiva = false;

        try {
            const guardado = sessionStorage.getItem(
                this.claveEntrega
            );

            if (guardado) {
                const datos = JSON.parse(guardado);

                // No restauramos datos.entregaActiva.
                // Los demás datos sí se conservan.
                this.fechaEntrega = datos.fechaEntrega || '';
                this.idServicioEntrega =
                    datos.idServicioEntrega || '';
                this.destinatario = datos.destinatario || '';
                this.ciDestinatario = datos.ciDestinatario || '';
                this.telefonoDestinatario =
                    datos.telefonoDestinatario || '';
                this.direccionEntrega =
                    datos.direccionEntrega || '';

                return;
            }

            const usuario = this.usuarioActual;

            if (usuario) {
                this.destinatario = [
                    usuario.nombre,
                    usuario.apellidos
                ].filter(Boolean).join(' ');

                this.ciDestinatario =
                    usuario.cliente?.ci ?? '';

                this.telefonoDestinatario =
                    usuario.telefono ?? '';

                this.direccionEntrega =
                    usuario.cliente?.direccion ?? '';
            }
        } catch {
            sessionStorage.removeItem(this.claveEntrega);
        }
    }

    guardarDatosEntrega(): void {
        try {
            sessionStorage.setItem(
                this.claveEntrega,
                JSON.stringify({
                    // Se conserva el estado actual, pero no se
                    // recupera al iniciar una nueva carga.
                    entregaActiva: this.entregaActiva,
                    fechaEntrega: this.fechaEntrega,
                    idServicioEntrega: this.idServicioEntrega,
                    destinatario: this.destinatario,
                    ciDestinatario: this.ciDestinatario,
                    telefonoDestinatario: this.telefonoDestinatario,
                    direccionEntrega: this.direccionEntrega
                })
            );
        } catch (error) {
            console.error(
                'No se pudieron guardar los datos de entrega:',
                error
            );
        }
    }

    cambiarEntrega(): void {
        this.errorCarrito = '';
        this.guardarDatosEntrega();
    }

    validarEntrega(): boolean {
        if (!this.entregaActiva) {
            return true;
        }

        const nombre = this.destinatario
            .trim()
            .replace(/\s+/g, ' ');

        const direccion = this.direccionEntrega.trim();

        const problemaFecha = errorAgenda(this.fechaEntrega);

        if (problemaFecha) {
            this.errorCarrito = `Fecha de entrega: ${problemaFecha}`;
            return false;
        }

        if (
            !this.idServicioEntrega ||
            !this.serviciosEntrega.some(
                servicio =>
                    String(servicio.id_servicio) ===
                    String(this.idServicioEntrega)
            )
        ) {
            this.errorCarrito =
                'Selecciona un municipio disponible.';
            return false;
        }

        if (
            nombre.length < 2 ||
            nombre.length > 60 ||
            !/^[\p{L}]+(?:[ '\u2019-][\p{L}]+)*$/u.test(nombre)
        ) {
            this.errorCarrito =
                'Escribe correctamente el nombre y los apellidos de quien recibe.';
            return false;
        }

        if (!/^[0-9]{11}$/.test(this.ciDestinatario)) {
            this.errorCarrito =
                'El carné de identidad debe tener exactamente 11 dígitos.';
            return false;
        }

        if (!/^[0-9]{8}$/.test(this.telefonoDestinatario)) {
            this.errorCarrito =
                'El teléfono debe tener exactamente 8 dígitos.';
            return false;
        }

        if (direccion.length < 5 || direccion.length > 255) {
            this.errorCarrito =
                'Escribe una dirección válida de entre 5 y 255 caracteres.';
            return false;
        }

        return true;
    }

    // =====================================================
    // REGISTRAR COMPRA
    // =====================================================

    prepararCompra(): void {
        this.errorCarrito = '';
        this.mensajeCompra = '';

        if (!this.esCliente) {
            this.errorCarrito =
                'Debes iniciar sesión como cliente para realizar una compra.';
            return;
        }

        if (this.comprando) {
            return;
        }

        if (!this.carrito.length) {
            this.errorCarrito = 'Tu carrito está vacío.';
            return;
        }

        if (!this.validarEntrega()) {
            return;
        }

        const items = this.carrito.map(item => ({
            id_producto: item.id,
            cantidad: item.cantidad
        }));

        this.comprando = true;

        this.http.post<CompraResponse>(
            this.comprasUrl,
            {
                items,
                ...(this.entregaActiva && {
                    entrega: {
                        id_servicio: Number(this.idServicioEntrega),
                        fecha_programada: this.fechaEntrega,
                        nombre_destinatario: this.destinatario.trim().replace(/\s+/g, ' '),
                        ci_destinatario: this.ciDestinatario,
                        telefono_destinatario: this.telefonoDestinatario,
                        direccion_servicio: this.direccionEntrega.trim()
                    }
                })
            }
        ).subscribe({
            next: respuesta => {
                this.comprando = false;

                this.carrito = [];
                this.guardarCarrito();

                this.errorCarrito = '';
                this.mensajeCompra =
                    respuesta.message ??
                    'La compra se registró correctamente.';

                this.entregaActiva = false;
                this.fechaEntrega = '';
                this.guardarDatosEntrega();

                this.carritoAbierto = false;
            },
            error: (error: HttpErrorResponse) => {
                console.error(
                    'Error al registrar la compra:',
                    error
                );

                this.comprando = false;

                this.errorCarrito =
                    error.error?.message ??
                    error.error?.error ??
                    'No fue posible registrar la compra. Comprueba tu conexión e inténtalo nuevamente.';
            }
        });
    }

    // =====================================================
    // CAMPOS NUMÉRICOS DE ENTREGA
    // =====================================================

    restringirNumeros(
        evento: Event,
        campo: 'ci' | 'telefono'
    ): void {
        const input = evento.target as HTMLInputElement;

        input.value = input.value.replace(/[^0-9]/g, '');

        if (campo === 'ci') {
            this.ciDestinatario = input.value.slice(0, 11);
        } else {
            this.telefonoDestinatario = input.value.slice(0, 8);
        }

        this.guardarDatosEntrega();
    }
}
