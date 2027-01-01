import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { apiClient } from '@/lib/axios';
import { cacheService } from '@/lib/cache';
import type { IProduct, IStoreConfig } from '@sexshop/shared';

export default function Home() {
  const [featuredProducts, setFeaturedProducts] = useState<IProduct[]>([]);
  const [onSaleProducts, setOnSaleProducts] = useState<IProduct[]>([]);
  const [storeConfig, setStoreConfig] = useState<IStoreConfig | null>(null);
  const [loading, setLoading] = useState(true);
  const [showAllSale, setShowAllSale] = useState(false);
  const [showAllFeatured, setShowAllFeatured] = useState(false);

  useEffect(() => {
    fetchData();
    
    // Refrescar productos cuando el usuario vuelve a la pestaña
    const handleVisibilityChange = () => {
      if (!document.hidden) {
        fetchData();
      }
    };
    
    document.addEventListener('visibilitychange', handleVisibilityChange);
    
    return () => {
      document.removeEventListener('visibilitychange', handleVisibilityChange);
    };
  }, []);

  const fetchData = async (forceRefresh = false) => {
    const useCache = !forceRefresh;
    const cachedFeatured = useCache ? cacheService.get<IProduct[]>('home:featured') : null;
    const cachedOnSale = useCache ? cacheService.get<IProduct[]>('home:sale') : null;
    const cachedConfig = useCache ? cacheService.get<IStoreConfig>('store-config') : null;

    if (cachedFeatured) {
      const featuredCached = cachedFeatured.filter((p) => p.featured || (p as any).isFeatured);
      setFeaturedProducts(featuredCached);
    }

    if (cachedOnSale) {
      const onSaleCached = cachedOnSale.filter((p) => (p as any).isOnSale || (p as any).discount);
      setOnSaleProducts(onSaleCached);
    }

    if (cachedConfig) {
      setStoreConfig(cachedConfig);
    }

    if (cachedFeatured && cachedOnSale && cachedConfig) {
      setLoading(false);
      return;
    }

    setLoading(true);

    try {
      const featuredPromise = cachedFeatured
        ? Promise.resolve(cachedFeatured)
        : apiClient.get('/products?isFeatured=true&isActive=true&limit=999').then((productsRes) => {
            const data = productsRes.data?.data || productsRes.data;
            const products = data?.items || data?.products || [];
            cacheService.set('home:featured', products, 10 * 60 * 1000);
            return products;
          });

      const salePromise = cachedOnSale
        ? Promise.resolve(cachedOnSale)
        : apiClient.get('/products?isOnSale=true&isActive=true&limit=999').then((productsRes) => {
            const data = productsRes.data?.data || productsRes.data;
            const products = data?.items || data?.products || [];
            cacheService.set('home:sale', products, 10 * 60 * 1000);
            return products;
          });

      const configPromise = cachedConfig
        ? Promise.resolve(cachedConfig)
        : apiClient
            .get<{ success: boolean; data: IStoreConfig }>('/store-config')
            .then((configRes) => {
              const config = (configRes.data?.data || configRes.data) as IStoreConfig;
              cacheService.set('store-config', config, 10 * 60 * 1000);
              return config;
            });

      const [featuredProductsRes, onSaleProductsRes, config] = await Promise.all([
        featuredPromise,
        salePromise,
        configPromise,
      ]);

      const featured = featuredProductsRes.filter((p: IProduct) => p.featured || (p as any).isFeatured);
      const onSale = onSaleProductsRes.filter((p: IProduct) => (p as any).isOnSale || (p as any).discount);

      setFeaturedProducts(featured);
      setOnSaleProducts(onSale);
      setStoreConfig(config);
    } catch (error) {
      console.error('Error al cargar datos');
    } finally {
      setLoading(false);
    }
  };

  const totalFeaturedPages = Math.ceil(featuredProducts.length / 3);
  const totalSalePages = Math.ceil(onSaleProducts.length / 3);

  const getFeaturedPage = () => {
    return featuredProducts;
  };

  const getSalePage = () => {
    return onSaleProducts;
  };

  return (
    <div>
      <section className="text-center md:pb-4">
        <Link to="/products" className="btn-primary inline-block !py-2.5 text-sm md:text-base max-md:block max-md:h-10 max-md:leading-5">
          <span className="md:hidden">Ver catálogo</span>
          <span className="hidden md:inline">Visita nuestro catalogo</span>
        </Link>
      </section>

      {/* Sección de Ofertas */}
      {onSaleProducts.length > 0 && (
        <section className="max-md:pt-6 md:py-6">
          <div className="flex justify-between items-baseline md:items-center mb-3 md:mb-8">
            <h2 className="text-xl md:text-3xl font-bold">
              <span className="text-primary">Ofertas</span><span className="max-md:hidden"> Especiales</span>
            </h2>
            <Link to="/products?isOnSale=true" className="md:btn-secondary max-md:text-primary md:px-4 md:py-2 text-sm whitespace-nowrap">
              <span className="md:hidden">Ver todas →</span>
              <span className="hidden md:inline">Ver ofertas</span>
            </Link>
          </div>
          <div className="relative">
            <div
              className="md:grid md:grid-cols-3 md:gap-6 flex gap-2.5 max-md:-mr-4 max-md:pr-4 overflow-x-auto snap-x snap-mandatory pb-2 md:pb-0 [-ms-overflow-style:none] [scrollbar-width:none]"
              style={{ scrollbarWidth: 'none' }}
            >
              {getSalePage().map((product, index) => (
                <Link
                  key={product._id}
                  to={`/products/${product._id}`}
                  className={`bg-dark-lighter rounded-xl overflow-hidden hover:ring-2 hover:ring-primary hover:shadow-lg hover:shadow-primary/10 transition-all duration-200 group relative snap-start min-w-[calc(40%-0.5rem)] ${!showAllSale && index >= 3 ? 'md:hidden' : ''}`}
                >
                  <div className="absolute top-1 right-1 md:top-2 md:right-2 bg-red-600 text-white px-2 py-0.5 md:px-3 md:py-1 rounded-full text-xs md:text-sm font-bold z-10 shadow-md">
                    OFERTA
                  </div>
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
                    <div className="absolute inset-0 bg-black/40 opacity-0 group-hover:opacity-100 transition-opacity duration-200 flex items-center justify-center">
                      <span className="bg-primary text-white text-xs md:text-sm font-bold px-3 py-1.5 rounded-full shadow-lg">Ver →</span>
                    </div>
                  </div>
                  <div className="p-2.5 md:p-6 flex flex-col">
                    <h3 className="font-semibold mb-2 md:mb-3 line-clamp-2 text-sm md:text-lg min-h-[2.5rem] md:min-h-[3.5rem]">{product.name}</h3>
                    <p className="text-primary font-bold text-base md:text-2xl mt-auto">${product.price?.toLocaleString('es-AR') || '0'}</p>
                  </div>
                </Link>
              ))}
            </div>
            {onSaleProducts.length > 3 && (
              <div className="hidden md:flex justify-center mt-6">
                <button
                  onClick={() => setShowAllSale(!showAllSale)}
                  className="btn-secondary px-6 py-2.5 text-sm"
                >
                  {showAllSale ? 'Ver menos' : `Ver más (${onSaleProducts.length - 3} más)`}
                </button>
              </div>
            )}
          </div>
        </section>
      )}

      <section className="max-md:pt-6 md:py-6">
        <div className="flex justify-between items-baseline md:items-center mb-3 md:mb-8">
          <h2 className="text-xl md:text-3xl font-bold">
            <span className="max-md:hidden">Productos </span><span className="md:text-primary">Destacados</span>
          </h2>
          <Link to="/products?isFeatured=true" className="md:btn-secondary max-md:text-primary md:px-4 md:py-2 text-sm whitespace-nowrap">
            <span className="md:hidden">Ver todos →</span>
            <span className="hidden md:inline">Ver destacados</span>
          </Link>
        </div>
        {loading ? (
          <div className="text-center py-12">
            <div className="inline-block animate-spin rounded-full h-12 w-12 border-t-2 border-b-2 border-primary"></div>
          </div>
        ) : featuredProducts.length > 0 ? (
          <div className="relative">
            <div
              className="md:grid md:grid-cols-3 md:gap-6 flex gap-2.5 max-md:-mr-4 max-md:pr-4 overflow-x-auto snap-x snap-mandatory pb-2 md:pb-0 [-ms-overflow-style:none] [scrollbar-width:none]"
              style={{ scrollbarWidth: 'none' }}
            >
              {getFeaturedPage().map((product, index) => (
                <Link
                  key={product._id}
                  to={`/products/${product._id}`}
                  className={`bg-dark-lighter rounded-xl overflow-hidden hover:ring-2 hover:ring-primary hover:shadow-lg hover:shadow-primary/10 transition-all duration-200 group snap-start min-w-[calc(40%-0.5rem)] ${!showAllFeatured && index >= 3 ? 'md:hidden' : ''}`}
                >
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
                    <div className="absolute inset-0 bg-black/40 opacity-0 group-hover:opacity-100 transition-opacity duration-200 flex items-center justify-center">
                      <span className="bg-primary text-white text-xs md:text-sm font-bold px-3 py-1.5 rounded-full shadow-lg">Ver →</span>
                    </div>
                  </div>
                  <div className="p-2.5 md:p-6 flex flex-col">
                    <h3 className="font-semibold mb-2 md:mb-3 line-clamp-2 text-sm md:text-lg min-h-[2.5rem] md:min-h-[3.5rem]">{product.name}</h3>
                    <p className="text-primary font-bold text-base md:text-2xl mt-auto">${product.price?.toLocaleString('es-AR') || '0'}</p>
                  </div>
                </Link>
              ))}
            </div>
            {featuredProducts.length > 3 && (
              <div className="hidden md:flex justify-center mt-6">
                <button
                  onClick={() => setShowAllFeatured(!showAllFeatured)}
                  className="btn-secondary px-6 py-2.5 text-sm"
                >
                  {showAllFeatured ? 'Ver menos' : `Ver más (${featuredProducts.length - 3} más)`}
                </button>
              </div>
            )}
          </div>
        ) : (
          <p className="text-center text-gray-500">No hay productos destacados aún. Marca algunos desde el panel de administración.</p>
        )}
      </section>

      <p className="text-sm md:text-xl text-gray-400 text-center pt-5 md:pt-4">
        {storeConfig?.homeMainText || 'Tu tienda de confianza para productos de calidad +18'}
      </p>

      {/* Banner decorativo al final */}
      <section className="py-4 md:py-8">
        <div className="flex justify-center">
          <img 
            src="https://res.cloudinary.com/volkerdev/image/upload/v1767374835/SexySecret/sexy_recortada_1_ozel31.png" 
            alt="SexySecret Sex Shop"
            className="w-full md:w-4/5 max-w-4xl h-auto object-contain"
          />
        </div>
      </section>
    </div>
  );
}
