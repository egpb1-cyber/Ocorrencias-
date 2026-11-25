import { useEffect, useState } from 'react';
import api, { lerErro } from '../../services/api';
import useFetch from '../../hooks/useFetch';
import { useToast } from '../../contexts/ToastContext';
import { Dialog } from '../ui/Overlay';
import Button from '../ui/Button';
import FormSelect from '../ui/FormSelect';

export default function TransferirDialog({ aluno, onFechar, onTransferido }) {
  const toast = useToast();
  const { dados: turmas } = useFetch(() => api.get('/turmas').then((r) => r.data), [!!aluno], { ativo: !!aluno });
  const [turmaId, setTurmaId] = useState('');
  const [enviando, setEnviando] = useState(false);
  useEffect(() => setTurmaId(''), [aluno]);

  async function transferir() {
    setEnviando(true);
    try {
      await api.patch(`/alunos/${aluno.id}/turma`, { turmaId });
      toast.sucesso(`${aluno.nome} foi transferido(a). As ocorrências antigas mantêm a turma original.`);
      onTransferido();
    } catch (e) { toast.erro(lerErro(e).mensagem); } finally { setEnviando(false); }
  }

  return (
    <Dialog
      aberto={!!aluno} titulo="Transferir de turma" onFechar={onFechar} subtitulo={aluno && `${aluno.nome} está na turma ${aluno.turma.nome}.`}
      rodape={<><Button variante="secundario" onClick={onFechar}>Cancelar</Button><Button onClick={transferir} disabled={!turmaId} carregando={enviando}>Transferir</Button></>}
    >
      <FormSelect rotulo="Nova turma" obrigatorio value={turmaId} onChange={setTurmaId} opcoes={(turmas ?? []).filter((t) => t.id !== aluno?.turma.id).map((t) => ({ valor: t.id, rotulo: t.nome }))} />
      <p className="mt-3 text-xs text-muted">As ocorrências já registradas continuam vinculadas à turma de quando aconteceram.</p>
    </Dialog>
  );
}
