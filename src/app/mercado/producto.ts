export interface Producto {
  id: number;
  title: string;
  price: number;
  stock: number;
}

export interface Productos {
  products: Producto[];
  total: number;
}

export type AltaProducto = Omit<Producto, 'id'>;
export type CambiosProducto = Partial<Pick<Producto, 'price' | 'stock'>>;

export interface ProductoEliminado extends Producto {
  isDeleted: boolean;
}

export interface ResultadosBusqueda {
  products: (Producto & { category: string })[];
  total: number;
}
