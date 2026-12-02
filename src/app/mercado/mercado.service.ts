import { HttpClient, HttpErrorResponse, httpResource } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import { AltaProducto, CambiosProducto, Producto, ProductoEliminado, Productos, ResultadosBusqueda } from './producto';

const API = 'https://dummyjson.com/products';
const CATEGORIA = 'groceries';
const CAMPOS = 'title,price,stock';

@Injectable({ providedIn: 'root' })
export class MercadoService {
  private readonly http = inject(HttpClient);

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
    return this.http.post<Producto>(API + '/add', { ...producto, category: CATEGORIA });
  }

  cambiar(id: number, cambios: CambiosProducto) {
    return this.http.patch<Producto>(API + '/' + id, cambios);
  }

  eliminar(id: number) {
    return this.http.delete<ProductoEliminado>(API + '/' + id);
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
