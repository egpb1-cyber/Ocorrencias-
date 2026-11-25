import { Link } from 'react-router-dom';
import { ArrowRight } from 'lucide-react';
import { Cartao } from '../ui/Estados';
import { formatarData, plural } from '../../utils/formatadores';

export default function PrecisaAtencao({ alunos }) {
  const lista = alunos ?? [];
  return (
    <Cartao className="p-5">
      <div className="mb-3 flex items-center justify-between">
        <h2 className="font-bold">Precisa de atenção</h2>
        {!!lista.length && <span className="rounded-full bg-grave-bg px-2 py-0.5 text-[11px] font-semibold text-grave">{lista.length} {lista.length === 1 ? 'aluno' : 'alunos'}</span>}
      </div>
      {!lista.length && <p className="py-4 text-center text-sm text-muted">Nenhum aluno em atenção no período.</p>}
      <ul className="divide-y divide-line">
        {lista.slice(0, 4).map((a) => (
          <li key={a.alunoId}>
            <Link to={`/alunos/${a.alunoId}`} className="flex items-center gap-3 py-3 hover:bg-gray-50">
              <span className="h-9 w-0.5 rounded bg-red-500" />
              <span className="min-w-0 flex-1">
                <span className="block truncate text-sm font-semibold">{a.nome}</span>
                <span className="block text-xs text-muted">Turma {a.turma.nome} · {plural(a.totalAtivas, 'ocorrência', 'ocorrências')}, {plural(a.graves, 'grave', 'graves')}</span>
                <span className="block text-xs font-medium text-red-600">Última em {formatarData(a.ultimaOcorrenciaEm)}</span>
              </span>
              <ArrowRight size={15} className="text-muted" />
            </Link>
          </li>
        ))}
      </ul>
      {lista.length > 4 && <p className="mt-2 text-xs font-semibold text-brand">+ {lista.length - 4} em atenção</p>}
    </Cartao>
  );
}
