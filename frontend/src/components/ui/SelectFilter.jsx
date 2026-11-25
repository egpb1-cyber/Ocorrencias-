import { ChevronDown } from 'lucide-react';

/** Select estilizado. Com `rotulo`, aparece como "Turma: 8º A" (padrão do Figma). */
export default function SelectFilter({ rotulo, valor, opcoes, onChange, placeholder, className = '', ...props }) {
  const atual = opcoes.find((o) => String(o.valor) === String(valor));
  return (
    <label className={`relative inline-flex h-10 items-center rounded-lg border border-line bg-white pl-3 pr-8 text-sm focus-within:border-brand focus-within:ring-2 focus-within:ring-brand/20 ${className}`}>
      {rotulo && <span className="mr-1.5 text-muted">{rotulo}:</span>}
      <span className="font-semibold text-ink">{atual?.rotulo ?? placeholder ?? ''}</span>
      <ChevronDown size={14} className="pointer-events-none absolute right-2.5 text-muted" />
      <select {...props} value={valor ?? ''} onChange={(e) => onChange(e.target.value)} className="absolute inset-0 w-full cursor-pointer opacity-0" aria-label={rotulo ?? placeholder}>
        {opcoes.map((o) => <option key={o.valor} value={o.valor}>{o.rotulo}</option>)}
      </select>
    </label>
  );
}
