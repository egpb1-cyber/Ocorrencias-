import { useEffect, useRef, useState } from 'react';
import { EllipsisVertical } from 'lucide-react';

/** Menu "⋮" de ações da linha. `itens`: [{ rotulo, onClick, perigo? }] */
export default function MenuAcoes({ itens, rotulo }) {
  const [aberto, setAberto] = useState(false);
  const ref = useRef(null);

  useEffect(() => {
    if (!aberto) return undefined;
    const fora = (e) => { if (!ref.current?.contains(e.target)) setAberto(false); };
    const esc = (e) => e.key === 'Escape' && setAberto(false);
    document.addEventListener('mousedown', fora);
    document.addEventListener('keydown', esc);
    return () => { document.removeEventListener('mousedown', fora); document.removeEventListener('keydown', esc); };
  }, [aberto]);

  const visiveis = itens.filter(Boolean);
  if (!visiveis.length) return null;
  return (
    <div ref={ref} className="relative">
      <button onClick={(e) => { e.stopPropagation(); setAberto((a) => !a); }} aria-label={rotulo} aria-haspopup="menu" aria-expanded={aberto} className="rounded-lg border border-line p-1.5 text-muted hover:bg-gray-50 hover:text-ink">
        <EllipsisVertical size={16} />
      </button>
      {aberto && (
        <div role="menu" className="anim-toast absolute right-0 top-9 z-30 w-52 overflow-hidden rounded-xl border border-line bg-white py-1 shadow-xl">
          {visiveis.map((i) => (
            <button key={i.rotulo} role="menuitem" onClick={(e) => { e.stopPropagation(); setAberto(false); i.onClick(); }} className={`block w-full px-4 py-2 text-left text-sm hover:bg-gray-50 ${i.perigo ? 'text-red-600' : 'text-ink'}`}>
              {i.rotulo}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
