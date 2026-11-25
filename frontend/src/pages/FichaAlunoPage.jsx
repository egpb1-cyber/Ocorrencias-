import { useParams } from 'react-router-dom';
import api from '../services/api';
import useFetch from '../hooks/useFetch';
import { CabecalhoPagina, Pagina } from '../components/layout/Pagina';
import { useRegistroOcorrencia } from '../components/ocorrencias/RegistrarOcorrenciaContext';
import AlunoResumoCard from '../components/alunos/AlunoResumoCard';
import ListaOcorrencias from '../components/ocorrencias/ListaOcorrencias';
import { ErrorState } from '../components/ui/Estados';
import { plural } from '../utils/formatadores';

/** Ficha completa: todas as ocorrências do aluno (ativas e arquivadas), com a turma de cada registro. */
export default function FichaAlunoPage() {
  const { id } = useParams();
  const registro = useRegistroOcorrencia();
  const { dados, erro, recarregar } = useFetch(() => api.get(`/alunos/${id}`).then((r) => r.data), [id, registro.versao]);

  if (erro && !dados) return <Pagina><ErrorState mensagem={erro} onTentarNovamente={recarregar} /></Pagina>;
  return (
    <Pagina>
      <CabecalhoPagina
        trilha={[['Cadastros', '/cadastros'], ['Alunos', '/cadastros'], [dados?.nome ?? '...']]}
        titulo={dados?.nome ?? 'Ficha do aluno'}
        subtitulo={dados && `${plural(dados.resumo.totalAtivas, 'ocorrência ativa', 'ocorrências ativas')} · ${plural(dados.resumo.graves, 'grave', 'graves')} · ${dados.situacao === 'atencao' ? 'em atenção' : 'situação regular'}`}
      />
      <div className="grid items-start gap-6 lg:grid-cols-[340px_1fr]">
        <AlunoResumoCard alunoId={id} ocultarFicha />
        <ListaOcorrencias endpoint={`/alunos/${id}/ocorrencias`} parametros={{}} busca={false} colunas={['turma', 'situacao', 'acoes']} vazio="Este aluno não tem ocorrências neste filtro." />
      </div>
    </Pagina>
  );
}
