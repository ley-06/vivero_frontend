
import { CommonModule } from '@angular/common';
import { Component, OnInit, inject } from '@angular/core';
import { HttpClient, HttpErrorResponse } from '@angular/common/http';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';

import { environment } from '../../../../environments/environment';

type EstadoCompra =
  | 'pendiente'
  | 'confirmada'
  | 'pagada'
  | 'cancelada';

interface ProductoCompra {
  id_producto?: number;
  nombre?: string;
  tipo?: string;
  descripcion?: string | null;
  precio?: number | string;
  imagen?: string | null;
}

interface DetalleCompra {
  id_compra: number;
  id_producto: number;
  cantidad: number;
  total: number | string;
  producto?: ProductoCompra | null;
}

interface SolicitudCompra {
  id_solicitud?: number;
  id_compra?: number;
  nombre_destinatario?: string;
  nombre?: string;
  destinatario?: string;
  ci_destinatario?: string;
  ci?: string;
  telefono_destinatario?: string;
  telefono?: string;
  municipio?: string;
  direccion_servicio?: string;
  direccion?: string;
  fecha_programada?: string | Date | null;
  fecha_gestion?: string | Date | null;
  estado?: string;
  servicio?: {
    nombre?: string;
    tipo?: string;
  } | null;
}

interface Compra {
  id_compra: number;
  id_usuario: number;
  id_trabajador?: number | null;
  fecha_gestion: string | Date;
  total: number | string;
  estado: EstadoCompra;
  fecha_pago?: string | Date | null;
  detalles?: DetalleCompra[];
  solicitudes?: SolicitudCompra[];
}

interface CompraResponse {
  compra?: Compra;
  data?: {
    compra?: Compra;
  } | Compra;
}

@Component({
  selector: 'app-compra-detalle',
  standalone: true,
  imports: [CommonModule, RouterLink],
  templateUrl: './compra-detalle.component.html',
  styleUrls: ['./compra-detalle.component.css']
})
export class CompraDetalleComponent implements OnInit {

