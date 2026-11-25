import { useEffect, useState } from 'react';
import { CalendarDays } from 'lucide-react';
import api, { lerErro } from '../../services/api';
import { useToast } from '../../contexts/ToastContext';
import { GRAVIDADES, TIPOS } from '../../utils/constantes';
import { hoje } from '../../utils/formatadores';
import { Dialog, Drawer } from '../ui/Overlay';
import Button from '../ui/Button';
import Campo, { classeControle } from '../ui/Campo';
import FormSelect from '../ui/FormSelect';
import SegmentedControl from '../ui/SegmentedControl';
import AlunoCombobox from './AlunoCombobox';

const vazio = () => ({ aluno: null, tipo: '', data: hoje(), gravidade: '', descricao: '' });

/** O componente mais importante do sistema: registrar uma ocorrência (Req. 1). */
export default function RegistrarOcorrenciaDrawer({ aberto, alunoInicial, referenciaId, onFechar, onRegistrada }) {
  const toast = useToast();
  const [f, setF] = useState(vazio());
  const [erros, setErros] = useState({});
  const [enviando, setEnviando] = useState(false);
  const [confirmarDescarte, setConfirmarDescarte] = useState(false);

  useEffect(() => {
    if (aberto) { setF({ ...vazio(), aluno: alunoInicial ?? null }); setErros({}); }
  }, [aberto, alunoInicial]);

  const set = (campo) => (valor) => { setF((x) => ({ ...x, [campo]: valor })); setErros((e) => ({ ...e, [campo]: undefined })); };
  const sujo = !!(f.tipo || f.gravidade || f.descricao || (f.aluno && !alunoInicial));

  const tentarFechar = () => (sujo && !enviando ? setConfirmarDescarte(true) : onFechar());

  function validar() {
    const e = {};
    if (!f.aluno) e.alunoId = 'Selecione o aluno.';
    if (!f.tipo) e.tipo = 'Selecione o tipo.';
    if (!f.data) e.data = 'Informe a data.';
    else if (f.data > hoje()) e.data = 'A data não pode ser futura.';
    if (!f.gravidade) e.gravidade = 'Selecione a gravidade.';
    if (!f.descricao.trim()) e.descricao = 'Descreva o que aconteceu.';
    setErros(e);
    return Object.keys(e).length === 0;
  }

  async function salvar() {
    if (!validar()) return;
    setEnviando(true);
    try {
      await api.post('/ocorrencias', {
        alunoId: f.aluno.id, tipo: f.tipo, gravidade: f.gravidade, descricao: f.descricao.trim(), data: f.data,
        ...(referenciaId ? { referenciaId } : {}),
      });
      onRegistrada();
    } catch (err) {
      const { campos, mensagem } = lerErro(err);
      if (Object.keys(campos).length) setErros(campos);
      else toast.erro(mensagem);
    } finally { setEnviando(false); }
  }

  const restantes = 500 - f.descricao.length;
  return (
    <>
      <Drawer
        aberto={aberto} titulo={referenciaId ? 'Registrar correção' : 'Registrar ocorrência'} subtitulo="Campos com * são obrigatórios." onFechar={tentarFechar}
        rodape={<><Button variante="secundario" onClick={tentarFechar}>Cancelar</Button><Button onClick={salvar} carregando={enviando}>Salvar registro</Button></>}
      >
        <form onSubmit={(e) => { e.preventDefault(); salvar(); }} className="space-y-5" noValidate>
          <AlunoCombobox valor={f.aluno} onChange={(a) => set('aluno')(a) || setErros((e) => ({ ...e, alunoId: undefined }))} erro={erros.alunoId} />
          <div className="grid grid-cols-2 gap-3">
            <FormSelect rotulo="Tipo" obrigatorio opcoes={TIPOS.map((t) => ({ valor: t.valor, rotulo: t.rotulo }))} value={f.tipo} onChange={set('tipo')} erro={erros.tipo} />
            <Campo rotulo="Data do ocorrido" obrigatorio erro={erros.data}>
              {(a11y) => (
                <div className="relative">
                  <input {...a11y} type="date" max={hoje()} value={f.data} onChange={(e) => set('data')(e.target.value)} className={`${classeControle(erros.data)} pr-9`} />
                  <CalendarDays size={16} className="pointer-events-none absolute right-3 top-3.5 text-muted" />
                </div>
              )}
            </Campo>
          </div>
          <Campo rotulo="Gravidade" obrigatorio erro={erros.gravidade}>
            <SegmentedControl rotulo="Gravidade" opcoes={GRAVIDADES} valor={f.gravidade} onChange={set('gravidade')} />
          </Campo>
          <Campo rotulo="Descrição" obrigatorio erro={erros.descricao}>
            {(a11y) => (
              <div>
                <textarea {...a11y} value={f.descricao} maxLength={500} rows={5} onChange={(e) => set('descricao')(e.target.value)} placeholder="Descreva o que aconteceu, onde e quem estava presente." className={`${classeControle(erros.descricao)} h-auto resize-none py-2.5`} />
                <p className={`mt-1 text-right text-xs ${restantes <= 0 ? 'font-semibold text-red-600' : 'text-muted'}`}>{f.descricao.length}/500</p>
              </div>
            )}
          </Campo>
        </form>
      </Drawer>

      <Dialog
        aberto={confirmarDescarte} titulo="Descartar registro?" onFechar={() => setConfirmarDescarte(false)} larguraCls="max-w-sm"
        rodape={<><Button variante="secundario" onClick={() => setConfirmarDescarte(false)}>Continuar editando</Button><Button variante="perigo" onClick={() => { setConfirmarDescarte(false); onFechar(); }}>Descartar</Button></>}
      >
        <p className="text-sm text-muted">As informações preenchidas serão perdidas.</p>
      </Dialog>
    </>
  );
}
