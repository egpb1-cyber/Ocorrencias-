import { Navigate, Outlet } from 'react-router-dom';
import { useAuth } from '../../contexts/AuthContext';
import AppHeader from './AppHeader';
import { RegistroOcorrenciaProvider } from '../ocorrencias/RegistrarOcorrenciaContext';

/** Estrutura das telas autenticadas: header fixo + rolagem única da página (como um site comum). */
export default function AppLayout() {
  const { usuario, carregando } = useAuth();
  if (carregando) return null; // sessão sendo restaurada (F5)
  if (!usuario) return <Navigate to="/login" replace />;

  return (
    <RegistroOcorrenciaProvider>
      <div className="min-h-screen bg-app">
        <AppHeader />
        <Outlet />
      </div>
    </RegistroOcorrenciaProvider>
  );
}
