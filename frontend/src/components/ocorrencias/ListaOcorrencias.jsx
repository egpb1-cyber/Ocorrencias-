import { useEffect, useState } from 'react';
import api from '../../services/api';
import useFetch from '../../hooks/useFetch';
import { useRegistroOcorrencia } from './RegistrarOcorrenciaContext';
import useAcoesOcorrencia from './useAcoesOcorrencia';
import OcorrenciasTable from './OcorrenciasTable';
import Pagination from '../ui/Pagination';
import SearchInput from '../ui/SearchInput';
import SelectFilter from '../ui/SelectFilter';
import Tabs from '../ui/Tabs';
import { Cartao } from '../ui/Estados';
import { GRAVIDADES, TIPOS } from '../../utils/constantes';

/**
 * Cartão completo de listagem: abas (Ativas/Arquivadas/Todas), busca, filtros opcionais,
 * tabela e paginação. Usado no Painel, em Ocorrências e na Ficha do aluno.
 */
export default function ListaOcorrencias({ endpoint = '/ocorrencias', pageSize = 10, filtrosExtras = true, busca = true, colunas, vazio, parametros = {}, titulo }) {
  const registro = useRegistroOcorrencia();
  const [f, setF] = useState({ situacao: 'ativas', q: '', tipo: '', gravidade: '', page: 1 });
  const mudar = (parte) => setF((x) => ({ ...x, page: 1, ...parte }));
  const chave = JSON.stringify(parametros);
  useEffect(() => { setF((x) => ({ ...x, page: 1 })); }, [chave]);

  const params = { ...parametros, situacao: f.situacao, page: f.page, pageSize, ...(f.q && { q: f.q }), ...(f.tipo && { tipo: f.tipo }), ...(f.gravidade && { gravidade: f.gravidade }) };
  const { dados, carregando, erro, recarregar } = useFetch(() => api.get(endpoint, { params }).then((r) => r.data), [JSON.stringify(params), registro.versao, endpoint]);
  const { acoes, dialogos } = useAcoesOcorrencia({ onMudou: () => { registro.recarregar(); } });

  return (
    <Cartao>
      <div className="flex flex-wrap items-center justify-between gap-3 p-4">
        <div className="flex items-center gap-4">
          {titulo && <h2 className="font-bold">{titulo}</h2>}
          <Tabs valor={f.situacao} onChange={(situacao) => mudar({ situacao })} abas={[{ valor: 'ativas', rotulo: 'Ativas' }, { valor: 'arquivadas', rotulo: 'Arquivadas' }, { valor: 'todas', rotulo: 'Todas' }]} />
        </div>
        <div className="flex flex-wrap items-center gap-2">
          {filtrosExtras && (
            <>
              <SelectFilter rotulo="Tipo" valor={f.tipo} onChange={(tipo) => mudar({ tipo })} opcoes={[{ valor: '', rotulo: 'Todos' }, ...TIPOS.map((t) => ({ valor: t.valor, rotulo: t.rotulo }))]} />
              <SelectFilter rotulo="Gravidade" valor={f.gravidade} onChange={(gravidade) => mudar({ gravidade })} opcoes={[{ valor: '', rotulo: 'Todas' }, ...GRAVIDADES.map((g) => ({ valor: g.valor, rotulo: g.rotulo }))]} />
            </>
          )}
          {busca && <SearchInput valor={f.q} onChange={(q) => mudar({ q })} placeholder="Buscar aluno ou matrícula..." className="w-64" />}
        </div>
      </div>
      <OcorrenciasTable itens={dados?.itens} carregando={carregando} erro={erro} onRecarregar={recarregar} colunas={colunas} acoes={acoes} vazio={vazio} />
      {dados && <Pagination page={f.page} pageSize={pageSize} total={dados.total} onChange={(page) => setF((x) => ({ ...x, page }))} />}
      {dialogos}
    </Cartao>
  );
}
