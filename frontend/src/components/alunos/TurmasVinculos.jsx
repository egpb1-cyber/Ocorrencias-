import { useEffect, useState } from 'react';
import { Plus } from 'lucide-react';
import api, { lerErro } from '../../services/api';
import useFetch from '../../hooks/useFetch';
import { useToast } from '../../contexts/ToastContext';
import { Cartao, ErrorState, Skeleton } from '../ui/Estados';
import { Dialog } from '../ui/Overlay';
import Button from '../ui/Button';
import TextField from '../ui/TextField';
import FormSelect from '../ui/FormSelect';
import { TURNOS } from '../../utils/constantes';
import { plural } from '../../utils/formatadores';

const anoAtual = new Date().getFullYear();

/** Aba do coordenador: cria turmas e vincula professores (RN3). */
export default function TurmasVinculos() {
  const toast = useToast();
  const turmas = useFetch(() => api.get('/turmas').then((r) => r.data), []);
  const professores = useFetch(() => api.get('/professores').then((r) => r.data), []);
  const [sel, setSel] = useState(null);
  const vinculados = useFetch(() => api.get(`/turmas/${sel}/professores`).then((r) => r.data), [sel], { ativo: !!sel });
  const [novoProf, setNovoProf] = useState('');
  const [dialogo, setDialogo] = useState(false);
  const [f, setF] = useState({ nome: '', ano: '', anoLetivo: String(anoAtual), status: 'ativo', turno: 'manha' });
  const [erros, setErros] = useState({});

  useEffect(() => { if (!sel && turmas.dados?.length) setSel(turmas.dados[0].id); }, [turmas.dados, sel]);

  async function criar(e) {
    e.preventDefault();
    try {
      await api.post('/turmas', {
        nome: f.nome.trim(), ano: Number(f.ano), anoLetivo: Number(f.anoLetivo), status: f.status, turno: f.turno,
      });
      toast.sucesso('Turma cadastrada.');
      setDialogo(false); setF({ nome: '', ano: '', anoLetivo: String(anoAtual), status: 'ativo', turno: 'manha' }); setErros({}); turmas.recarregar();
    } catch (err) { const r = lerErro(err); setErros(Object.keys(r.campos).length ? r.campos : { nome: r.mensagem }); }
  }

  async function vincular() {
    try {
      await api.post(`/turmas/${sel}/professores`, { professorId: novoProf });
      toast.sucesso('Professor vinculado à turma.'); setNovoProf(''); vinculados.recarregar();
    } catch (err) { toast.erro(lerErro(err).mensagem); }
  }

  if (turmas.carregando && !turmas.dados) return <Cartao><Skeleton /></Cartao>;
  if (turmas.erro && !turmas.dados) return <Cartao><ErrorState mensagem={turmas.erro} onTentarNovamente={turmas.recarregar} /></Cartao>;
  const livres = (professores.dados ?? []).filter((p) => !(vinculados.dados ?? []).some((v) => v.id === p.id));

  return (
    <div className="grid items-start gap-6 lg:grid-cols-[1fr_380px]">
      <Cartao>
        <div className="flex items-center justify-between p-4"><h2 className="font-bold">Turmas</h2><Button icone={Plus} onClick={() => setDialogo(true)}>Nova turma</Button></div>
        <table className="w-full text-sm">
          <thead className="border-y border-line bg-gray-50/60"><tr>{['Turma', 'Ano', 'Ano letivo', 'Status', 'Período', 'Alunos'].map((h) => <th key={h} className="px-5 py-3 text-left text-[11px] font-semibold uppercase tracking-wider text-muted">{h}</th>)}</tr></thead>
          <tbody className="divide-y divide-line">
            {turmas.dados.map((t) => (
              <tr key={t.id} onClick={() => setSel(t.id)} className={`cursor-pointer hover:bg-gray-50 ${sel === t.id ? 'bg-brand-soft/60' : ''}`}>
                <td className="px-5 py-3 font-semibold">{t.nome}</td><td className="px-5 py-3 text-muted">{t.ano}º</td>
                <td className="px-5 py-3 text-muted">{t.anoLetivo}</td><td className="px-5 py-3 text-muted">{t.status === 'ativo' ? 'Ativa' : 'Inativa'}</td>
                <td className="px-5 py-3 text-muted">{TURNOS.find((x) => x.valor === t.turno)?.rotulo}</td><td className="px-5 py-3 text-muted">{t.totalAlunos}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </Cartao>

      <Cartao className="p-5">
        <h2 className="font-bold">Professores da turma {turmas.dados.find((t) => t.id === sel)?.nome}</h2>
        <p className="mb-4 text-xs text-muted">Professores só registram e consultam ocorrências das turmas vinculadas.</p>
        <ul className="mb-4 divide-y divide-line">
          {(vinculados.dados ?? []).map((p) => <li key={p.id} className="py-2 text-sm"><b>{p.nome}</b> <span className="text-muted">· {p.matricula}</span></li>)}
          {vinculados.dados && !vinculados.dados.length && <li className="py-2 text-sm text-muted">Nenhum professor vinculado.</li>}
        </ul>
        <FormSelect rotulo="Vincular professor" value={novoProf} onChange={setNovoProf} opcoes={livres.map((p) => ({ valor: p.id, rotulo: p.nome }))} />
        <Button className="mt-3 w-full" onClick={vincular} disabled={!novoProf}>Vincular</Button>
      </Cartao>

      <Dialog aberto={dialogo} titulo="Nova turma" onFechar={() => setDialogo(false)}>
        <form onSubmit={criar} className="space-y-4" noValidate>
          <TextField rotulo="Nome da turma" obrigatorio placeholder="Ex.: 8º C" value={f.nome} onChange={(e) => setF({ ...f, nome: e.target.value })} erro={erros.nome} />
          <TextField rotulo="Ano (número)" obrigatorio type="number" min={1} max={12} value={f.ano} onChange={(e) => setF({ ...f, ano: e.target.value })} erro={erros.ano} />
          <TextField rotulo="Ano letivo" obrigatorio type="number" min={1} max={9999} value={f.anoLetivo} onChange={(e) => setF({ ...f, anoLetivo: e.target.value })} erro={erros.anoLetivo} />
          <FormSelect rotulo="Status" obrigatorio opcoes={[{ valor: 'ativo', rotulo: 'Ativa' }, { valor: 'inativo', rotulo: 'Inativa' }]} value={f.status} onChange={(status) => setF({ ...f, status })} />
          <FormSelect rotulo="Período" obrigatorio opcoes={TURNOS} value={f.turno} onChange={(turno) => setF({ ...f, turno })} placeholder="Selecione" />
          <div className="flex justify-end gap-3 pt-2"><Button type="button" variante="secundario" onClick={() => setDialogo(false)}>Cancelar</Button><Button type="submit">Cadastrar turma</Button></div>
        </form>
      </Dialog>
    </div>
  );
}
