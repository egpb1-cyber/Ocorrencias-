import { useEffect, useRef, useState } from 'react';
import { ChevronDown, Search, X } from 'lucide-react';
import api from '../../services/api';
import useDebounce from '../../hooks/useDebounce';
import Campo from '../ui/Campo';

/** Busca assíncrona de aluno por nome ou matrícula (≥ 2 caracteres, debounce 300 ms). */
export default function AlunoCombobox({ valor, onChange, erro }) {
  const [aberto, setAberto] = useState(false);
  const [texto, setTexto] = useState('');
  const [opcoes, setOpcoes] = useState([]);
  const [buscando, setBuscando] = useState(false);
  const busca = useDebounce(texto, 300);
  const ref = useRef(null);

  useEffect(() => {
    if (!aberto || busca.trim().length < 2) { setOpcoes([]); return undefined; }
    let ativo = true;
    setBuscando(true);
    api.get('/alunos', { params: { q: busca.trim(), pageSize: 8 } })
      .then((r) => ativo && setOpcoes(r.data.itens))
      .catch(() => ativo && setOpcoes([]))
      .finally(() => ativo && setBuscando(false));
    return () => { ativo = false; };
  }, [busca, aberto]);

  useEffect(() => {
    const fora = (e) => { if (!ref.current?.contains(e.target)) setAberto(false); };
    document.addEventListener('mousedown', fora);
    return () => document.removeEventListener('mousedown', fora);
  }, []);

  return (
    <Campo rotulo="Aluno(a)" obrigatorio erro={erro}>
      {(a11y) => (
        <div ref={ref} className="relative">
          {valor && !aberto ? (
            <div className="flex h-11 items-center justify-between rounded-lg border border-line bg-white px-3 text-sm">
              <span><b>{valor.nome}</b> <span className="text-muted">· {valor.matricula} · {valor.turma?.nome}</span></span>
              <button type="button" onClick={() => { onChange(null); setAberto(true); }} aria-label="Trocar aluno" className="text-muted hover:text-ink"><X size={16} /></button>
            </div>
          ) : (
            <div className={`flex h-11 items-center gap-2 rounded-lg border bg-white px-3 focus-within:border-brand focus-within:ring-2 focus-within:ring-brand/20 ${erro ? 'border-red-400' : 'border-line'}`}>
              <Search size={16} className="text-muted" />
              <input {...a11y} value={texto} onChange={(e) => { setTexto(e.target.value); setAberto(true); }} onFocus={() => setAberto(true)} placeholder="Buscar por nome ou matrícula" role="combobox" aria-expanded={aberto} autoComplete="off" className="h-full flex-1 bg-transparent text-sm outline-none placeholder:text-gray-400" />
              <ChevronDown size={16} className="text-muted" />
            </div>
          )}
          {aberto && (
            <ul role="listbox" className="absolute z-20 mt-1 max-h-60 w-full overflow-auto rounded-xl border border-line bg-white py-1 shadow-xl">
              {texto.trim().length < 2 && <li className="px-4 py-3 text-xs text-muted">Digite ao menos 2 caracteres.</li>}
              {texto.trim().length >= 2 && buscando && <li className="px-4 py-3 text-xs text-muted">Buscando...</li>}
              {texto.trim().length >= 2 && !buscando && !opcoes.length && <li className="px-4 py-3 text-xs text-muted">Nenhum aluno encontrado.</li>}
              {opcoes.map((a) => (
                <li key={a.id} role="option" aria-selected="false">
                  <button type="button" onClick={() => { onChange(a); setAberto(false); setTexto(''); }} className="block w-full px-4 py-2 text-left text-sm hover:bg-brand-soft">
                    <span className="font-semibold">{a.nome}</span>
                    <span className="block text-xs text-muted">{a.matricula} · Turma {a.turma.nome}</span>
                  </button>
                </li>
              ))}
            </ul>
          )}
        </div>
      )}
    </Campo>
  );
}
