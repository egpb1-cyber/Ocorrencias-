/** Opções exclusivas. Com `cor`, mostra o ponto colorido (gravidade). */
export default function SegmentedControl({ opcoes, valor, onChange, rotulo, className = '' }) {
  return (
    <div role="radiogroup" aria-label={rotulo} className={`grid gap-2 ${className}`} style={{ gridTemplateColumns: `repeat(${opcoes.length}, minmax(0, 1fr))` }}>
      {opcoes.map((o) => {
        const ativo = o.valor === valor;
        return (
          <button
            key={o.valor} type="button" role="radio" aria-checked={ativo} onClick={() => onChange(o.valor)}
            className={`flex h-10 items-center justify-center gap-2 rounded-lg border text-sm font-semibold transition-colors ${ativo ? 'border-brand bg-brand-soft text-brand' : 'border-line bg-white text-ink hover:bg-gray-50'}`}
          >
            {o.cor && <i className="h-2 w-2 rounded-full" style={{ background: o.cor }} />}
            {o.rotulo}
          </button>
        );
      })}
    </div>
  );
}
