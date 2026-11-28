import { useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { AlertTriangle, CheckCircle2, ChevronLeft, ChevronRight, Clock, Download, FileText, Funnel, Plus } from 'lucide-react';
import api from '../services/api';
import useFetch from '../hooks/useFetch';
import { useAuth } from '../contexts/AuthContext';
import { Pagina, CabecalhoPagina } from '../components/layout/Pagina';
import { useRegistroOcorrencia } from '../components/ocorrencias/RegistrarOcorrenciaContext';
import FiltrarTurmasModal from '../components/ocorrencias/FiltrarTurmasModal';
import ExportarRelatorioModal from '../components/ocorrencias/ExportarRelatorioModal';
import ListaOcorrencias from '../components/ocorrencias/ListaOcorrencias';
import KpiCard from '../components/painel/KpiCard';
import TurmaCard from '../components/painel/TurmaCard';
import PorTipo from '../components/painel/PorTipo';
import PrecisaAtencao from '../components/painel/PrecisaAtencao';
import Button from '../components/ui/Button';
import SelectFilter from '../components/ui/SelectFilter';
import { ErrorState } from '../components/ui/Estados';
import { Dialog } from '../components/ui/Overlay';
import { plural } from '../utils/formatadores';

export default function PainelPage() {
  const { usuario } = useAuth();
  const navegar = useNavigate();
  const registro = useRegistroOcorrencia();
  const [periodoDias, setPeriodoDias] = useState(30);
  const [filtro, setFiltro] = useState(false);
  const [relatorio, setRelatorio] = useState(false);
  const [enviado, setEnviado] = useState(false);
  const carrossel = useRef(null);

  const dep = [periodoDias, registro.versao];
  const resumo = useFetch(() => api.get('/painel/resumo', { params: { periodoDias } }).then((r) => r.data), dep);
  const turmas = useFetch(() => api.get('/painel/turmas', { params: { periodoDias } }).then((r) => r.data), dep);
  const atencao = useFetch(() => api.get('/painel/alunos-em-atencao', { params: { periodoDias } }).then((r) => r.data), dep);

  const k = resumo.dados?.kpis;
  const rolar = (dir) => carrossel.current?.scrollBy({ left: dir * 500, behavior: 'smooth' });
  const primeiroNome = usuario.nome.replace(/^(Prof\.|Profa\.)\s*/i, '').split(' ')[0];

  return (
    <Pagina>
      <CabecalhoPagina
        titulo={`Olá, ${primeiroNome}`}
        subtitulo={k ? `Você tem ${plural(k.ativas, 'ocorrência ativa', 'ocorrências ativas')} e ${plural(k.alunosEmAtencao, 'aluno', 'alunos')} em atenção.` : 'Carregando indicadores...'}
        acoes={<>
          <Button variante="secundario" icone={Funnel} onClick={() => setFiltro(true)}>Filtrar turma</Button>
          <Button variante="secundario" icone={Download} onClick={() => setRelatorio(true)}>Exportar relatório</Button>
          <Button icone={Plus} onClick={() => registro.abrir()}>Nova ocorrência</Button>
        </>}
      />

      {resumo.erro && !resumo.dados ? <ErrorState mensagem={resumo.erro} onTentarNovamente={resumo.recarregar} /> : (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <KpiCard rotulo="Total registrado" valor={k?.totalRegistrado} icone={FileText} tom="azul" rodape={k && `+${k.novasNoPeriodo} em ${periodoDias} dias`} nota="Ocorrências no ano letivo" />
          <KpiCard rotulo="Ocorrências ativas" valor={k?.ativas} icone={Clock} tom="ambar" rodape={k && `${k.alunosEmAtencao} em atenção`} nota="Alunos com padrão relevante" />
          <KpiCard rotulo="Arquivadas" valor={k?.arquivadas} icone={CheckCircle2} tom="verde" rodape={k && `${k.totalRegistrado ? Math.round((k.arquivadas / k.totalRegistrado) * 100) : 0}% do total`} nota="Preservadas no histórico" />
          <KpiCard rotulo="Alertas críticos" valor={k?.gravesAtivas} icone={AlertTriangle} tom="vermelho" destaque rodape="Ação imediata" nota="Graves ativas" />
        </div>
      )}

      <section className="mt-10" aria-labelledby="turmas-titulo">
        <div className="mb-4 flex flex-wrap items-end justify-between gap-3">
          <div>
            <h2 id="turmas-titulo" className="text-lg font-bold">Turmas em atenção</h2>
            <p className="text-xs text-muted">Turmas com mais ocorrências ativas nos últimos {periodoDias} dias</p>
          </div>
          <div className="flex items-center gap-2">
            <SelectFilter rotulo="Período" valor={periodoDias} onChange={(v) => setPeriodoDias(Number(v))} opcoes={[{ valor: 30, rotulo: '30 dias' }, { valor: 60, rotulo: '60 dias' }, { valor: 90, rotulo: '90 dias' }]} />
            <button onClick={() => navegar('/cadastros')} className="px-2 text-xs font-semibold text-brand hover:underline">Ver todas as turmas</button>
            <button onClick={() => rolar(-1)} aria-label="Turmas anteriores" className="rounded-full border border-line bg-white p-1.5 hover:bg-gray-50"><ChevronLeft size={16} /></button>
            <button onClick={() => rolar(1)} aria-label="Próximas turmas" className="rounded-full border border-line bg-white p-1.5 hover:bg-gray-50"><ChevronRight size={16} /></button>
          </div>
        </div>
        {turmas.erro && !turmas.dados ? <ErrorState mensagem={turmas.erro} onTentarNovamente={turmas.recarregar} /> : (
          <div ref={carrossel} className="scroll-hide flex snap-x gap-4 overflow-x-auto pb-2">
            {(turmas.dados ?? []).map((t, i) => <TurmaCard key={t.turmaId} turma={t} destaque={i === 0 && t.totalAtivas > 0} />)}
            {turmas.dados && !turmas.dados.length && <p className="py-6 text-sm text-muted">Nenhuma turma disponível.</p>}
          </div>
        )}
      </section>

      <div className="mt-8 grid items-start gap-6 lg:grid-cols-[1fr_340px]">
        <ListaOcorrencias pageSize={5} filtrosExtras={false} colunas={['aluno', 'situacao', 'acoes']} />
        <div className="space-y-6">
          <PorTipo dados={resumo.dados} />
          <PrecisaAtencao alunos={atencao.dados} />
        </div>
      </div>

      <FiltrarTurmasModal aberto={filtro} somenteAtivas onFechar={() => setFiltro(false)} onAplicar={(ids) => { setFiltro(false); navegar(`/cadastros?turmas=${ids.join(',')}`); }} />
      <ExportarRelatorioModal aberto={relatorio} onFechar={() => setRelatorio(false)} onEnviado={() => { setRelatorio(false); setEnviado(true); }} />
      <Dialog aberto={enviado} titulo="Informação" onFechar={() => setEnviado(false)} larguraCls="max-w-sm">
        <div className="flex flex-col items-center gap-3 text-center">
          <CheckCircle2 size={36} className="text-brand" />
          <p className="text-sm font-medium">Relatório enviado com sucesso.</p>
          <Button onClick={() => setEnviado(false)} data-autofocus className="w-24">OK</Button>
        </div>
      </Dialog>
    </Pagina>
  );
}
