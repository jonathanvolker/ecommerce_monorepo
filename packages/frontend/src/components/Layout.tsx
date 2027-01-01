import { useEffect } from 'react';
import { Outlet, useLocation, useMatch, useNavigationType } from 'react-router-dom';
import Navbar from './Navbar';
import Sidebar from './Sidebar';
import BottomNav from './BottomNav';
import { hidesSearch } from '@/hooks/useActiveSection';
import Footer from './Footer';

export default function Layout() {
  const location = useLocation();
  const navigationType = useNavigationType();
  // La ficha de producto ya tiene su propia barra fija de "Agregar al Carrito"
  const isProductDetail = !!useMatch('/products/:id');
  // Sin buscador la barra superior ocupa menos (y en computadora desaparece)
  const noSearch = hidesSearch(location.pathname);

  // Al entrar a otra página, empezar desde arriba (salvo al volver atrás)
  useEffect(() => {
    if (navigationType !== 'POP' && !location.hash) window.scrollTo(0, 0);
  }, [location.pathname]);

  // Agregar canonical dinámico en cada cambio de página
  useEffect(() => {
    const canonicalUrl = `https://www.sexysecret.com.ar${location.pathname}${location.search}`;
    
    // Buscar o crear etiqueta canonical existente
    let link = document.querySelector('link[rel="canonical"]');
    
    if (!link) {
      link = document.createElement('link');
      link.setAttribute('rel', 'canonical');
      document.head.appendChild(link);
    }
    
    link.setAttribute('href', canonicalUrl);
  }, [location.pathname, location.search]);

  return (
    <div className={`flex flex-col min-h-screen lg:pl-64 lg:pb-0 ${isProductDetail ? 'pb-[4.25rem]' : 'pb-16'}`}>
      <Sidebar />
      <Navbar showCart={isProductDetail} />
      <main className={`flex-grow w-full max-w-7xl mx-auto px-4 lg:px-8 pb-8 ${noSearch ? 'pt-20 lg:pt-8' : 'pt-20 lg:pt-24'}`}>
        <Outlet />
      </main>
      <Footer />
      {!isProductDetail && <BottomNav />}
    </div>
  );
}
