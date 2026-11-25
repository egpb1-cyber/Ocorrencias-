import { useState } from 'react';
import api from '../services/api';
import useFetch from '../hooks/useFetch';
import { CabecalhoPagina, Pagina } from '../components/layout/Pagina';
import OcorrenciasTable from '../components/ocorrencias/OcorrenciasTable';
import DetalheDialog from '../components/ocorrencias/DetalheDialog';
import Pagination from '../components/ui/Pagination';
import Tabs from '../components/ui/Tabs';
import { Cartao } from '../components/ui/Estados';

export default function MeuHistoricoPage() {
  const [situacao, setSituacao] = useState('ativas');
  const [page, setPage] = useState(1);
  const [detalhe, setDetalhe] = useState(null);
  const { dados, carregando, erro, recarregar } = useFetch(() => api.get('/me/ocorrencias', { params: { situacao, page, pageSize: 10 } }).then((r) => r.data), [situacao, page]);

  return (
    <Pagina>
      <CabecalhoPagina titulo="Meu histórico" subtitulo={dados ? `${dados.aluno.nome} · Matrícula ${dados.aluno.matricula} · Turma ${dados.aluno.turmaAtual.nome}` : 'Suas ocorrências registradas'} />
      <Cartao>
        <div className="p-4">
          <Tabs valor={situacao} onChange={(v) => { setSituacao(v); setPage(1); }} abas={[{ valor: 'ativas', rotulo: 'Ativas' }, { valor: 'arquivadas', rotulo: 'Arquivadas' }, { valor: 'todas', rotulo: 'Todas' }]} />
        </div>
        <OcorrenciasTable itens={dados?.itens} carregando={carregando} erro={erro} onRecarregar={recarregar} colunas={['situacao', 'acoes']} vazio="Você não tem ocorrências neste filtro." acoes={(o) => [{ rotulo: 'Ver detalhes', onClick: () => setDetalhe(o) }]} />
        {dados && <Pagination page={page} pageSize={10} total={dados.total} onChange={setPage} />}
      </Cartao>
      <DetalheDialog ocorrencia={detalhe} onFechar={() => setDetalhe(null)} />
    </Pagina>
  );
}
