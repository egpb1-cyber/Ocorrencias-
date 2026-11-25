import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { AuthProvider, rotaInicial, useAuth } from './contexts/AuthContext';
import { ToastProvider } from './contexts/ToastContext';
import ProtectedRoute from './routes/ProtectedRoute';
import AppLayout from './components/layout/AppLayout';
import LoginPage from './pages/LoginPage';
import FaleComSecretariaPage from './pages/FaleComSecretariaPage';
import PainelPage from './pages/PainelPage';
import OcorrenciasPage from './pages/OcorrenciasPage';
import CadastrosPage from './pages/CadastrosPage';
import FichaAlunoPage from './pages/FichaAlunoPage';
import MeuHistoricoPage from './pages/MeuHistoricoPage';
import SecretariaPage from './pages/SecretariaPage';

function Inicio() {
  const { usuario, carregando } = useAuth();
  if (carregando) return null;
  return <Navigate to={usuario ? rotaInicial(usuario.perfil) : '/login'} replace />;
}

export default function App() {
  return (
    <BrowserRouter>
      <ToastProvider>
        <AuthProvider>
          <Routes>
            <Route path="/" element={<Inicio />} />
            <Route path="/login" element={<LoginPage />} />
            <Route path="/fale-com-a-secretaria" element={<FaleComSecretariaPage />} />

            <Route element={<AppLayout />}>
              <Route element={<ProtectedRoute perfis={['professor', 'coordenador']} />}>
                <Route path="/painel" element={<PainelPage />} />
                <Route path="/ocorrencias" element={<OcorrenciasPage />} />
                <Route path="/cadastros" element={<CadastrosPage />} />
                <Route path="/alunos/:id" element={<FichaAlunoPage />} />
              </Route>
              <Route element={<ProtectedRoute perfis={['aluno']} />}>
                <Route path="/meu-historico" element={<MeuHistoricoPage />} />
              </Route>
              <Route element={<ProtectedRoute perfis={['secretaria', 'coordenador']} />}>
                <Route path="/secretaria" element={<SecretariaPage />} />
              </Route>
            </Route>

            <Route path="*" element={<Inicio />} />
          </Routes>
        </AuthProvider>
      </ToastProvider>
    </BrowserRouter>
  );
}
