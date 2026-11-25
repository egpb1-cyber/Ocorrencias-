import { useEffect, useState } from 'react';
import { Search } from 'lucide-react';
import useDebounce from '../../hooks/useDebounce';

/** Busca com debounce de 300 ms. `onChange` só dispara quando o usuário para de digitar. */
export default function SearchInput({ valor = '', onChange, placeholder = 'Buscar...', className = '' }) {
  const [texto, setTexto] = useState(valor);
  const atrasado = useDebounce(texto, 300);

  useEffect(() => { setTexto(valor); }, [valor]);
  useEffect(() => { if (atrasado !== valor) onChange(atrasado); }, [atrasado]); // eslint-disable-line react-hooks/exhaustive-deps

  return (
    <label className={`flex h-10 items-center gap-2 rounded-lg border border-line bg-white px-3 focus-within:border-brand focus-within:ring-2 focus-within:ring-brand/20 ${className}`}>
      <Search size={16} className="shrink-0 text-muted" />
      <input value={texto} onChange={(e) => setTexto(e.target.value)} placeholder={placeholder} aria-label={placeholder} className="min-w-0 flex-1 bg-transparent text-sm outline-none placeholder:text-gray-400" />
    </label>
  );
}
