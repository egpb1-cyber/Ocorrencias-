import { useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowLeft, IdCard, MessageCircle, User } from 'lucide-react';
import { apiPublica, lerErro } from '../services/api';
import { useToast } from '../contexts/ToastContext';
import ChatWindow from '../components/secretaria/ChatWindow';
import TextField from '../components/ui/TextField';
import Campo, { classeControle } from '../components/ui/Campo';
import Button from '../components/ui/Button';

const CHAVE = 'conversaSecretaria';
const lerSalva = () => { try { return JSON.parse(localStorage.getItem(CHAVE)); } catch { return null; } };

/** Chat público (não exige login): o aluno abre a conversa e continua nela pela chave guardada no navegador. */
export default function FaleComSecretariaPage() {
  const toast = useToast();
  const [conversa, setConversa] = useState(lerSalva);
  const [f, setF] = useState({ nome: '', matricula: '', mensagem: '' });
  const [erros, setErros] = useState({});
  const [enviando, setEnviando] = useState(false);

  async function iniciar(e) {
    e.preventDefault();
    const er = {};
    if (f.nome.trim().length < 3) er.nome = 'Informe seu nome completo.';
    if (!f.mensagem.trim()) er.mensagem = 'Escreva sua mensagem.';
    setErros(er);
    if (Object.keys(er).length) return;
    setEnviando(true);
    try {
      const { data } = await apiPublica.post('/secretaria/conversas', { nome: f.nome.trim(), matricula: f.matricula.trim(), mensagem: f.mensagem.trim() });
      const salva = { id: data.conversaId, chave: data.chave, nome: f.nome.trim() };
      localStorage.setItem(CHAVE, JSON.stringify(salva));
      setConversa(salva);
    } catch (err) { toast.erro(lerErro(err).mensagem); } finally { setEnviando(false); }
  }

  const cab = { headers: { 'X-Chat-Key': conversa?.chave } };
  const novaConversa = () => { localStorage.removeItem(CHAVE); setConversa(null); setF({ nome: '', matricula: '', mensagem: '' }); };

  return (
    <div className="min-h-screen bg-app px-4 py-8">
      <div className="mx-auto max-w-2xl">
        <Link to="/login" className="mb-4 inline-flex items-center gap-1.5 text-sm font-semibold text-brand hover:underline"><ArrowLeft size={15} />Voltar ao login</Link>
        <div className="overflow-hidden rounded-2xl border border-line bg-white shadow-sm">
          <header className="flex items-center gap-3 bg-brand px-6 py-4 text-white">
            <span className="flex h-10 w-10 items-center justify-center rounded-full bg-white/15"><MessageCircle size={20} /></span>
            <div className="flex-1"><h1 className="font-bold">Fale com a secretaria</h1><p className="text-xs text-white/80">Atendimento para primeiro acesso, senha e dúvidas.</p></div>
            {conversa && <button onClick={novaConversa} className="rounded-lg bg-white/15 px-3 py-1.5 text-xs font-semibold hover:bg-white/25">Nova conversa</button>}
          </header>

          {conversa ? (
            <div className="h-[560px]">
              <ChatWindow
                papel="aluno"
                carregar={(depois) => apiPublica.get(`/secretaria/conversas/${conversa.id}/mensagens`, { ...cab, params: depois ? { depois } : {} }).then((r) => r.data)}
                enviar={(texto) => apiPublica.post(`/secretaria/conversas/${conversa.id}/mensagens`, { texto }, cab).then((r) => r.data)}
                onErro={(e) => { const r = lerErro(e); if (r.codigo === 'ACESSO_NEGADO' || r.codigo === 'NAO_ENCONTRADO') novaConversa(); else toast.erro(r.mensagem); }}
              />
            </div>
          ) : (
            <form onSubmit={iniciar} noValidate className="space-y-5 p-6">
              <p className="text-sm text-muted">Preencha os dados abaixo para iniciar o atendimento. Um(a) secretário(a) responderá aqui nesta tela.</p>
              <TextField rotulo="Nome completo" obrigatorio icone={User} value={f.nome} onChange={(e) => setF({ ...f, nome: e.target.value })} erro={erros.nome} />
              <TextField rotulo="Matrícula (se já tiver)" icone={IdCard} value={f.matricula} onChange={(e) => setF({ ...f, matricula: e.target.value })} />
              <Campo rotulo="Mensagem" obrigatorio erro={erros.mensagem}>
                {(a11y) => <textarea {...a11y} rows={4} maxLength={1000} value={f.mensagem} onChange={(e) => setF({ ...f, mensagem: e.target.value })} placeholder="Como podemos ajudar?" className={`${classeControle(erros.mensagem)} h-auto resize-none py-2.5`} />}
              </Campo>
              <Button type="submit" carregando={enviando} className="w-full">Iniciar conversa</Button>
            </form>
          )}
        </div>
      </div>
    </div>
  );
}
