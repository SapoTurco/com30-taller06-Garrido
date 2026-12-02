import { HttpClient, HttpErrorResponse, httpResource } from '@angular/common/http';
import { inject, Injectable, signal } from '@angular/core';
import { AltaProducto, CambiosProducto, Producto, ProductoEliminado, Productos, ResultadosBusqueda } from './producto';
import { tap } from 'rxjs';

const API = 'https://dummyjson.com/products';
const CATEGORIA = 'groceries';
const CAMPOS = 'title,price,stock';

@Injectable({ providedIn: 'root' })
export class MercadoService {
  private readonly http = inject(HttpClient);

  private readonly altas = signal(new Map<number, Producto>());
  private readonly cambios = signal(new Map<number, Producto>());
  private readonly bajas = signal(new Set<number>());

  agregarCambios(productos: Producto[], coincide: (producto: Producto) => boolean = () => true) {
    const cambios = this.cambios();
    const bajas = this.bajas();
    const resultado = new Map<number, Producto>();
    for (const producto of productos) {
      if (!bajas.has(producto.id)) resultado.set(producto.id, cambios.get(producto.id) ?? producto);
    }
    for (const producto of this.altas().values()) {
      if (!bajas.has(producto.id) && coincide(producto)) resultado.set(producto.id, cambios.get(producto.id) ?? producto);
    }
    return Array.from(resultado.values());
  }

  productoLocal(id: number) {
    return this.cambios().get(id) ?? this.altas().get(id);
  }

  fueEliminado(id: number) {
    return this.bajas().has(id);
  }

  listado() {
    return httpResource<Productos>(() => ({
      url: API + '/category/' + CATEGORIA,
      params: { limit: 0, select: CAMPOS },
    }));
  }

  buscar(q: string) {
    return this.http.get<ResultadosBusqueda>(API + '/search', {
      params: { q, limit: 0, select: CAMPOS + ',category' },
    });
  }

  ordenar(order: 'asc' | 'desc', limit: number) {
    return this.http.get<Productos>(API + '/category/' + CATEGORIA, {
      params: { sortBy: 'price', order, limit, select: CAMPOS },
    });
  }

  porId(id: number) {
    return this.http.get<Producto>(API + '/' + id);
  }

  crear(producto: AltaProducto) {
    return this.http.post<Producto>(API + '/add', { ...producto, category: CATEGORIA }).pipe(
      tap(creado => this.altas.update(altas => new Map(altas).set(creado.id, creado))),
    );
  }

  cambiar(id: number, cambios: CambiosProducto) {
    return this.http.patch<Producto>(API + '/' + id, cambios).pipe(
      tap(respuesta => this.cambios.update(actuales => {
        const anterior = actuales.get(id) ?? this.altas().get(id) ?? respuesta;
        return new Map(actuales).set(id, {
          ...anterior,
          ...(cambios.price !== undefined ? { price: respuesta.price } : {}),
          ...(cambios.stock !== undefined ? { stock: respuesta.stock } : {}),
        });
      })),
    );
  }

  eliminar(id: number) {
    return this.http.delete<ProductoEliminado>(API + '/' + id).pipe(
      tap(eliminado => {
        if (eliminado.isDeleted) this.bajas.update(bajas => new Set(bajas).add(eliminado.id));
      }),
    );
  }

  mensaje(error: unknown): string {
    if (error instanceof HttpErrorResponse) {
      if (error.status === 0) return 'No se pudo conectar con la API. Revisa tu conexión e inténtalo de nuevo.';
      if (error.status === 404) return 'Producto no encontrado (404). ' + (error.error?.message ?? '');
      if (error.status >= 500) return 'El servidor no pudo responder. Inténtalo de nuevo en unos minutos.';
      if (error.error?.message) return error.error.message;
    }
    return 'No se pudo completar la solicitud. Inténtalo de nuevo.';
  }
}
