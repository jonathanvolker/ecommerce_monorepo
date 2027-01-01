import { useNavigate } from 'react-router-dom';
import toast from 'react-hot-toast';
import { apiClient } from '@/lib/axios';
import { useAuthStore } from '@/store/authStore';

export function useLogout() {
  const navigate = useNavigate();
  const logout = useAuthStore((state) => state.logout);

  return async () => {
    try {
      await apiClient.post('/auth/logout');
      toast.success('Sesión cerrada');
    } catch (error) {
      // Aunque falle el servidor, se cierra la sesión en el navegador
    } finally {
      logout();
      navigate('/');
    }
  };
}
