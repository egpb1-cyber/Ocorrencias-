import { Link } from 'react-router-dom';
import { ArrowRight } from 'lucide-react';
import { plural } from '../../utils/formatadores';

export default function TurmaCard({ turma, destaque }) {
  const { totalAtivas: total, porGravidade: g, variacao } = turma;
  const pct = (n) => (total ? (n / total) * 100 : 0);
  const variacaoTxt = variacao === 0 ? 'estável' : `${variacao > 0 ? '+' : ''}${variacao} no período`;
  return (
    <article className={`flex w-[236px] shrink-0 snap-start flex-col rounded-card border bg-white p-4 shadow-sm ${destaque ? 'border-2 border-brand' : 'border-line'}`}>
      <div className="flex items-start justify-between gap-2">
        <h3 className="font-bold">Turma {turma.nome}</h3>
        {g.grave > 0 && <span className="rounded-full bg-grave-bg px-2 py-0.5 text-[11px] font-semibold text-grave">{plural(g.grave, 'grave', 'graves')}</span>}
      </div>
      <div className="mt-8 flex items-end justify-between">
        <p><span className="text-3xl font-extrabold">{total}</span> <span className="text-xs text-muted">ocorrências</span></p>
        <span className={`text-xs font-semibold ${variacao > 0 ? 'text-media' : 'text-muted'}`}>{variacaoTxt}</span>
      </div>
      <div className="mt-2 flex h-1.5 overflow-hidden rounded-full bg-gray-100" role="img" aria-label={`${g.leve} leves, ${g.media} médias, ${g.grave} graves`}>
        <span style={{ width: `${pct(g.leve)}%` }} className="bg-green-500" />
        <span style={{ width: `${pct(g.media)}%` }} className="bg-amber-400" />
        <span style={{ width: `${pct(g.grave)}%` }} className="bg-red-500" />
      </div>
      <p className="mt-2 flex gap-3 text-[11px] text-muted">
        <span className="flex items-center gap-1"><i className="h-1.5 w-1.5 rounded-full bg-green-500" />Leve {g.leve}</span>
        <span className="flex items-center gap-1"><i className="h-1.5 w-1.5 rounded-full bg-amber-400" />Média {g.media}</span>
        <span className="flex items-center gap-1"><i className="h-1.5 w-1.5 rounded-full bg-red-500" />Grave {g.grave}</span>
      </p>
      <Link to={`/cadastros?turmas=${turma.turmaId}`} className="mt-4 flex items-center gap-1.5 border-t border-line pt-3 text-xs font-semibold text-brand hover:underline">
        Ver alunos da turma <ArrowRight size={13} />
      </Link>
    </article>
  );
}
