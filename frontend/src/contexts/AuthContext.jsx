import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import api, { armazenamentoToken } from '../services/api';

const AuthContext = createContext(null);
export const useAuth = () => useContext(AuthContext);

export const rotaInicial = (perfil) => ({ aluno: '/meu-historico', secretaria: '/secretaria' }[perfil] ?? '/painel');

export function AuthProvider({ children }) {
  const [usuario, setUsuario] = useState(null);
  const [carregando, setCarregando] = useState(!!armazenamentoToken.ler());

  useEffect(() => {
    if (!armazenamentoToken.ler()) return;
    api.get('/auth/me')
      .then((r) => setUsuario(r.data))
      .catch(() => armazenamentoToken.limpar())
      .finally(() => setCarregando(false));
  }, []);

  const login = useCallback(async (matricula, senha, manterConectado) => {
    const { data } = await api.post('/auth/login', { matricula, senha, manterConectado });
    armazenamentoToken.salvar(data.token, manterConectado);
    setUsuario(data.usuario);
    return data.usuario;
  }, []);

  const logout = useCallback(() => {
    armazenamentoToken.limpar();
    setUsuario(null);
  }, []);

  const valor = useMemo(() => ({ usuario, carregando, login, logout }), [usuario, carregando, login, logout]);
  return <AuthContext.Provider value={valor}>{children}</AuthContext.Provider>;
}
