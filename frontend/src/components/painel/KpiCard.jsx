import { Cartao } from '../ui/Estados';

const TONS = {
  azul: 'bg-blue-50 text-blue-600',
  ambar: 'bg-amber-50 text-amber-600',
  verde: 'bg-green-50 text-green-600',
  vermelho: 'bg-red-50 text-red-600',
};

export default function KpiCard({ rotulo, valor, icone: Icone, tom = 'azul', destaque, rodape, nota }) {
  return (
    <Cartao className={`p-5 ${destaque ? 'border-red-200 bg-red-50/40' : ''}`}>
      <div className="flex items-start justify-between">
        <p className="text-sm text-muted">{rotulo}</p>
        <span className={`flex h-9 w-9 items-center justify-center rounded-lg ${TONS[tom]}`}><Icone size={18} /></span>
      </div>
      <p className={`mt-1 text-4xl font-extrabold tracking-tight ${destaque ? 'text-red-700' : ''}`}>{valor ?? '—'}</p>
      <p className="mt-3 flex items-center gap-2 text-xs text-muted">
        {rodape && <span className={`rounded-md px-2 py-0.5 font-semibold ${destaque ? 'bg-red-100 text-red-700' : 'bg-gray-100 text-ink'}`}>{rodape}</span>}
        {nota}
      </p>
    </Cartao>
  );
}
