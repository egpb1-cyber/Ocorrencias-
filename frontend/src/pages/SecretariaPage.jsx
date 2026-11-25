import { useEffect, useState } from 'react';
import { Inbox } from 'lucide-react';
import api, { lerErro } from '../services/api';
import useFetch from '../hooks/useFetch';
import { useToast } from '../contexts/ToastContext';
import { CabecalhoPagina, Pagina } from '../components/layout/Pagina';
import ChatWindow from '../components/secretaria/ChatWindow';
import Avatar from '../components/ui/Avatar';
import Button from '../components/ui/Button';
import { Cartao, EmptyState } from '../components/ui/Estados';
import { formatarDataHora } from '../utils/formatadores';

/** Caixa de entrada da secretaria: lista as conversas e responde em tempo quase real (polling). */
export default function SecretariaPage() {
  const toast = useToast();
  const [sel, setSel] = useState(null);
  const { dados: conversas, recarregar } = useFetch(() => api.get('/secretaria/conversas').then((r) => r.data), []);

  useEffect(() => { const t = setInterval(recarregar, 5000); return () => clearInterval(t); }, [recarregar]);
  useEffect(() => { if (!sel && conversas?.length) setSel(conversas[0].id); }, [conversas, sel]);

  const atual = conversas?.find((c) => c.id === sel);

  async function encerrar() {
    try { await api.post(`/secretaria/conversas/${sel}/encerramento`); toast.sucesso('Conversa encerrada.'); recarregar(); }
    catch (e) { toast.erro(lerErro(e).mensagem); }
  }

  return (
    <Pagina>
      <CabecalhoPagina titulo="Atendimento" subtitulo="Conversas iniciadas na tela de login ('Fale com a secretaria')." />
      <div className="grid gap-6 lg:grid-cols-[340px_1fr]">
        <Cartao className="max-h-[640px] overflow-y-auto">
          {!conversas?.length ? <EmptyState icone={Inbox} mensagem="Nenhuma conversa por enquanto." /> : (
            <ul className="divide-y divide-line">
              {conversas.map((c) => (
                <li key={c.id}>
                  <button onClick={() => setSel(c.id)} className={`flex w-full items-start gap-3 px-4 py-3 text-left ${sel === c.id ? 'bg-brand-soft/60' : 'hover:bg-gray-50'}`}>
                    <Avatar nome={c.nome} />
                    <span className="min-w-0 flex-1">
                      <span className="flex items-center justify-between gap-2"><b className="truncate text-sm">{c.nome}</b>{c.aguardandoResposta && <span className="h-2 w-2 shrink-0 rounded-full bg-red-500" title="Aguardando resposta" />}</span>
                      <span className="block truncate text-xs text-muted">{c.ultimaMensagem?.texto}</span>
                      <span className="block text-[11px] text-muted">{c.status === 'encerrada' ? 'Encerrada · ' : ''}{formatarDataHora(c.atualizadaEm)}</span>
                    </span>
                  </button>
                </li>
              ))}
            </ul>
          )}
        </Cartao>

        <Cartao className="flex h-[640px] flex-col overflow-hidden">
          {atual ? (
            <>
              <div className="flex items-center justify-between border-b border-line px-5 py-3">
                <div><h2 className="font-bold">{atual.nome}</h2><p className="text-xs text-muted">{atual.matricula ? `Matrícula ${atual.matricula}` : 'Sem matrícula informada'}</p></div>
                {atual.status === 'aberta' && <Button variante="secundario" onClick={encerrar}>Encerrar conversa</Button>}
              </div>
              <div className="min-h-0 flex-1">
                <ChatWindow
                  key={atual.id} papel="secretaria"
                  carregar={(depois) => api.get(`/secretaria/conversas/${atual.id}/mensagens`, { params: depois ? { depois } : {} }).then((r) => r.data)}
                  enviar={(texto) => api.post(`/secretaria/conversas/${atual.id}/mensagens`, { texto }).then((r) => { recarregar(); return r.data; })}
                  onErro={(e) => toast.erro(lerErro(e).mensagem)}
                />
              </div>
            </>
          ) : <EmptyState mensagem="Selecione uma conversa." />}
        </Cartao>
      </div>
    </Pagina>
  );
}
