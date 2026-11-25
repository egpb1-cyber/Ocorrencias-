import { useState } from 'react';
import { Link, Navigate, useNavigate } from 'react-router-dom';
import { Check, Eye, EyeOff, Lock, User } from 'lucide-react';
import api, { lerErro } from '../services/api';
import { rotaInicial, useAuth } from '../contexts/AuthContext';
import { useToast } from '../contexts/ToastContext';
import TextField from '../components/ui/TextField';
import Button from '../components/ui/Button';
import { Dialog } from '../components/ui/Overlay';

const MSG_SENHA = 'Senha incorreta, por favor verifique se a senha foi inserida corretamente.';
const BENEFICIOS = ['Registre ocorrências em poucos passos', 'Acompanhe cada caso até a resolução', 'Relatórios por turma e por categoria'];

function EsqueciSenhaDialog({ aberto, onFechar }) {
  const toast = useToast();
  const [matricula, setMatricula] = useState('');
  const [enviado, setEnviado] = useState(false);
  const [enviando, setEnviando] = useState(false);
  const [erro, setErro] = useState('');

  const fechar = () => { setMatricula(''); setEnviado(false); setErro(''); onFechar(); };

  async function enviar(e) {
    e.preventDefault();
    if (!matricula.trim()) return setErro('Informe sua matrícula.');
    setEnviando(true);
    try { await api.post('/auth/esqueci-senha', { matricula: matricula.trim() }); setEnviado(true); }
    catch (err) { toast.erro(lerErro(err).mensagem); } finally { setEnviando(false); }
  }

  return (
    <Dialog aberto={aberto} titulo="Esqueci minha senha" onFechar={fechar} subtitulo={enviado ? undefined : 'Enviaremos uma nova senha para o seu e-mail institucional.'}>
      {enviado ? (
        <div className="space-y-4 text-center">
          <p className="text-sm text-ink">Se a matrícula estiver cadastrada, enviamos uma nova senha para o <b>e-mail institucional</b>. Confira também a caixa de spam.</p>
          <Button onClick={fechar} className="w-full">Voltar ao login</Button>
        </div>
      ) : (
        <form onSubmit={enviar} className="space-y-4" noValidate>
          <TextField rotulo="Matrícula" icone={User} value={matricula} onChange={(e) => { setMatricula(e.target.value); setErro(''); }} erro={erro} inputMode="numeric" autoComplete="username" />
          <div className="flex justify-end gap-3"><Button type="button" variante="secundario" onClick={fechar}>Cancelar</Button><Button type="submit" carregando={enviando}>Enviar nova senha</Button></div>
        </form>
      )}
    </Dialog>
  );
}

export default function LoginPage() {
  const { usuario, login } = useAuth();
  const toast = useToast();
  const navegar = useNavigate();
  const [matricula, setMatricula] = useState('');
  const [senha, setSenha] = useState('');
  const [mostrar, setMostrar] = useState(false);
  const [manter, setManter] = useState(false);
  const [erros, setErros] = useState({});
  const [enviando, setEnviando] = useState(false);
  const [esqueci, setEsqueci] = useState(false);

  if (usuario) return <Navigate to={rotaInicial(usuario.perfil)} replace />;

  async function entrar(e) {
    e.preventDefault();
    const er = {};
    if (!matricula.trim()) er.matricula = 'Informe sua matrícula.';
    if (!senha) er.senha = 'Informe sua senha.';
    setErros(er);
    if (Object.keys(er).length) return;
    setEnviando(true);
    try {
      const u = await login(matricula.trim(), senha, manter);
      navegar(rotaInicial(u.perfil), { replace: true });
    } catch (err) {
      const r = lerErro(err);
      toast.erro(r.codigo === 'CREDENCIAIS_INVALIDAS' ? MSG_SENHA : r.mensagem);
      setSenha('');
    } finally { setEnviando(false); }
  }

  return (
    <div className="grid min-h-screen lg:grid-cols-[minmax(0,41%)_1fr]">
      <aside className="relative hidden flex-col justify-between bg-brand px-[72px] py-16 text-white lg:flex">
        <span className="text-2xl font-extrabold tracking-tight">Ocorrência+</span>
        <div>
          <h1 className="text-5xl font-extrabold leading-[1.1] tracking-tight">Do registro à decisão.</h1>
          <p className="mt-5 max-w-md text-lg text-white/85">Acompanhe, analise e transforme ocorrências em ações.</p>
          <ul className="mt-10 space-y-4">
            {BENEFICIOS.map((b) => (
              <li key={b} className="flex items-center gap-3 text-[15px]"><span className="flex h-7 w-7 items-center justify-center rounded-full bg-white/15"><Check size={15} /></span>{b}</li>
            ))}
          </ul>
        </div>
        <p className="text-xs text-white/70">© {new Date().getFullYear()} Ocorrência+</p>
      </aside>

      <main className="flex items-center justify-center bg-app px-6 py-12">
        <form onSubmit={entrar} noValidate className="w-full max-w-[500px] rounded-3xl border border-line bg-white p-10 shadow-sm">
          <span className="mb-6 block text-xl font-extrabold text-brand lg:hidden">Ocorrência+</span>
          <h2 className="text-3xl font-extrabold tracking-tight">Entrar</h2>
          <p className="mb-6 mt-1 text-sm text-muted">Acesse com sua matrícula e senha.</p>

          <div className="space-y-5">
            <TextField rotulo="Matrícula" icone={User} value={matricula} onChange={(e) => { setMatricula(e.target.value); setErros((x) => ({ ...x, matricula: undefined })); }} erro={erros.matricula} inputMode="numeric" autoComplete="username" autoFocus />
            <TextField
              rotulo="Senha" icone={Lock} type={mostrar ? 'text' : 'password'} value={senha} onChange={(e) => { setSenha(e.target.value); setErros((x) => ({ ...x, senha: undefined })); }} erro={erros.senha} autoComplete="current-password"
              acaoDireita={<button type="button" onClick={() => setMostrar((m) => !m)} aria-pressed={mostrar} className="flex items-center gap-1.5 text-xs text-muted hover:text-ink">{mostrar ? <EyeOff size={15} /> : <Eye size={15} />}{mostrar ? 'Ocultar' : 'Mostrar'}</button>}
            />
          </div>

          <div className="mt-5 flex items-center justify-between">
            <label className="flex cursor-pointer items-center gap-2 text-sm text-muted">
              <input type="checkbox" checked={manter} onChange={(e) => setManter(e.target.checked)} className="peer sr-only" />
              <span aria-hidden="true" className="flex h-[18px] w-[18px] items-center justify-center rounded border border-gray-300 bg-white text-white transition-colors peer-checked:border-brand peer-checked:bg-brand peer-focus-visible:ring-2 peer-focus-visible:ring-brand/40"><Check size={12} strokeWidth={3.5} /></span>
              Manter conectado
            </label>
            <button type="button" onClick={() => setEsqueci(true)} className="text-sm font-semibold text-brand hover:underline">Esqueci minha senha</button>
          </div>

          <Button type="submit" carregando={enviando} className="mt-6 h-12 w-full text-base">Entrar</Button>

          <p className="mt-5 text-center text-sm text-muted">
            Primeiro acesso ou problemas? <Link to="/fale-com-a-secretaria" className="font-semibold text-brand hover:underline">Fale com a secretaria</Link>
          </p>
        </form>
      </main>
      <EsqueciSenhaDialog aberto={esqueci} onFechar={() => setEsqueci(false)} />
    </div>
  );
}
