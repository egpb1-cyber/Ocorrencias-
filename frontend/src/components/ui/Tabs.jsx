/** Abas em "pílula" com contagem opcional (Ativas · Arquivadas · Todas). */
export default function Tabs({ abas, valor, onChange }) {
  return (
    <div role="tablist" className="flex flex-wrap items-center gap-1">
      {abas.map((a) => {
        const ativo = a.valor === valor;
        return (
          <button
            key={a.valor} role="tab" aria-selected={ativo} onClick={() => onChange(a.valor)}
            className={`rounded-full border px-3.5 py-1.5 text-sm font-medium transition-colors ${ativo ? 'border-green-300 bg-brand-soft text-brand' : 'border-transparent text-muted hover:text-ink'}`}
          >
            {a.rotulo}{a.contagem != null && <span className="ml-1.5 font-semibold">{a.contagem}</span>}
          </button>
        );
      })}
    </div>
  );
}
