import { Cartao } from '../ui/Estados';
import { rotuloTipo } from '../../utils/constantes';

const CORES = { indisciplina: 'bg-blue-600', atraso: 'bg-amber-500', uso_indevido_celular: 'bg-violet-500', dano_patrimonio: 'bg-red-500', destaque_positivo: 'bg-green-600' };

export default function PorTipo({ dados }) {
  return (
    <Cartao className="p-5">
      <div className="mb-4 flex items-baseline justify-between">
        <h2 className="font-bold">Por tipo</h2>
        <span className="text-xs text-muted">Total: {dados?.totalPeriodo ?? '—'}</span>
      </div>
      <ul className="space-y-4">
        {(dados?.porTipo ?? []).map((t) => (
          <li key={t.tipo}>
            <div className="mb-1.5 flex justify-between text-sm"><span>{rotuloTipo(t.tipo)}</span><span className="text-muted"><b className="text-ink">{t.total}</b> {t.percentual}%</span></div>
            <div className="h-1.5 rounded-full bg-gray-100"><div className={`h-full rounded-full ${CORES[t.tipo]}`} style={{ width: `${t.percentual}%` }} /></div>
          </li>
        ))}
      </ul>
    </Cartao>
  );
}
