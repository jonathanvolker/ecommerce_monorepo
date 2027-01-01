import { Link } from 'react-router-dom';
import clsx from 'clsx';
import { useAuthStore } from '@/store/authStore';
import { useCartStore } from '@/store/cartStore';
import { privatePath, useActiveSection } from '@/hooks/useActiveSection';
import { CartIcon, CatalogIcon, HomeIcon, OrdersIcon, SettingsIcon, UserIcon } from './Icons';

/** Barra inferior de celulares y tablets. En pantallas grandes la reemplaza el Sidebar. */
export default function BottomNav() {
  const isLoggedIn = useAuthStore((state) => !!state.user);
  const isAdmin = useAuthStore((state) => !!state.user?.isAdmin);
  const cartCount = useCartStore((state) => state.items.length);
  const section = useActiveSection();

  const items = [
    { id: 'home', label: 'Inicio', to: '/', Icon: HomeIcon },
    { id: 'products', label: 'Catálogo', to: '/products', Icon: CatalogIcon },
    { id: 'cart', label: 'Carrito', to: '/cart', Icon: CartIcon },
    { id: 'orders', label: 'Pedidos', to: privatePath('/profile#pedidos', isLoggedIn), Icon: OrdersIcon },
    { id: 'profile', label: 'Perfil', to: privatePath('/profile', isLoggedIn), Icon: UserIcon },
    ...(isAdmin ? [{ id: 'admin', label: 'Admin', to: '/admin', Icon: SettingsIcon }] : []),
  ];

  return (
    <nav
      aria-label="Principal"
      className="lg:hidden fixed bottom-0 inset-x-0 z-30 h-16 bg-dark-lighter border-t border-gray-800"
    >
      <div className="grid grid-flow-col auto-cols-fr h-full max-w-xl mx-auto">
        {items.map(({ id, label, to, Icon }) => {
          const active = section === id;
          return (
            <Link
              key={id}
              to={to}
              aria-current={active ? 'page' : undefined}
              className={clsx(
                'flex flex-col items-center justify-center gap-1 text-[11px] font-medium transition-colors',
                active ? 'text-primary' : 'text-gray-400'
              )}
            >
              <span className="relative">
                <Icon className="w-6 h-6" />
                {id === 'cart' && cartCount > 0 && (
                  <span className="absolute -top-1.5 -right-2.5 bg-primary text-white text-[10px] font-bold rounded-full min-w-[18px] h-[18px] px-1 flex items-center justify-center">
                    {cartCount}
                  </span>
                )}
              </span>
              {label}
            </Link>
          );
        })}
      </div>
    </nav>
  );
}
