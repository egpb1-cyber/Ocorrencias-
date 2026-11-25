import { Loader2 } from 'lucide-react';

const VARIANTES = {
  primario: 'bg-brand text-white hover:bg-brand-dark disabled:bg-brand/50',
  secundario: 'border border-line bg-white text-ink hover:bg-gray-50 disabled:text-muted',
  perigo: 'bg-red-600 text-white hover:bg-red-700 disabled:bg-red-300',
  link: 'text-brand hover:underline px-0 py-0 h-auto',
};

export default function Button({ variante = 'primario', carregando = false, icone: Icone, className = '', children, ...props }) {
  const base = variante === 'link' ? '' : 'h-10 px-4';
  return (
    <button
      {...props}
      disabled={props.disabled || carregando}
      className={`inline-flex items-center justify-center gap-2 rounded-lg text-sm font-semibold transition-colors disabled:cursor-not-allowed ${base} ${VARIANTES[variante]} ${className}`}
    >
      {carregando ? <Loader2 size={16} className="animate-spin" /> : Icone && <Icone size={16} />}
      {children}
    </button>
  );
}
