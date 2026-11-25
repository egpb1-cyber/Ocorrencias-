import { Navigate, Outlet } from 'react-router-dom';
import { rotaInicial, useAuth } from '../contexts/AuthContext';

/** Proteção de navegação por perfil. A segurança real está na API (RNF3). */
export default function ProtectedRoute({ perfis }) {
  const { usuario, carregando } = useAuth();
  if (carregando) return null;
  if (!usuario) return <Navigate to="/login" replace />;
  if (!perfis.includes(usuario.perfil)) return <Navigate to={rotaInicial(usuario.perfil)} replace />;
  return <Outlet />;
}
