import { useEffect, useMemo, useState } from 'react';
import { Check, Search } from 'lucide-react';
import api from '../../services/api';
import useFetch from '../../hooks/useFetch';
import { TURNOS } from '../../utils/constantes';
import { plural } from '../../utils/formatadores';
import { Dialog } from '../ui/Overlay';
import Button from '../ui/Button';
import { ErrorState, Skeleton } from '../ui/Estados';

const semAcento = (s) => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();

/**
 * "Filtrar por turma": busca por texto ou seleção por Ano e Período.
 * Clicar fora (ou Esc) cancela; "Aplicar filtro" devolve os ids escolhidos.
 */
export default function FiltrarTurmasModal({ aberto, selecionadas = [], somenteAtivas = false, onFechar, onAplicar }) {
  const { dados, carregando, erro, recarregar } = useFetch(() => api.get('/turmas').then((r) => r.data), [aberto], { ativo: aberto });
  const turmas = useMemo(() => {
    if (!dados || !somenteAtivas) return dados;
    return dados.filter((turma) => turma.status === 'ativo');
  }, [dados, somenteAtivas]);
  const [busca, setBusca] = useState('');
  const [periodo, setPeriodo] = useState('todos');
  const [marcadas, setMarcadas] = useState([]);

  useEffect(() => { if (aberto) { setMarcadas(selecionadas); setBusca(''); setPeriodo('todos'); } }, [aberto]); // eslint-disable-line react-hooks/exhaustive-deps

  const visiveis = useMemo(() => (turmas ?? []).filter((t) =>
    (periodo === 'todos' || t.turno === periodo) && semAcento(t.nome).includes(semAcento(busca.trim()))), [turmas, periodo, busca]);

  const porAno = useMemo(() => visiveis.reduce((acc, t) => ({ ...acc, [t.ano]: [...(acc[t.ano] ?? []), t] }), {}), [visiveis]);
  const alvo = marcadas.length ? (turmas ?? []).filter((t) => marcadas.includes(t.id)) : visiveis;
  const totalAlunos = alvo.reduce((s, t) => s + t.totalAlunos, 0);
  const alternar = (id) => setMarcadas((m) => (m.includes(id) ? m.filter((x) => x !== id) : [...m, id]));

  return (
    <Dialog
      aberto={aberto} titulo="Filtrar por turma" onFechar={onFechar} larguraCls="max-w-xl"
      acao={<button onClick={() => { setMarcadas([]); setBusca(''); setPeriodo('todos'); }} className="text-xs font-semibold text-brand hover:underline">Limpar tudo</button>}
      rodape={<>
        <span className="mr-auto text-xs text-muted">{plural(alvo.length, 'turma', 'turmas')} · {plural(totalAlunos, 'aluno', 'alunos')}</span>
        <Button onClick={() => onAplicar(alvo.map((t) => t.id))} disabled={!alvo.length}>Aplicar filtro</Button>
      </>}
    >
      <label className="flex h-10 items-center gap-2 rounded-lg border border-line px-3 focus-within:border-brand focus-within:ring-2 focus-within:ring-brand/20">
        <Search size={16} className="text-muted" />
        <input data-autofocus value={busca} onChange={(e) => setBusca(e.target.value)} placeholder="Buscar turma..." aria-label="Buscar turma" className="flex-1 bg-transparent text-sm outline-none placeholder:text-gray-400" />
      </label>

      <p className="mb-2 mt-5 text-[11px] font-semibold uppercase tracking-wider text-muted">Turmas</p>
      {carregando && !turmas ? <Skeleton linhas={3} /> : erro ? <ErrorState mensagem={erro} onTentarNovamente={recarregar} /> : (
        <div className="space-y-3">
          {!visiveis.length && <p className="py-4 text-center text-sm text-muted">Nenhuma turma encontrada.</p>}
          {Object.entries(porAno).map(([ano, lista]) => (
            <div key={ano} className="grid grid-cols-[60px_1fr] items-start gap-3">
              <span className="pt-2.5 text-xs text-muted">{ano}º ano</span>
              <div className="grid grid-cols-3 gap-2">
                {lista.map((t) => {
                  const on = marcadas.includes(t.id);
                  return (
                    <button key={t.id} type="button" role="checkbox" aria-checked={on} onClick={() => alternar(t.id)} className={`relative rounded-lg border px-3 py-2 text-left transition-colors ${on ? 'border-brand bg-brand-soft' : 'border-line hover:bg-gray-50'}`}>
                      <span className="block text-sm font-semibold">{t.nome}</span>
                      <span className="block text-[11px] text-muted">{plural(t.totalAlunos, 'aluno', 'alunos')}</span>
                      {on && <span className="absolute right-2 top-2 flex h-4 w-4 items-center justify-center rounded bg-brand text-white"><Check size={11} strokeWidth={3} /></span>}
                    </button>
                  );
                })}
              </div>
            </div>
          ))}
        </div>
      )}

      <p className="mb-2 mt-5 text-[11px] font-semibold uppercase tracking-wider text-muted">Período</p>
      <div role="radiogroup" aria-label="Período" className="grid grid-cols-3 rounded-lg bg-gray-100 p-1">
        {[{ valor: 'todos', rotulo: 'Todos' }, ...TURNOS].map((p) => (
          <button key={p.valor} role="radio" aria-checked={periodo === p.valor} onClick={() => setPeriodo(p.valor)} className={`rounded-md py-1.5 text-sm font-medium transition-colors ${periodo === p.valor ? 'bg-white text-ink shadow-sm' : 'text-muted hover:text-ink'}`}>{p.rotulo}</button>
        ))}
      </div>
    </Dialog>
  );
}
