import { useId } from 'react';

/** Rótulo + controle + mensagem de erro (ligada por aria-describedby). */
export default function Campo({ rotulo, obrigatorio, erro, dica, children, className = '' }) {
  const id = useId();
  return (
    <div className={className}>
      {rotulo && (
        <label htmlFor={id} className="mb-1.5 block text-sm font-semibold text-ink">
          {rotulo} {obrigatorio && <span className="text-red-600" aria-hidden="true">*</span>}
        </label>
      )}
      {typeof children === 'function' ? children({ id, 'aria-invalid': !!erro, 'aria-describedby': erro ? `${id}-erro` : undefined }) : children}
      {dica && !erro && <p className="mt-1 text-xs text-muted">{dica}</p>}
      {erro && <p id={`${id}-erro`} className="mt-1 text-xs font-medium text-red-600">{erro}</p>}
    </div>
  );
}

export const classeControle = (erro) =>
  `h-11 w-full rounded-lg border bg-white px-3 text-sm outline-none transition-colors placeholder:text-gray-400 focus:border-brand focus:ring-2 focus:ring-brand/20 ${erro ? 'border-red-400' : 'border-line'}`;
