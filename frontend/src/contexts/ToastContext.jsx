import { createContext, useCallback, useContext, useMemo, useState } from 'react';
import { AlertTriangle, CheckCircle2, Info, X } from 'lucide-react';

const ToastContext = createContext(null);
export const useToast = () => useContext(ToastContext);

const ESTILOS = {
  erro: { cls: 'border-red-200 bg-red-50 text-red-800', Icone: AlertTriangle },
  sucesso: { cls: 'border-green-200 bg-green-50 text-green-800', Icone: CheckCircle2 },
  info: { cls: 'border-blue-200 bg-blue-50 text-blue-800', Icone: Info },
};

export function ToastProvider({ children }) {
  const [itens, setItens] = useState([]);

  const remover = useCallback((id) => setItens((l) => l.filter((t) => t.id !== id)), []);
  const mostrar = useCallback((tipo, mensagem, ms = 6000) => {
    const id = crypto.randomUUID();
    setItens((l) => [...l, { id, tipo, mensagem }]);
    setTimeout(() => remover(id), ms);
  }, [remover]);

  const api = useMemo(() => ({
    erro: (m) => mostrar('erro', m),
    sucesso: (m) => mostrar('sucesso', m),
    info: (m) => mostrar('info', m),
  }), [mostrar]);

  return (
    <ToastContext.Provider value={api}>
      {children}
      <div className="fixed right-4 top-4 z-[100] flex w-[min(92vw,380px)] flex-col gap-2" aria-live="polite">
        {itens.map((t) => {
          const { cls, Icone } = ESTILOS[t.tipo];
          return (
            <div key={t.id} role={t.tipo === 'erro' ? 'alert' : 'status'} className={`anim-toast flex items-start gap-3 rounded-xl border px-4 py-3 text-sm shadow-lg ${cls}`}>
              <Icone size={18} className="mt-0.5 shrink-0" />
              <p className="flex-1 font-medium">{t.mensagem}</p>
              <button onClick={() => remover(t.id)} aria-label="Fechar notificação" className="opacity-60 hover:opacity-100"><X size={16} /></button>
            </div>
          );
        })}
      </div>
    </ToastContext.Provider>
  );
}
