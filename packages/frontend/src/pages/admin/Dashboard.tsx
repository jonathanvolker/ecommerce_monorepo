import { useEffect } from 'react';
import { Routes, Route, Link, useLocation, useNavigate } from 'react-router-dom';
import { useAuthStore } from '@/store/authStore';
import ProductsAdmin from './ProductsAdmin';
import OrdersAdmin from './OrdersAdmin';
import CategoriesAdmin from './CategoriesAdmin';
import StoreConfigAdmin from './StoreConfigAdmin';
import UsersAdmin from './UsersAdmin';
import { CatalogIcon, OrdersIcon, SettingsIcon, TagIcon, UserIcon } from '@/components/Icons';

export default function AdminDashboard() {
  const navigate = useNavigate();
  const user = useAuthStore((state) => state.user);
  const { pathname } = useLocation();

  useEffect(() => {
    if (!user || !user.isAdmin) {
      navigate('/');
    }
  }, [user]);

  if (!user || !user.isAdmin) return null;

  const tabs = [
    { id: 'products', label: 'Productos', path: '/admin', Icon: CatalogIcon },
    { id: 'orders', label: 'Pedidos', path: '/admin/orders', Icon: OrdersIcon },
    { id: 'users', label: 'Usuarios', path: '/admin/users', Icon: UserIcon },
    { id: 'categories', label: 'Categorías', path: '/admin/categories', Icon: TagIcon },
    { id: 'config', label: 'Configuración', short: 'Ajustes', path: '/admin/config', Icon: SettingsIcon },
  ];

  return (
    <div>
      <h1 className="text-xl md:text-4xl font-bold mb-3 md:mb-8">
        Panel <span className="text-primary">Administrador</span>
      </h1>

      {/* Tabs */}
      <div className="grid grid-cols-5 mb-4 border-b border-gray-800 -mx-4 md:mx-0 md:flex md:mb-8 md:border-gray-700">
        {tabs.map((tab) => (
          <Link
            key={tab.id}
            to={tab.path}
            className={`flex flex-col items-center gap-1 px-0 py-2 text-[11px] border-b-2 font-semibold transition-colors whitespace-nowrap md:block md:px-4 md:py-3 md:text-base ${
              pathname === tab.path
                ? 'text-primary border-primary'
                : 'text-gray-400 hover:text-white border-transparent'
            }`}
          >
            <tab.Icon className="w-5 h-5 md:hidden" />
            <span className="md:hidden">{tab.short || tab.label}</span>
            <span className="hidden md:inline">{tab.label}</span>
          </Link>
        ))}
      </div>

      {/* Content */}
      <Routes>
        <Route index element={<ProductsAdmin />} />
        <Route path="orders" element={<OrdersAdmin />} />
        <Route path="users" element={<UsersAdmin />} />
        <Route path="categories" element={<CategoriesAdmin />} />
        <Route path="config" element={<StoreConfigAdmin />} />
      </Routes>
    </div>
  );
}
