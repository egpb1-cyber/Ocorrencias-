import { useState } from 'react';
import { NavLink, useNavigate } from 'react-router-dom';
import { KeyRound, LogOut } from 'lucide-react';
import { useAuth } from '../../contexts/AuthContext';
import { PERFIS } from '../../utils/constantes';
import { iniciais } from '../../utils/formatadores';
import AlterarSenhaDialog from './AlterarSenhaDialog';

const ABAS = {
  coordenador: [['/painel', 'Painel'], ['/ocorrencias', 'Ocorrências'], ['/cadastros', 'Cadastros'], ['/secretaria', 'Secretaria']],
  professor: [['/painel', 'Painel'], ['/ocorrencias', 'Ocorrências'], ['/cadastros', 'Cadastros']],
  aluno: [['/meu-historico', 'Meu histórico']],
  secretaria: [['/secretaria', 'Atendimento']],
};

export default function AppHeader() {
  const { usuario, logout } = useAuth();
  const navegar = useNavigate();
  const [menu, setMenu] = useState(false);
  const [senha, setSenha] = useState(false);

  const sair = () => { logout(); navegar('/login', { replace: true }); };

  return (
    <header className="sticky top-0 z-40 border-b border-line bg-white">
      <div className="mx-auto flex h-16 max-w-[1280px] items-center gap-10 px-6">
        <span className="text-xl font-extrabold tracking-tight text-brand">Ocorrência+</span>
        <nav aria-label="Principal" className="flex h-full flex-1 gap-1">
          {ABAS[usuario.perfil].map(([to, rotulo]) => (
            <NavLink key={to} to={to} className={({ isActive }) => `relative flex items-center px-3 text-sm font-medium transition-colors ${isActive ? 'text-brand after:absolute after:inset-x-3 after:bottom-0 after:h-0.5 after:bg-brand' : 'text-muted hover:text-ink'}`}>
              {rotulo}
            </NavLink>
          ))}
        </nav>
        <div className="relative">
          <button onClick={() => setMenu((m) => !m)} aria-haspopup="menu" aria-expanded={menu} className="flex items-center gap-3 rounded-lg px-2 py-1 hover:bg-gray-50">
            <span className="flex h-9 w-9 items-center justify-center rounded-full bg-brand-soft text-xs font-bold text-brand">{iniciais(usuario.nome)}</span>
            <span className="text-left leading-tight">
              <span className="block text-sm font-semibold">{usuario.nome.split(' ').slice(0, 2).join(' ')}</span>
              <span className="block text-xs text-muted">{PERFIS[usuario.perfil]}</span>
            </span>
          </button>
          {menu && (
            <>
              <div className="fixed inset-0 z-40" onClick={() => setMenu(false)} />
              <div role="menu" className="anim-toast absolute right-0 top-12 z-50 w-52 overflow-hidden rounded-xl border border-line bg-white py-1 shadow-xl">
                <button role="menuitem" onClick={() => { setMenu(false); setSenha(true); }} className="flex w-full items-center gap-2 px-4 py-2.5 text-left text-sm hover:bg-gray-50"><KeyRound size={15} />Alterar senha</button>
                <button role="menuitem" onClick={sair} className="flex w-full items-center gap-2 px-4 py-2.5 text-left text-sm text-red-600 hover:bg-gray-50"><LogOut size={15} />Sair</button>
              </div>
            </>
          )}
        </div>
      </div>
      <AlterarSenhaDialog aberto={senha} onFechar={() => setSenha(false)} />
    </header>
  );
}