  private readonly http = inject(HttpClient);
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);

  private readonly apiUrl = environment.apiUrl;
  private readonly comprasUrl = `${this.apiUrl}/compras`;

  compra: Compra | null = null;

  cargando = false;
  error = '';

  ngOnInit(): void {
    this.cargarCompra();
  }

  // ==========================================
  // CARGAR COMPRA
  // ==========================================

  cargarCompra(): void {
    const id = Number(this.route.snapshot.paramMap.get('id'));

    if (!Number.isInteger(id) || id <= 0) {
      this.error = 'El identificador de la compra no es válido.';
      return;
    }

    this.cargando = true;
    this.error = '';

    this.http.get<CompraResponse | Compra>(
      `${this.comprasUrl}/${id}`
    ).subscribe({
      next: respuesta => {

        const compra = this.extraerCompra(respuesta);

        if (!compra) {
          this.error = 'No se encontró la información de esta compra.';
          this.cargando = false;
          return;
        }

        this.compra = compra;
        this.cargando = false;
      },

      error: (err: HttpErrorResponse) => {
        console.error('Error al cargar el detalle de compra:', err);

        this.error =
          err.error?.message ??
          'No fue posible cargar el detalle de la compra.';

        this.cargando = false;
      }
    });
  }

  private extraerCompra(
    respuesta: CompraResponse | Compra
  ): Compra | null {

    const datos = respuesta as CompraResponse;

    if (datos.compra) {
      return datos.compra;
    }

    if (datos.data) {
      const contenido = datos.data as any;

      if (contenido.compra) {
        return contenido.compra;
      }

      if (contenido.id_compra) {
        return contenido as Compra;
      }
    }

    if ((respuesta as Compra).id_compra) {
      return respuesta as Compra;
    }

    return null;
  }

  reintentar(): void {
    this.cargarCompra();
  }

  volverACompras(): void {
    this.router.navigate(['/cliente/compras']);
  }

  // ==========================================
  // PRODUCTOS
  // ==========================================

  get detalles(): DetalleCompra[] {
    return this.compra?.detalles ?? [];
  }

  get cantidadProductos(): number {
    return this.detalles.length;
  }

  get totalUnidades(): number {
    return this.detalles.reduce(
      (total, detalle) =>
        total + (Number(detalle.cantidad) || 0),
      0
    );
  }

  subtotal(detalle: DetalleCompra): number {
    return Number(detalle.total) || 0;
  }

  precioUnitario(detalle: DetalleCompra): number {
    const cantidad = Number(detalle.cantidad) || 0;

    if (cantidad <= 0) {
      return 0;
    }

    return this.subtotal(detalle) / cantidad;
  }

  totalProductos(): number {
    return this.detalles.reduce(
      (total, detalle) => total + this.subtotal(detalle),
      0
    );
  }

  nombreTipo(tipo?: string): string {
    if (!tipo) {
      return 'Producto';
    }

    const tipos: Record<string, string> = {
      planta: 'Planta',
      accesorio: 'Accesorio'
    };

    return tipos[tipo.toLowerCase()] ?? tipo;
  }

  imagenProducto(imagen?: string | null): string | null {
    if (!imagen) {
      return null;
    }

    if (
      imagen.startsWith('http://') ||
      imagen.startsWith('https://') ||
      imagen.startsWith('data:')
    ) {
      return imagen;
    }

    const servidor = this.apiUrl.replace(/\/api\/?$/, '');

    const ruta = imagen.startsWith('/')
      ? imagen
      : `/uploads/${imagen}`;

    return `${servidor}${ruta}`;
  }

  abrirProducto(id?: number): void {
    if (!id) {
      return;
    }

    this.router.navigate(['/tienda/producto', id]);
  }

  // ==========================================
  // ENTREGA A DOMICILIO
  // ==========================================

  get solicitudes(): SolicitudCompra[] {
    return this.compra?.solicitudes ?? [];
  }

  get solicitudEntrega(): SolicitudCompra | null {

    const entrega = this.solicitudes.find(s => {
      const tipo = (s.servicio?.tipo ?? '').toLowerCase();
      const nombre = (s.servicio?.nombre ?? '').toLowerCase();

      return tipo.includes('entrega') ||
             nombre.includes('entrega');
    });

    return entrega ?? this.solicitudes[0] ?? null;
  }

  get tieneEntrega(): boolean {
    return this.solicitudEntrega !== null;
  }

  get nombreDestinatario(): string {
    const s = this.solicitudEntrega;

    return s?.nombre_destinatario ??
           s?.nombre ??
           s?.destinatario ??
           '—';
  }

  get ciDestinatario(): string {
    const s = this.solicitudEntrega;

    return s?.ci_destinatario ??
           s?.ci ??
           '—';
  }

  get telefonoDestinatario(): string {
    const s = this.solicitudEntrega;

    return s?.telefono_destinatario ??
           s?.telefono ??
           '—';
  }

  get municipio(): string {
    return this.solicitudEntrega?.municipio ?? '—';
  }

  get direccionEntrega(): string {
    const s = this.solicitudEntrega;

    return s?.direccion_servicio ??
           s?.direccion ??
           '—';
  }

  get fechaProgramada(): string {
    return this.formatearFecha(
      this.solicitudEntrega?.fecha_programada,
      false
    );
  }

  get estadoEntrega(): string {
    return this.etiquetaEstado(
      this.solicitudEntrega?.estado ?? 'pendiente'
    );
  }

  // ==========================================
  // FECHAS
  // ==========================================

  formatearFecha(
    valor: string | Date | null | undefined,
    incluirHora = true
  ): string {

    if (!valor) {
      return '—';
    }

    const fecha = new Date(valor);

    if (Number.isNaN(fecha.getTime())) {
      return '—';
    }

    const dia = String(fecha.getDate()).padStart(2, '0');

    const meses = [
      'Jan', 'Feb', 'Mar', 'Apr',
      'May', 'Jun', 'Jul', 'Aug',
      'Sep', 'Oct', 'Nov', 'Dec'
    ];

    const mes = meses[fecha.getMonth()];
    const anio = fecha.getFullYear();

    const fechaTexto = `${dia} ${mes}, ${anio}`;

    if (!incluirHora) {
      return fechaTexto;
    }

    let horas = fecha.getHours();

    const minutos = String(
      fecha.getMinutes()
    ).padStart(2, '0');

    const periodo = horas >= 12 ? 'pm' : 'am';

    horas = horas % 12 || 12;

    return `${fechaTexto} · ${String(horas).padStart(2, '0')}:${minutos} ${periodo}`;
  }

  // ==========================================
  // ESTADOS
  // ==========================================

  etiquetaEstado(estado: string): string {

    const estados: Record<string, string> = {
      pendiente: 'Pendiente',
      confirmada: 'Confirmada',
      pagada: 'Pagada',
      cancelada: 'Cancelada',
      en_proceso: 'En proceso',
      completado: 'Completada',
      incumplida: 'Incumplida'
    };

    return estados[estado] ?? estado;
  }

  claseEstado(estado?: string): string {
    return `estado-badge estado-${estado ?? 'pendiente'}`;
  }

  // ==========================================
  // IMPORTES
  // ==========================================

  formatoMoneda(valor: number | string | null | undefined): string {

    const numero = Number(valor) || 0;

    return `$${numero.toLocaleString('en-US', {
      minimumFractionDigits: 2,
      maximumFractionDigits: 2
    })}`;
  }

  get totalCompra(): number {
    return Number(this.compra?.total) || this.totalProductos();
  }
}
