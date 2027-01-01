import { useState, useEffect, useRef } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { apiClient } from '@/lib/axios';
import { cacheService } from '@/lib/cache';
import { useCategories } from '@/hooks/useCategories';
import { SettingsIcon, SortIcon } from '@/components/Icons';
import toast from 'react-hot-toast';
import type { IProduct } from '@sexshop/shared';

interface ProductsResponse {
  products: IProduct[];
  pagination: {
    page: number;
    limit: number;
    total: number;
    pages: number;
  };
}

export default function Products() {
  const [searchParams, setSearchParams] = useSearchParams();
  const [products, setProducts] = useState<IProduct[]>([]);
  const [loading, setLoading] = useState(true);
  const [totalPages, setTotalPages] = useState(1);
  // Panel abierto en celular desde la barra Ordenar / Categorías
  const [openPanel, setOpenPanel] = useState<'sort' | 'filters' | null>(null);
  const categories = useCategories();
  // Solo los precios necesitan estado local: se aplican al terminar de escribir
  const [priceMin, setPriceMin] = useState('');
  const [priceMax, setPriceMax] = useState('');
  const priceTimer = useRef<number>();
  // Descarta respuestas viejas si se cambian filtros rápido
  const lastRequest = useRef(0);
  
  // Leer filtros aplicados desde URL
  const search = searchParams.get('search') || '';
  const minPrice = searchParams.get('minPrice') || '';
  const maxPrice = searchParams.get('maxPrice') || '';
  const page = parseInt(searchParams.get('page') || '1');
  const category = searchParams.get('category') || '';
  const sortBy = searchParams.get('sortBy') || '';
  const isOnSale = searchParams.get('isOnSale') === 'true';
  const isFeatured = searchParams.get('isFeatured') === 'true';

  useEffect(() => {
    setPriceMin(minPrice);
    setPriceMax(maxPrice);
  }, [minPrice, maxPrice]);

  useEffect(() => () => window.clearTimeout(priceTimer.current), []);

  // Cada cambio se aplica en la URL y vuelve a la página 1
  const updateParams = (updates: Record<string, string | number>) => {
    // Se parte de la URL actual para no pisar filtros aplicados mientras se escribía
    const newParams = new URLSearchParams(window.location.search);
    newParams.delete('page');

    Object.entries(updates).forEach(([key, value]) => {
      if (value) {
        newParams.set(key, value.toString());
      } else {
        newParams.delete(key);
      }
    });

    setSearchParams(newParams, { replace: true });
  };

  const changePrice = (min: string, max: string) => {
    setPriceMin(min);
    setPriceMax(max);
    window.clearTimeout(priceTimer.current);
    priceTimer.current = window.setTimeout(
      () => updateParams({ minPrice: min, maxPrice: max }),
      700
    );
  };

  const selectCategory = (name: string) => {
    updateParams({ category: name });
    setOpenPanel(null); // En celular, mostrar enseguida los productos
  };

  const clearFilters = () => {
    window.clearTimeout(priceTimer.current);
    setPriceMin('');
    setPriceMax('');
    // La búsqueda no es un filtro: se mantiene
    setSearchParams(search ? { search } : {}, { replace: true });
  };

  const sortLabels: Record<string, string> = {
    price_asc: 'Menor precio',
    price_desc: 'Mayor precio',
  };

  const appliedFilters = [
    { key: 'category', label: category },
    { key: 'isOnSale', label: isOnSale && 'Ofertas' },
    { key: 'isFeatured', label: isFeatured && 'Destacados' },
    { key: 'minPrice', label: minPrice && `Desde $${Number(minPrice).toLocaleString('es-AR')}` },
    { key: 'maxPrice', label: maxPrice && `Hasta $${Number(maxPrice).toLocaleString('es-AR')}` },
    { key: 'sortBy', label: sortLabels[sortBy] },
  ].filter((filter) => !!filter.label);

  const filterCount = appliedFilters.filter((f) => f.key !== 'sortBy').length;

  const selectSort = (value: string) => {
    updateParams({ sortBy: value });
    setOpenPanel(null);
  };

  const chipClass = (active: boolean) =>
    `px-3 py-1.5 rounded-full border text-xs md:text-sm font-medium transition-colors ${
      active
        ? 'bg-primary border-primary text-white'
        : 'bg-dark-light border-gray-700 text-gray-300 hover:border-primary'
    }`;

  useEffect(() => {
    fetchProducts();
  }, [search, minPrice, maxPrice, category, sortBy, page, isOnSale, isFeatured]);

  const fetchProducts = async (forceRefresh = false) => {
    const requestId = ++lastRequest.current;
    const params = new URLSearchParams();
    if (search) params.append('search', search);
    if (minPrice) params.append('minPrice', minPrice);
    if (maxPrice) params.append('maxPrice', maxPrice);
    if (sortBy) params.append('sortBy', sortBy);
    if (category) params.append('category', category);
    if (isOnSale) params.append('isOnSale', 'true');
    if (isFeatured) params.append('isFeatured', 'true');
    params.append('isActive', 'true');
    params.append('page', page.toString());
    params.append('limit', '6'); // 6 productos por página (2 filas de 3)

    const cacheKey = `products:list:${params.toString()}`;
    const useCache = !forceRefresh;
    const cached = useCache ? cacheService.get<{ items: IProduct[]; totalPages: number }>(cacheKey) : null;

    if (cached) {
      setProducts(cached.items);
      setTotalPages(cached.totalPages);
      setLoading(false);
      return;
    }

    try {
      setLoading(true);
      const response = await apiClient.get(`/products?${params.toString()}`);
      if (requestId !== lastRequest.current) return;
      const data = response.data?.data || response.data;
      const products = data?.items || data?.products || [];
      const totalPagesFromApi = data?.totalPages || 1;
      setProducts(products);
      setTotalPages(totalPagesFromApi);
      cacheService.set(cacheKey, { items: products, totalPages: totalPagesFromApi }, 5 * 60 * 1000);
    } catch (error: unknown) {
      if (requestId === lastRequest.current) toast.error('Error al cargar productos');
    } finally {
      if (requestId === lastRequest.current) setLoading(false);
    }
  };

  return (
    <div>
      <h1 className="text-xl md:text-4xl font-bold mb-4 md:mb-8">
        {search ? (
          <span className="break-words">
            Resultados para <span className="text-primary">"{search}"</span>
          </span>
        ) : (
          <>
            <span className="text-primary">Catálogo</span> de Productos
          </>
        )}
      </h1>

      {/* Barra Categorías / Ordenar en celular */}
      <div className="md:hidden grid grid-cols-2 divide-x divide-gray-700 border-y border-gray-800 bg-dark-lighter -mx-4 mb-3">
        <button
          type="button"
          onClick={() => setOpenPanel(openPanel === 'filters' ? null : 'filters')}
          aria-expanded={openPanel === 'filters'}
          className="flex items-center justify-center gap-2 py-3 text-sm font-medium text-primary"
        >
          <SettingsIcon className="w-4 h-4" />
          Categorías
          {filterCount > 0 && (
            <span className="bg-primary text-white text-[10px] font-bold rounded-full min-w-[18px] h-[18px] px-1 flex items-center justify-center">
              {filterCount}
            </span>
          )}
        </button>
        <button
          type="button"
          onClick={() => setOpenPanel(openPanel === 'sort' ? null : 'sort')}
          aria-expanded={openPanel === 'sort'}
          className="flex items-center justify-center gap-2 py-3 text-sm font-medium text-primary"
        >
          <SortIcon className="w-4 h-4" />
          Ordenar
        </button>
      </div>

      {openPanel === 'sort' && (
        <div className="md:hidden bg-dark-lighter border border-gray-800 rounded-lg mb-3 divide-y divide-gray-800">
          {[['', 'Sin ordenar'], ['price_asc', 'Precio: menor a mayor'], ['price_desc', 'Precio: mayor a menor']].map(
            ([value, label]) => (
              <button
                type="button"
                key={label}
                onClick={() => selectSort(value)}
                aria-pressed={sortBy === value}
                className={`w-full text-left px-4 py-3 text-sm ${sortBy === value ? 'text-primary font-semibold' : 'text-gray-300'}`}
              >
                {label}
              </button>
            )
          )}
        </div>
      )}

      {/* Filtros: se aplican al tocarlos */}
      <div className={`bg-dark-lighter p-3 md:p-6 rounded-lg mb-3 md:mb-4 border border-gray-800 space-y-4 ${openPanel === 'filters' ? 'block' : 'hidden md:block'}`}>
        <div className="flex flex-wrap gap-2">
          <button type="button" onClick={() => selectCategory('')} className={chipClass(!category)}>
            Todas
          </button>
          {categories.map((cat) => (
            <button
              type="button"
              key={cat._id}
              onClick={() => selectCategory(category === cat.name ? '' : cat.name)}
              aria-pressed={category === cat.name}
              className={chipClass(category === cat.name)}
            >
              {cat.name}
            </button>
          ))}
        </div>

        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() => updateParams({ isOnSale: isOnSale ? '' : 'true' })}
            aria-pressed={isOnSale}
            className={chipClass(isOnSale)}
          >
            Ofertas
          </button>
          <button
            type="button"
            onClick={() => updateParams({ isFeatured: isFeatured ? '' : 'true' })}
            aria-pressed={isFeatured}
            className={chipClass(isFeatured)}
          >
            Destacados
          </button>
        </div>

        <div className="grid grid-cols-2 md:grid-cols-3 gap-2 md:gap-4 md:max-w-2xl">
          <select
            className="input hidden md:block text-base md:text-sm"
            aria-label="Ordenar por"
            value={sortBy}
            onChange={(e) => updateParams({ sortBy: e.target.value })}
          >
            <option value="">Sin ordenar</option>
            <option value="price_asc">Precio: menor a mayor</option>
            <option value="price_desc">Precio: mayor a menor</option>
          </select>
          <input
            type="number"
            inputMode="numeric"
            min="0"
            className="input text-base md:text-sm"
            aria-label="Precio mínimo"
            placeholder="Precio mín."
            value={priceMin}
            onChange={(e) => changePrice(e.target.value, priceMax)}
          />
          <input
            type="number"
            inputMode="numeric"
            min="0"
            className="input text-base md:text-sm"
            aria-label="Precio máximo"
            placeholder="Precio máx."
            value={priceMax}
            onChange={(e) => changePrice(priceMin, e.target.value)}
          />
        </div>
      </div>

      {/* Filtros aplicados */}
      {appliedFilters.length > 0 && (
        <div className="flex flex-wrap items-center gap-2 mb-3 md:mb-6">
          {appliedFilters.map((filter) => (
            <button
              type="button"
              key={filter.key}
              onClick={() => updateParams({ [filter.key]: '' })}
              aria-label={`Quitar filtro ${filter.label}`}
              className="flex items-center gap-2 pl-3 pr-2.5 py-1.5 rounded-full bg-dark-light text-gray-200 text-xs md:text-sm hover:bg-gray-700 transition-colors"
            >
              {filter.label}
              <span aria-hidden="true" className="text-primary text-base leading-none">×</span>
            </button>
          ))}
          <button type="button" onClick={clearFilters} className="text-xs md:text-sm text-primary font-medium px-1">
            Limpiar todo
          </button>
        </div>
      )}

      {/* Carrusel de productos */}
      {loading ? (
        <div className="text-center py-12">
          <div className="inline-block animate-spin rounded-full h-12 w-12 border-t-2 border-b-2 border-primary"></div>
          <p className="mt-4 text-gray-400">Cargando productos...</p>
        </div>
      ) : products.length === 0 ? (
        <div className="text-center py-12">
          <p className="text-gray-400 text-lg">No se encontraron productos</p>
        </div>
      ) : (
        <div className="space-y-3 md:space-y-4">
          {/* Fila 1: 3 productos */}
          <div className="grid grid-cols-3 gap-2 md:gap-6">
            {products.slice(0, 3).map((product) => (
              <Link
                key={product._id}
                to={`/products/${product._id}`}
                className="bg-dark-lighter rounded-xl overflow-hidden hover:ring-2 hover:ring-primary hover:shadow-lg hover:shadow-primary/10 transition-all duration-200 group relative"
              >
                {((product as any).isOnSale || (product as any).discount) && (
                  <div className="absolute top-2 left-2 bg-red-600 text-white px-2 py-0.5 rounded-full text-xs font-bold z-10 shadow-md">
                    OFERTA
                  </div>
                )}
                <div className="aspect-square bg-dark-light relative overflow-hidden">
                  {product.images?.length > 0 ? (
                    <img
                      src={product.images[0]}
                      alt={product.name}
                      loading="lazy"
                      className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                    />
                  ) : (
                    <div className="w-full h-full flex items-center justify-center text-gray-600">
                      Sin imagen
                    </div>
                  )}
                  {/* Hover overlay */}
                  {product.stock !== 0 && (
                    <div className="absolute inset-0 bg-black/40 opacity-0 group-hover:opacity-100 transition-opacity duration-200 flex items-center justify-center">
                      <span className="bg-primary text-white text-xs md:text-sm font-bold px-3 py-1.5 rounded-full shadow-lg">Ver →</span>
                    </div>
                  )}
                  {product.stock === 0 && (
                    <div className="absolute inset-0 bg-black bg-opacity-70 flex items-center justify-center">
                      <span className="text-red-500 font-bold text-xs md:text-xl">AGOTADO</span>
                    </div>
                  )}
                </div>
                <div className="p-2 md:p-4 flex flex-col">
                  <h3 className="font-semibold mb-1 md:mb-2 line-clamp-2 text-xs md:text-base min-h-[2rem] md:min-h-[3rem]">{product.name}</h3>
                  <p className="text-primary font-bold text-sm md:text-xl mt-auto">${product.price?.toLocaleString('es-AR') || '0'}</p>
                  {product.stock > 0 && product.stock <= 5 && (
                    <span className="inline-block mt-1 text-[10px] md:text-xs font-semibold text-yellow-400 border border-yellow-500/40 bg-yellow-500/10 px-1.5 py-0.5 rounded-full w-fit">¡Últimas!</span>
                  )}
                </div>
              </Link>
            ))}
          </div>
          
          {/* Fila 2: 3 productos */}
          {products.length > 3 && (
            <div className="grid grid-cols-3 gap-2 md:gap-6">
              {products.slice(3, 6).map((product) => (
                <Link
                  key={product._id}
                  to={`/products/${product._id}`}
                  className="bg-dark-lighter rounded-xl overflow-hidden hover:ring-2 hover:ring-primary hover:shadow-lg hover:shadow-primary/10 transition-all duration-200 group relative"
                >
                  {((product as any).isOnSale || (product as any).discount) && (
                    <div className="absolute top-2 left-2 bg-red-600 text-white px-2 py-0.5 rounded-full text-xs font-bold z-10 shadow-md">
                      OFERTA
                    </div>
                  )}
                  <div className="aspect-square bg-dark-light relative overflow-hidden">
                    {product.images?.length > 0 ? (
                      <img
                        src={product.images[0]}
                        alt={product.name}
                        loading="lazy"
                        className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                      />
                    ) : (
                      <div className="w-full h-full flex items-center justify-center text-gray-600">
                        Sin imagen
                      </div>
                    )}
                    {/* Hover overlay */}
                    {product.stock !== 0 && (
                      <div className="absolute inset-0 bg-black/40 opacity-0 group-hover:opacity-100 transition-opacity duration-200 flex items-center justify-center">
                        <span className="bg-primary text-white text-xs md:text-sm font-bold px-3 py-1.5 rounded-full shadow-lg">Ver →</span>
                      </div>
                    )}
                    {product.stock === 0 && (
                      <div className="absolute inset-0 bg-black bg-opacity-70 flex items-center justify-center">
                        <span className="text-red-500 font-bold text-xs md:text-xl">AGOTADO</span>
                      </div>
                    )}
                  </div>
                  <div className="p-2 md:p-4 flex flex-col">
                    <h3 className="font-semibold mb-1 md:mb-2 line-clamp-2 text-xs md:text-base min-h-[2rem] md:min-h-[3rem]">{product.name}</h3>
                    <p className="text-primary font-bold text-sm md:text-xl mt-auto">${product.price?.toLocaleString('es-AR') || '0'}</p>
                    {product.stock > 0 && product.stock <= 5 && (
                      <span className="inline-block mt-1 text-[10px] md:text-xs font-semibold text-yellow-400 border border-yellow-500/40 bg-yellow-500/10 px-1.5 py-0.5 rounded-full w-fit">¡Últimas!</span>
                    )}
                  </div>
                </Link>
              ))}
            </div>
          )}
        </div>
      )}

      {/* Paginación */}
      {!loading && products.length > 0 && totalPages > 1 && (
        <div className="flex justify-center items-center gap-2 md:gap-4 mt-6 md:mt-10">
          <button
            onClick={() => updateParams({ page: Math.max(1, page - 1) })}
            disabled={page === 1}
            className="btn bg-dark-light hover:bg-primary disabled:opacity-50 disabled:cursor-not-allowed text-xs md:text-base px-3 md:px-6 py-2 md:py-3 rounded-full border border-gray-700"
          >
            ← Anterior
          </button>
          <div className="flex items-center gap-1 md:gap-2">
            {Array.from({ length: Math.min(5, totalPages) }, (_, i) => {
              let pageNum;
              if (totalPages <= 5) {
                pageNum = i + 1;
              } else if (page <= 3) {
                pageNum = i + 1;
              } else if (page >= totalPages - 2) {
                pageNum = totalPages - 4 + i;
              } else {
                pageNum = page - 2 + i;
              }
              return (
                <button
                  key={pageNum}
                  onClick={() => updateParams({ page: pageNum })}
                  className={`w-8 h-8 md:w-10 md:h-10 rounded-full text-xs md:text-sm font-semibold transition-all ${
                    page === pageNum
                      ? 'bg-primary text-white'
                      : 'bg-dark-light hover:bg-dark-lighter text-gray-400 border border-gray-700'
                  }`}
                >
                  {pageNum}
                </button>
              );
            })}
          </div>
          <button
            onClick={() => updateParams({ page: Math.min(totalPages, page + 1) })}
            disabled={page === totalPages}
            className="btn bg-dark-light hover:bg-primary disabled:opacity-50 disabled:cursor-not-allowed text-xs md:text-base px-3 md:px-6 py-2 md:py-3 rounded-full border border-gray-700"
          >
            Siguiente →
          </button>
        </div>
      )}
    </div>
  );
}
