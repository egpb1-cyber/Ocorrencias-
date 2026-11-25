import { useEffect, useRef, useState } from 'react';
import { Send } from 'lucide-react';
import { formatarDataHora } from '../../utils/formatadores';

/**
 * Janela de chat genérica (aluno ou secretaria). Faz polling a cada 3 s buscando só o que é novo.
 * `carregar(depois)` → { status, mensagens }  ·  `enviar(texto)` → mensagem criada
 */
export default function ChatWindow({ carregar, enviar, papel, onErro }) {
  const [mensagens, setMensagens] = useState([]);
  const [status, setStatus] = useState('aberta');
  const [texto, setTexto] = useState('');
  const [enviando, setEnviando] = useState(false);
  const fim = useRef(null);
  const ultima = useRef(null);

  const mesclar = (novas) => setMensagens((atual) => {
    const ids = new Set(atual.map((m) => m.id));
    const extra = novas.filter((m) => !ids.has(m.id));
    if (extra.length) ultima.current = extra[extra.length - 1].em;
    return extra.length ? [...atual, ...extra] : atual;
  });

  useEffect(() => {
    let ativo = true;
    const buscar = async () => {
      try {
        const r = await carregar(ultima.current);
        if (!ativo) return;
        setStatus(r.status);
        mesclar(r.mensagens);
      } catch (e) { if (ativo) onErro?.(e); }
    };
    buscar();
    const t = setInterval(buscar, 3000);
    return () => { ativo = false; clearInterval(t); };
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => { fim.current?.scrollIntoView({ behavior: 'smooth', block: 'end' }); }, [mensagens.length]);

  async function submeter(e) {
    e.preventDefault();
    const t = texto.trim();
    if (!t || enviando) return;
    setEnviando(true);
    try { mesclar([await enviar(t)]); setTexto(''); } catch (err) { onErro?.(err); } finally { setEnviando(false); }
  }

  const encerrada = status === 'encerrada';
  return (
    <div className="flex h-full min-h-[420px] flex-col">
      <div className="flex-1 space-y-3 overflow-y-auto bg-gray-50 p-4" role="log" aria-live="polite" aria-label="Mensagens">
        {mensagens.map((m) => {
          const minha = m.autor === papel;
          return (
            <div key={m.id} className={`flex ${minha ? 'justify-end' : 'justify-start'}`}>
              <div className={`max-w-[78%] rounded-2xl px-4 py-2.5 text-sm shadow-sm ${minha ? 'rounded-br-sm bg-brand text-white' : 'rounded-bl-sm border border-line bg-white'}`}>
                {!minha && <p className="mb-0.5 text-xs font-semibold text-brand">{m.autorNome}</p>}
                <p className="whitespace-pre-wrap break-words">{m.texto}</p>
                <p className={`mt-1 text-[10px] ${minha ? 'text-white/70' : 'text-muted'}`}>{formatarDataHora(m.em)}</p>
              </div>
            </div>
          );
        })}
        {encerrada && <p className="py-2 text-center text-xs text-muted">Esta conversa foi encerrada.</p>}
        <div ref={fim} />
      </div>
      <form onSubmit={submeter} className="flex items-end gap-2 border-t border-line bg-white p-3">
        <textarea
          value={texto} onChange={(e) => setTexto(e.target.value)} maxLength={1000} rows={1} disabled={encerrada}
          onKeyDown={(e) => { if (e.key === 'Enter' && !e.shiftKey) submeter(e); }}
          placeholder={encerrada ? 'Conversa encerrada' : 'Digite sua mensagem (Enter envia)'} aria-label="Mensagem"
          className="max-h-28 min-h-10 flex-1 resize-none rounded-lg border border-line px-3 py-2 text-sm outline-none focus:border-brand focus:ring-2 focus:ring-brand/20 disabled:bg-gray-100"
        />
        <button type="submit" disabled={!texto.trim() || enviando || encerrada} aria-label="Enviar mensagem" className="flex h-10 w-10 items-center justify-center rounded-lg bg-brand text-white hover:bg-brand-dark disabled:bg-brand/40"><Send size={16} /></button>
      </form>
    </div>
  );
}
