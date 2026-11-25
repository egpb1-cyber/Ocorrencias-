import { useEffect, useState } from 'react';
import { IdCard, User } from 'lucide-react';
import api, { lerErro } from '../../services/api';
import useFetch from '../../hooks/useFetch';
import { useToast } from '../../contexts/ToastContext';
import { Drawer } from '../ui/Overlay';
import Button from '../ui/Button';
import TextField from '../ui/TextField';
import FormSelect from '../ui/FormSelect';

/**
 * "Novo aluno": cadastra na turma escolhida. Se a matrícula já existe (aluno que mudou de turma),
 * a API devolve 409 com os dados atuais e oferecemos transferi-lo para a turma selecionada.
 */
export default function NovoAlunoDrawer({ aberto, turmaInicial, onFechar, onSalvo }) {
  const toast = useToast();
  const { dados: turmas } = useFetch(() => api.get('/turmas').then((r) => r.data), [aberto], { ativo: aberto });
  const [f, setF] = useState({ nome: '', matricula: '', turmaId: '' });
  const [erros, setErros] = useState({});
  const [existente, setExistente] = useState(null);
  const [enviando, setEnviando] = useState(false);

  useEffect(() => { if (aberto) { setF({ nome: '', matricula: '', turmaId: turmaInicial ?? '' }); setErros({}); setExistente(null); } }, [aberto, turmaInicial]);
  const set = (k) => (v) => { setF((x) => ({ ...x, [k]: v })); setErros((e) => ({ ...e, [k]: undefined })); setExistente(null); };

  async function salvar(e) {
    e?.preventDefault();
    const er = {};
    if (f.nome.trim().length < 3) er.nome = 'Informe o nome completo.';
    if (!/^[0-9A-Za-z]{4,20}$/.test(f.matricula.trim())) er.matricula = 'Use de 4 a 20 letras ou números.';
    if (!f.turmaId) er.turmaId = 'Selecione a turma.';
    setErros(er);
    if (Object.keys(er).length) return;
    setEnviando(true);
    try {
      await api.post('/alunos', { nome: f.nome.trim(), matricula: f.matricula.trim(), turmaId: f.turmaId });
      toast.sucesso('Aluno cadastrado. A senha inicial é a própria matrícula.');
      onSalvo();
    } catch (err) {
      const r = lerErro(err);
      const conhecido = r.detalhes?.find((d) => d.aluno)?.aluno;
      if (r.codigo === 'CONFLITO' && conhecido) setExistente(conhecido);
      else if (Object.keys(r.campos).length) setErros(r.campos);
      else setErros({ matricula: r.mensagem });
    } finally { setEnviando(false); }
  }

  async function transferir() {
    setEnviando(true);
    try {
      await api.patch(`/alunos/${existente.id}/turma`, { turmaId: f.turmaId });
      toast.sucesso(`${existente.nome} foi transferido(a). As ocorrências antigas mantêm a turma original.`);
      onSalvo();
    } catch (err) { toast.erro(lerErro(err).mensagem); } finally { setEnviando(false); }
  }

  const destino = turmas?.find((t) => t.id === f.turmaId)?.nome;
  return (
    <Drawer
      aberto={aberto} titulo="Novo aluno" subtitulo="Cadastre o aluno na turma. Campos com * são obrigatórios." onFechar={onFechar}
      rodape={<><Button variante="secundario" onClick={onFechar}>Cancelar</Button><Button onClick={salvar} carregando={enviando && !existente}>Cadastrar aluno</Button></>}
    >
      <form onSubmit={salvar} className="space-y-5" noValidate>
        <TextField rotulo="Nome completo" obrigatorio icone={User} value={f.nome} onChange={(e) => set('nome')(e.target.value)} erro={erros.nome} autoComplete="off" />
        <TextField rotulo="Matrícula" obrigatorio icone={IdCard} value={f.matricula} onChange={(e) => set('matricula')(e.target.value)} erro={erros.matricula} dica="A senha inicial do aluno será igual à matrícula." autoComplete="off" />
        <FormSelect rotulo="Turma" obrigatorio opcoes={(turmas ?? []).map((t) => ({ valor: t.id, rotulo: t.nome }))} value={f.turmaId} onChange={set('turmaId')} erro={erros.turmaId} />
      </form>
      {existente && (
        <div role="alert" className="mt-5 rounded-xl border border-amber-200 bg-amber-50 p-4 text-sm">
          <p className="font-semibold text-amber-900">Esta matrícula já está cadastrada.</p>
          <p className="mt-1 text-amber-800"><b>{existente.nome}</b> está na turma {existente.turma.nome}. Se ele(a) mudou de turma, transfira para {destino ?? 'a turma selecionada'} — o histórico de ocorrências é preservado.</p>
          <Button className="mt-3" onClick={transferir} carregando={enviando} disabled={existente.turma.id === f.turmaId}>Transferir para {destino}</Button>
        </div>
      )}
    </Drawer>
  );
}
