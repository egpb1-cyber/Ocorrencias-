import { useState } from 'react';
import { Lock } from 'lucide-react';
import api, { lerErro } from '../../services/api';
import { useToast } from '../../contexts/ToastContext';
import { Dialog } from '../ui/Overlay';
import TextField from '../ui/TextField';
import Button from '../ui/Button';

export default function AlterarSenhaDialog({ aberto, onFechar }) {
  const toast = useToast();
  const [f, setF] = useState({ senhaAtual: '', novaSenha: '', confirmar: '' });
  const [erros, setErros] = useState({});
  const [enviando, setEnviando] = useState(false);

  const fechar = () => { setF({ senhaAtual: '', novaSenha: '', confirmar: '' }); setErros({}); onFechar(); };

  async function salvar(e) {
    e.preventDefault();
    if (f.novaSenha !== f.confirmar) return setErros({ confirmar: 'As senhas não conferem.' });
    setEnviando(true);
    try {
      await api.post('/auth/alterar-senha', { senhaAtual: f.senhaAtual, novaSenha: f.novaSenha });
      toast.sucesso('Senha alterada com sucesso.');
      fechar();
    } catch (err) {
      const { campos, mensagem } = lerErro(err);
      setErros(Object.keys(campos).length ? campos : { senhaAtual: mensagem });
    } finally { setEnviando(false); }
  }

  const set = (k) => (e) => { setF({ ...f, [k]: e.target.value }); setErros({}); };
  return (
    <Dialog aberto={aberto} titulo="Alterar senha" subtitulo="Use no mínimo 6 caracteres." onFechar={fechar}>
      <form onSubmit={salvar} className="space-y-4">
        <TextField rotulo="Senha atual" type="password" icone={Lock} value={f.senhaAtual} onChange={set('senhaAtual')} erro={erros.senhaAtual} autoComplete="current-password" required />
        <TextField rotulo="Nova senha" type="password" icone={Lock} value={f.novaSenha} onChange={set('novaSenha')} erro={erros.novaSenha} autoComplete="new-password" required />
        <TextField rotulo="Confirmar nova senha" type="password" icone={Lock} value={f.confirmar} onChange={set('confirmar')} erro={erros.confirmar} autoComplete="new-password" required />
        <div className="flex justify-end gap-3 pt-2">
          <Button type="button" variante="secundario" onClick={fechar}>Cancelar</Button>
          <Button type="submit" carregando={enviando}>Salvar senha</Button>
        </div>
      </form>
    </Dialog>
  );
}
