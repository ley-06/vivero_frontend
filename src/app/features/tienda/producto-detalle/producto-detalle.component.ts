import { CommonModule } from '@angular/common';
import { Component, OnInit, inject } from '@angular/core';
import { HttpClient, HttpErrorResponse } from '@angular/common/http';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';

import { environment } from '../../../../environments/environment';
import { AuthService } from '../../../core/auth/auth.service';
import { IconoComponent } from '../../../shared/icono/icono.component';

interface PlantaDetalle {
  id_planta?: number;
  id_producto?: number;
  ubicacion?: string | null;
  suelo?: string | null;
  riego?: string | null;
  area?: string | null;
  proposito?: string | null;
}

interface AccesorioDetalle {
  id_accesorio?: number;
  id_producto?: number;
  tamano?: string | null;
}

interface ProductoDetalle {
  id_producto: number;
  tipo: 'planta' | 'accesorio';
  nombre: string;
  descripcion: string | null;
  precio: number;
  imagen: string | null;
  imagen_url?: string | null;
  activo: boolean;
  planta?: PlantaDetalle | null;
  accesorio?: AccesorioDetalle | null;
}

interface ProductoResponse {
  status?: string;
  producto?: ProductoDetalle;
  data?: ProductoDetalle;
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
}

@Component({
  selector: 'app-producto-detalle',
  standalone: true,
  imports: [CommonModule, RouterLink, IconoComponent],
  templateUrl: './producto-detalle.component.html',
  styleUrls: ['./producto-detalle.component.css']
})
export class ProductoDetalleComponent implements OnInit {

  private readonly http = inject(HttpClient);
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);
  private readonly authService = inject(AuthService);

  private readonly apiUrl = environment.apiUrl;
  private readonly productosUrl = `${this.apiUrl}/productos`;
  private readonly claveCarrito = 'floralab_carrito';

  producto: ProductoDetalle | null = null;
  cargando = true;
  error = '';

  // Estado del carrito local (misma estructura que el catálogo)
  carrito: ProductoCarrito[] = [];
  estaEnCarrito = false;

  ngOnInit(): void {
    this.cargarCarrito();

    const idParam = this.route.snapshot.paramMap.get('id');
    const id = Number(idParam);

    if (!idParam || !Number.isInteger(id) || id <= 0) {
      this.error = 'Identificador de producto no válido.';
      this.cargando = false;
      return;
    }

    this.cargarProducto(id);
  }

  // =====================================================
  // USUARIO
  // =====================================================

  get usuarioActual(): UsuarioGuardado | null {
    return this.authService.obtenerUsuario() as unknown as UsuarioGuardado | null;
  }

  get esCliente(): boolean {
    return this.usuarioActual?.rol === 'cliente';
  }

  // =====================================================
  // PRODUCTO
  // =====================================================

  cargarProducto(id: number): void {
    this.cargando = true;
    this.error = '';

    this.http.get<ProductoResponse | ProductoDetalle>(`${this.productosUrl}/${id}`)
      .subscribe({
        next: (respuesta) => {
          let producto: ProductoDetalle | null = null;

          if (respuesta && typeof respuesta === 'object') {
            if ('producto' in respuesta && respuesta.producto) {
              producto = respuesta.producto;
            } else if ('data' in respuesta && respuesta.data) {
              producto = respuesta.data;
            } else if ('id_producto' in respuesta) {
              producto = respuesta as ProductoDetalle;
            }
          }

          if (!producto || !producto.id_producto) {
            this.error = 'No se encontró el producto solicitado.';
            this.producto = null;
          } else {
            this.producto = producto;
            this.actualizarEstadoCarrito();
          }

          this.cargando = false;
        },
        error: (err: HttpErrorResponse) => {
          console.error('Error al cargar el producto:', err);
          this.error =
            err.error?.message ??
            'No fue posible cargar el producto. Comprueba la conexión con el servidor.';
          this.producto = null;
          this.cargando = false;
        }
      });
  }

  obtenerImagen(): string | null {
    if (!this.producto) {
      return null;
    }

    const imagen = this.producto.imagen_url || this.producto.imagen;

    if (!imagen) {
      return null;
    }

    if (imagen.startsWith('http://') || imagen.startsWith('https://')) {
      return imagen;
    }

    const servidor = this.apiUrl.replace(/\/api\/?$/, '');
    const ruta = imagen.startsWith('/') ? imagen : `/${imagen}`;

    return `${servidor}${ruta}`;
  }

  get esPlanta(): boolean {
    return this.producto?.tipo === 'planta';
  }

  get esAccesorio(): boolean {
    return this.producto?.tipo === 'accesorio';
  }

  valorODefault(valor: string | null | undefined): string {
    if (valor == null) {
      return 'No especificado';
    }

    const texto = String(valor).trim();
    return texto !== '' ? texto : 'No especificado';
  }

  formatearPrecio(precio: number): string {
    return new Intl.NumberFormat('en-US', {
      minimumFractionDigits: 2,
      maximumFractionDigits: 2
    }).format(Number(precio) || 0);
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

  volverAlCatalogo(): void {
    this.router.navigate(['/tienda']);
  }

  reintentar(): void {
    const idParam = this.route.snapshot.paramMap.get('id');
    const id = Number(idParam);

    if (idParam && Number.isInteger(id) && id > 0) {
      this.cargarProducto(id);
    }
  }

  // =====================================================
  // CARRITO (misma lógica y misma clave que el catálogo)
  // =====================================================

  cargarCarrito(): void {
    try {
      const guardado = sessionStorage.getItem(this.claveCarrito);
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
      sessionStorage.setItem(this.claveCarrito, JSON.stringify(this.carrito));
    } catch (error) {
      console.error('No se pudo guardar el carrito:', error);
    }
  }

  actualizarEstadoCarrito(): void {
    if (!this.producto) {
      this.estaEnCarrito = false;
      return;
    }

    this.estaEnCarrito = this.carrito.some(
      item => item.id === this.producto!.id_producto
    );
  }

  /** Agrega o quita el producto del carrito (toggle, igual que el catálogo) */
  toggleCarrito(): void {
    if (!this.esCliente || !this.producto) {
      return;
    }

    const id = this.producto.id_producto;
    const indice = this.carrito.findIndex(item => item.id === id);

    if (indice >= 0) {
      // Ya está → lo quitamos
      this.carrito.splice(indice, 1);
    } else {
      // No está → lo agregamos con cantidad 1
      this.carrito.push({
        id: this.producto.id_producto,
        nombre: this.producto.nombre,
        precio: Number(this.producto.precio) || 0,
        cantidad: 1
      });
    }

    this.guardarCarrito();
    this.actualizarEstadoCarrito();
  }

  get textoBotonCarrito(): string {
    return this.estaEnCarrito ? '✓ Seleccionado' : '+ Agregar al carrito';
  }
}