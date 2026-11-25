import Avatar from '../ui/Avatar';
import { GravidadeBadge, SituacaoBadge } from '../ui/Badges';
import MenuAcoes from '../ui/MenuAcoes';
import { EmptyState, ErrorState, Skeleton } from '../ui/Estados';
import { rotuloTipo } from '../../utils/constantes';
import { formatarData } from '../../utils/formatadores';

const Th = ({ children, className = '' }) => <th scope="col" className={`px-5 py-3 text-left text-[11px] font-semibold uppercase tracking-wider text-muted ${className}`}>{children}</th>;

/**
 * Tabela única reutilizada em Painel, Ocorrências, Ficha do aluno e Meu histórico.
 * `colunas`: 'aluno' | 'turma' | 'situacao' | 'acoes' controlam o que aparece.
 */
export default function OcorrenciasTable({ itens, carregando, erro, onRecarregar, colunas = ['aluno', 'situacao', 'acoes'], acoes, vazio = 'Não há ocorrências para os critérios selecionados.' }) {
  if (carregando && !itens) return <Skeleton />;
  if (erro && !itens) return <ErrorState mensagem={erro} onTentarNovamente={onRecarregar} />;
  if (!itens?.length) return <EmptyState mensagem={vazio} />;

  const tem = (c) => colunas.includes(c);
  return (
    <div className={`overflow-x-auto ${carregando ? 'opacity-60 transition-opacity' : ''}`}>
      <table className="w-full min-w-[720px] text-sm">
        <thead className="border-y border-line bg-gray-50/60">
          <tr>
            {tem('aluno') && <Th>Aluno</Th>}
            <Th>Ocorrência</Th>
            {tem('turma') && <Th>Turma</Th>}
            <Th>Data</Th>
            <Th>Gravidade</Th>
            {tem('situacao') && <Th>Situação</Th>}
            {tem('acoes') && <Th><span className="sr-only">Ações</span></Th>}
          </tr>
        </thead>
        <tbody className="divide-y divide-line">
          {itens.map((o) => (
            <tr key={o.id} className="hover:bg-gray-50/60">
              {tem('aluno') && (
                <td className="px-5 py-3">
                  <div className="flex items-center gap-3">
                    <Avatar nome={o.aluno.nome} />
                    <div><p className="whitespace-nowrap font-semibold">{o.aluno.nome}</p><p className="text-xs text-muted">Turma {o.turma.nome}</p></div>
                  </div>
                </td>
              )}
              <td className="max-w-[320px] px-5 py-3">
                <p className="truncate font-medium" title={o.descricao}>{o.descricao}</p>
                <p className="text-xs text-muted">{rotuloTipo(o.tipo)}</p>
              </td>
              {tem('turma') && <td className="px-5 py-3 text-muted">{o.turma.nome}</td>}
              <td className="whitespace-nowrap px-5 py-3 text-muted">{formatarData(o.data)}</td>
              <td className="px-5 py-3"><GravidadeBadge gravidade={o.gravidade} /></td>
              {tem('situacao') && <td className="px-5 py-3"><SituacaoBadge arquivada={o.arquivada} /></td>}
              {tem('acoes') && (
                <td className="px-5 py-3 text-right">
                  <MenuAcoes rotulo={`Ações para a ocorrência de ${o.aluno.nome}`} itens={acoes(o)} />
                </td>
              )}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
