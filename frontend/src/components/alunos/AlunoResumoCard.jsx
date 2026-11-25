import { Link } from 'react-router-dom';
import { Plus } from 'lucide-react';
import api from '../../services/api';
import useFetch from '../../hooks/useFetch';
import { useRegistroOcorrencia } from '../ocorrencias/RegistrarOcorrenciaContext';
import Avatar from '../ui/Avatar';
import Button from '../ui/Button';
import { SituacaoAlunoBadge } from '../ui/Badges';
import { Cartao, ErrorState, Skeleton } from '../ui/Estados';
import { formatarData } from '../../utils/formatadores';
import { rotuloGravidade, rotuloTipo } from '../../utils/constantes';

const PONTO = { leve: 'bg-green-500', media: 'bg-amber-500', grave: 'bg-red-500' };

/** Cartão-resumo do aluno: contadores, histórico recente e ações (Cadastros e Ficha). */
export default function AlunoResumoCard({ alunoId, ocultarFicha = false }) {
  const registro = useRegistroOcorrencia();
  const dep = [alunoId, registro.versao];
  const aluno = useFetch(() => api.get(`/alunos/${alunoId}`).then((r) => r.data), dep, { ativo: !!alunoId });
  const hist = useFetch(() => api.get(`/alunos/${alunoId}/ocorrencias`, { params: { pageSize: 3 } }).then((r) => r.data), dep, { ativo: !!alunoId });

  if (!alunoId) return <Cartao className="p-6 text-center text-sm text-muted">Selecione um aluno para ver o resumo.</Cartao>;
  if (aluno.carregando && !aluno.dados) return <Cartao><Skeleton linhas={4} /></Cartao>;
  if (aluno.erro && !aluno.dados) return <Cartao><ErrorState mensagem={aluno.erro} onTentarNovamente={aluno.recarregar} /></Cartao>;
  const a = aluno.dados;
  if (!a) return null;

  return (
    <Cartao className="p-5">
      <div className="flex items-center gap-3">
        <Avatar nome={a.nome} tamanho={52} />
        <div className="min-w-0">
          <h2 className="truncate font-bold">{a.nome}</h2>
          <p className="text-xs text-muted">Matrícula {a.matricula} · Turma {a.turma.nome}</p>
          <div className="mt-1"><SituacaoAlunoBadge situacao={a.situacao} /></div>
        </div>
      </div>

      <div className="mt-5 grid grid-cols-3 gap-2 text-center">
        <div className="rounded-lg bg-gray-50 p-3"><p className="text-xl font-extrabold">{a.resumo.totalAtivas}</p><p className="text-[11px] text-muted">Ativas</p></div>
        <div className="rounded-lg bg-red-50 p-3"><p className="text-xl font-extrabold text-red-700">{a.resumo.graves}</p><p className="text-[11px] text-muted">Graves</p></div>
        <div className="rounded-lg bg-gray-50 p-3"><p className="text-xl font-extrabold">{a.resumo.arquivadas}</p><p className="text-[11px] text-muted">Arquivadas</p></div>
      </div>

      <h3 className="mb-3 mt-5 text-sm font-bold">Histórico recente</h3>
      {hist.dados && !hist.dados.itens.length && <p className="text-sm text-muted">Nenhuma ocorrência ativa.</p>}
      <ul className="space-y-3">
        {(hist.dados?.itens ?? []).map((o) => (
          <li key={o.id} className="flex gap-3">
            <i className={`mt-1.5 h-2 w-2 shrink-0 rounded-full ${PONTO[o.gravidade]}`} />
            <div className="min-w-0">
              <p className="truncate text-sm font-medium" title={o.descricao}>{o.descricao}</p>
              <p className="text-xs text-muted">{formatarData(o.data)} · {rotuloGravidade(o.gravidade)} · {rotuloTipo(o.tipo)}</p>
            </div>
          </li>
        ))}
      </ul>

      <div className="mt-5 space-y-2">
        <Button icone={Plus} className="w-full" onClick={() => registro.abrir({ aluno: { id: a.id, nome: a.nome, matricula: a.matricula, turma: a.turma } })}>Registrar ocorrência</Button>
        {!ocultarFicha && <Link to={`/alunos/${a.id}`} className="flex h-10 w-full items-center justify-center rounded-lg border border-line text-sm font-semibold hover:bg-gray-50">Ver ficha completa</Link>}
      </div>
    </Cartao>
  );
}
