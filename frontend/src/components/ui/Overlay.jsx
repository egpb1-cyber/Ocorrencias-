import { useEffect, useRef } from 'react';
import { createPortal } from 'react-dom';
import { X } from 'lucide-react';

/**
 * Base de Drawer e Dialog: fundo escurecido e desfocado (clicar fora fecha),
 * Esc fecha, rolagem da página travada e foco devolvido ao gatilho.
 */
export function Overlay({ aberto, onFechar, lado = 'centro', larguraCls = 'max-w-md', rotulo, children }) {
  const painel = useRef(null);
  const ultimoFoco = useRef(null);

  useEffect(() => {
    if (!aberto) return undefined;
    ultimoFoco.current = document.activeElement;
    const overflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    const foco = painel.current?.querySelector('[data-autofocus], input, select, textarea, button:not([data-fechar])');
    (foco ?? painel.current)?.focus();

    const tecla = (e) => {
      if (e.key === 'Escape') { e.stopPropagation(); onFechar(); return; }
      if (e.key !== 'Tab') return;
      const itens = [...painel.current.querySelectorAll('a[href],button:not([disabled]),input:not([disabled]),select:not([disabled]),textarea:not([disabled]),[tabindex="0"]')];
      if (!itens.length) return;
      const [primeiro, ultimo] = [itens[0], itens[itens.length - 1]];
      if (e.shiftKey && document.activeElement === primeiro) { e.preventDefault(); ultimo.focus(); }
      else if (!e.shiftKey && document.activeElement === ultimo) { e.preventDefault(); primeiro.focus(); }
    };
    document.addEventListener('keydown', tecla);
    return () => {
      document.removeEventListener('keydown', tecla);
      document.body.style.overflow = overflow;
      ultimoFoco.current?.focus?.();
    };
  }, [aberto]); // eslint-disable-line react-hooks/exhaustive-deps

  if (!aberto) return null;
  const direita = lado === 'direita';
  return createPortal(
    <div className={`anim-fade fixed inset-0 z-50 flex bg-black/40 backdrop-blur-sm ${direita ? 'justify-end' : 'items-center justify-center p-4'}`} onMouseDown={(e) => { if (e.target === e.currentTarget) onFechar(); }}>
      <div
        ref={painel} role="dialog" aria-modal="true" aria-label={rotulo} tabIndex={-1}
        className={`flex max-h-full w-full flex-col bg-white shadow-2xl outline-none ${direita ? `anim-drawer h-full ${larguraCls}` : `anim-toast rounded-2xl ${larguraCls}`}`}
      >
        {children}
      </div>
    </div>,
    document.body,
  );
}

export function CabecalhoOverlay({ titulo, subtitulo, onFechar, acao }) {
  return (
    <div className="flex items-start justify-between gap-4 border-b border-line px-6 py-4">
      <div>
        <h2 className="text-lg font-bold text-ink">{titulo}</h2>
        {subtitulo && <p className="mt-0.5 text-xs text-muted">{subtitulo}</p>}
      </div>
      <div className="flex items-center gap-3">
        {acao}
        <button data-fechar onClick={onFechar} aria-label="Fechar" className="rounded-md p-1 text-muted hover:bg-gray-100 hover:text-ink"><X size={18} /></button>
      </div>
    </div>
  );
}

/** Painel lateral (ex.: Registrar ocorrência). */
export function Drawer({ aberto, titulo, subtitulo, onFechar, rodape, children }) {
  return (
    <Overlay aberto={aberto} onFechar={onFechar} lado="direita" larguraCls="max-w-[460px]" rotulo={titulo}>
      <CabecalhoOverlay titulo={titulo} subtitulo={subtitulo} onFechar={onFechar} />
      <div className="flex-1 overflow-y-auto px-6 py-5">{children}</div>
      {rodape && <div className="flex justify-end gap-3 border-t border-line px-6 py-4">{rodape}</div>}
    </Overlay>
  );
}

/** Janela central (confirmações, filtros, upload). */
export function Dialog({ aberto, titulo, subtitulo, onFechar, rodape, acao, larguraCls = 'max-w-md', children }) {
  return (
    <Overlay aberto={aberto} onFechar={onFechar} larguraCls={larguraCls} rotulo={titulo}>
      <CabecalhoOverlay titulo={titulo} subtitulo={subtitulo} onFechar={onFechar} acao={acao} />
      <div className="overflow-y-auto px-6 py-5">{children}</div>
      {rodape && <div className="flex items-center justify-end gap-3 border-t border-line px-6 py-4">{rodape}</div>}
    </Overlay>
  );
}
