import { useEffect, useMemo, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { Download, Funnel, Plus } from 'lucide-react';
import api, { baixarArquivo, lerErro } from '../services/api';
import useFetch from '../hooks/useFetch';
import { useAuth } from '../contexts/AuthContext';
import { useToast } from '../contexts/ToastContext';
import { CabecalhoPagina, Pagina } from '../components/layout/Pagina';
import { useRegistroOcorrencia } from '../components/ocorrencias/RegistrarOcorrenciaContext';
import FiltrarTurmasModal from '../components/ocorrencias/FiltrarTurmasModal';
import AlunoResumoCard from '../components/alunos/AlunoResumoCard';
import NovoAlunoDrawer from '../components/alunos/NovoAlunoDrawer';
import TransferirDialog from '../components/alunos/TransferirDialog';
import TurmasVinculos from '../components/alunos/TurmasVinculos';
import Avatar from '../components/ui/Avatar';
import Button from '../components/ui/Button';
import MenuAcoes from '../components/ui/MenuAcoes';
import Pagination from '../components/ui/Pagination';
import SearchInput from '../components/ui/SearchInput';
import SelectFilter from '../components/ui/SelectFilter';
import Tabs from '../components/ui/Tabs';
import { Cartao, EmptyState, ErrorState, Skeleton } from '../components/ui/Estados';
import { SituacaoAlunoBadge } from '../components/ui/Badges';
import { formatarData, plural } from '../utils/formatadores';

const PAGE = 8;

export default function CadastrosPage() {
  const { usuario } = useAuth();
  const toast = useToast();
  const navegar = useNavigate();
  const registro = useRegistroOcorrencia();
  const [params, setParams] = useSearchParams();
  const coordenador = usuario.perfil === 'coordenador';
  const aba = coordenador && params.get('aba') === 'turmas' ? 'turmas' : 'alunos';
  const turmaIds = useMemo(() => (params.get('turmas') ?? '').split(',').filter(Boolean), [params]);

  const [q, setQ] = useState('');
  const [situacao, setSituacao] = useState('todas');
  const [ordenar, setOrdenar] = useState('nome_asc');
  const [page, setPage] = useState(1);
  const [filtro, setFiltro] = useState(false);
  const [novo, setNovo] = useState(false);
  const [transferindo, setTransferindo] = useState(null);
  const [selecionado, setSelecionado] = useState(null);
  const [exportando, setExportando] = useState(false);

  const consulta = { q: q || undefined, situacao, ordenar, ...(turmaIds.length && { turmaIds: turmaIds.join(',') }) };
  const { dados, carregando, erro, recarregar } = useFetch(
    () => api.get('/alunos', { params: { ...consulta, page, pageSize: PAGE } }).then((r) => r.data),
    [JSON.stringify(consulta), page, registro.versao], { ativo: aba === 'alunos' },
  );
  const turmas = useFetch(() => api.get('/turmas').then((r) => r.data), []);

  useEffect(() => { setPage(1); }, [q, situacao, ordenar, params.get('turmas')]);
  useEffect(() => { // mantém um aluno selecionado para o painel lateral
    if (dados?.itens.length && !dados.itens.some((a) => a.id === selecionado)) setSelecionado(dados.itens[0].id);
    if (dados && !dados.itens.length) setSelecionado(null);
  }, [dados]); // eslint-disable-line react-hooks/exhaustive-deps

  const nomesTurmas = (turmas.dados ?? []).filter((t) => turmaIds.includes(t.id)).map((t) => t.nome);
  const titulo = nomesTurmas.length === 0 ? 'Alunos' : nomesTurmas.length === 1 ? `Alunos – Turma ${nomesTurmas[0]}` : `Alunos – Turmas ${nomesTurmas.join(', ')}`;
  const r = dados?.resumo;

  const trocarAba = (v) => { const p = new URLSearchParams(params); if (v === 'turmas') p.set('aba', 'turmas'); else p.delete('aba'); setParams(p); };
  const aplicarTurmas = (ids) => { setFiltro(false); const p = new URLSearchParams(params); if (ids.length === (turmas.dados ?? []).length) p.delete('turmas'); else p.set('turmas', ids.join(',')); setParams(p); };

  async function exportar() {
    setExportando(true);
    try { await baixarArquivo('/alunos/exportar', 'alunos.csv', consulta.turmaIds ? { turmaIds: consulta.turmaIds } : undefined); toast.sucesso('Lista exportada em CSV.'); }
    catch (e) { toast.erro(lerErro(e).mensagem); } finally { setExportando(false); }
  }

  return (
    <Pagina>
      <CabecalhoPagina
        trilha={[['Cadastros', '/cadastros'], [aba === 'alunos' ? 'Alunos' : 'Turmas e vínculos']]}
        titulo={aba === 'alunos' ? titulo : 'Turmas e vínculos'}
        subtitulo={aba === 'alunos' ? (r ? `${plural(r.totalAlunos, 'aluno', 'alunos')} · ${plural(r.totalOcorrenciasAtivas, 'ocorrência ativa', 'ocorrências ativas')} · ${r.totalEmAtencao} em atenção` : ' ') : 'Cadastre turmas e defina quais professores atuam em cada uma.'}
        acoes={aba === 'alunos' && <>
          <Button variante="secundario" icone={Download} onClick={exportar} carregando={exportando}>Exportar lista</Button>
          {coordenador && <Button icone={Plus} onClick={() => setNovo(true)}>Novo aluno</Button>}
        </>}
      />

      {coordenador && <div className="mb-5"><Tabs valor={aba} onChange={trocarAba} abas={[{ valor: 'alunos', rotulo: 'Alunos' }, { valor: 'turmas', rotulo: 'Turmas e vínculos' }]} /></div>}

      {aba === 'turmas' ? <TurmasVinculos /> : (
        <>
          <div className="mb-5 flex flex-wrap items-center gap-3">
            <SearchInput valor={q} onChange={setQ} placeholder="Buscar por nome ou matrícula..." className="w-72" />
            <Button variante="secundario" icone={Funnel} onClick={() => setFiltro(true)}>
              {turmaIds.length ? `Turmas: ${nomesTurmas.length > 2 ? `${nomesTurmas.length} selecionadas` : nomesTurmas.join(', ')}` : 'Turma: Todas'}
            </Button>
            {!!turmaIds.length && <button onClick={() => aplicarTurmas(turmas.dados.map((t) => t.id))} className="text-xs font-semibold text-brand hover:underline">Limpar turma</button>}
            <SelectFilter rotulo="Situação" valor={situacao} onChange={setSituacao} opcoes={[{ valor: 'todas', rotulo: 'Todas' }, { valor: 'regular', rotulo: 'Regular' }, { valor: 'atencao', rotulo: 'Em atenção' }]} />
            <SelectFilter rotulo="Ordenar" valor={ordenar} onChange={setOrdenar} opcoes={[{ valor: 'nome_asc', rotulo: 'Nome (A–Z)' }, { valor: 'nome_desc', rotulo: 'Nome (Z–A)' }, { valor: 'ocorrencias', rotulo: 'Mais ocorrências' }]} />
          </div>

          <div className="grid items-start gap-6 lg:grid-cols-[1fr_340px]">
            <Cartao>
              {carregando && !dados ? <Skeleton /> : erro && !dados ? <ErrorState mensagem={erro} onTentarNovamente={recarregar} /> : !dados?.itens.length ? <EmptyState mensagem="Nenhum aluno encontrado para os filtros selecionados." /> : (
                <div className={`overflow-x-auto ${carregando ? 'opacity-60' : ''}`}>
                  <table className="w-full min-w-[640px] text-sm">
                    <thead className="border-b border-line bg-gray-50/60">
                      <tr>{['Aluno', 'Matrícula', 'Turma', 'Ocorrências', 'Última', 'Situação'].map((h) => <th key={h} scope="col" className="px-5 py-3 text-left text-[11px] font-semibold uppercase tracking-wider text-muted">{h}</th>)}<th className="w-12" /></tr>
                    </thead>
                    <tbody className="divide-y divide-line">
                      {dados.itens.map((a) => (
                        <tr key={a.id} onClick={() => setSelecionado(a.id)} className={`cursor-pointer ${selecionado === a.id ? 'bg-brand-soft/60' : 'hover:bg-gray-50'}`}>
                          <td className="px-5 py-3"><div className="flex items-center gap-3"><Avatar nome={a.nome} /><span className="whitespace-nowrap font-semibold">{a.nome}</span></div></td>
                          <td className="px-5 py-3 text-muted">{a.matricula}</td>
                          <td className="px-5 py-3 text-muted">{a.turma.nome}</td>
                          <td className="px-5 py-3 font-semibold">{a.totalOcorrenciasAtivas || <span className="font-normal text-muted">0</span>}</td>
                          <td className="whitespace-nowrap px-5 py-3 text-muted">{formatarData(a.ultimaOcorrenciaEm)}</td>
                          <td className="px-5 py-3"><SituacaoAlunoBadge situacao={a.situacao} /></td>
                          <td className="px-3 py-3 text-right">
                            <MenuAcoes rotulo={`Ações para ${a.nome}`} itens={[
                              { rotulo: 'Ver ficha completa', onClick: () => navegar(`/alunos/${a.id}`) },
                              { rotulo: 'Registrar ocorrência', onClick: () => registro.abrir({ aluno: { id: a.id, nome: a.nome, matricula: a.matricula, turma: a.turma } }) },
                              coordenador && { rotulo: 'Transferir de turma', onClick: () => setTransferindo(a) },
                            ]} />
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
              {dados && <Pagination page={page} pageSize={PAGE} total={dados.total} onChange={setPage} rotulo="alunos" />}
            </Cartao>
            <AlunoResumoCard alunoId={selecionado} />
          </div>
        </>
      )}

      <FiltrarTurmasModal aberto={filtro} selecionadas={turmaIds} onFechar={() => setFiltro(false)} onAplicar={aplicarTurmas} />
      <NovoAlunoDrawer aberto={novo} turmaInicial={turmaIds.length === 1 ? turmaIds[0] : ''} onFechar={() => setNovo(false)} onSalvo={() => { setNovo(false); recarregar(); turmas.recarregar(); }} />
      <TransferirDialog aluno={transferindo} onFechar={() => setTransferindo(null)} onTransferido={() => { setTransferindo(null); recarregar(); turmas.recarregar(); }} />
    </Pagina>
  );
}
