import { Dialog } from '../ui/Overlay';
import Button from '../ui/Button';
import { GravidadeBadge, SituacaoBadge } from '../ui/Badges';
import { rotuloTipo } from '../../utils/constantes';
import { formatarData, formatarDataHora } from '../../utils/formatadores';

const Linha = ({ rotulo, children }) => (
  <div className="grid grid-cols-[130px_1fr] gap-3 py-2 text-sm"><dt className="text-muted">{rotulo}</dt><dd className="font-medium">{children}</dd></div>
);

export default function DetalheDialog({ ocorrencia: o, onFechar }) {
  return (
    <Dialog aberto={!!o} titulo="Detalhes da ocorrência" onFechar={onFechar} larguraCls="max-w-lg" rodape={<Button variante="secundario" onClick={onFechar}>Fechar</Button>}>
      {o && (
        <dl className="divide-y divide-line">
          <Linha rotulo="Aluno">{o.aluno.nome} <span className="font-normal text-muted">({o.aluno.matricula})</span></Linha>
          <Linha rotulo="Turma registrada">{o.turma.nome}</Linha>
          <Linha rotulo="Tipo">{rotuloTipo(o.tipo)}</Linha>
          <Linha rotulo="Gravidade"><GravidadeBadge gravidade={o.gravidade} /></Linha>
          <Linha rotulo="Data do ocorrido">{formatarData(o.data)}</Linha>
          <Linha rotulo="Descrição"><span className="whitespace-pre-wrap font-normal">{o.descricao}</span></Linha>
          <Linha rotulo="Registrada por">{o.criadoPor.nome} <span className="font-normal text-muted">em {formatarDataHora(o.criadoEm)}</span></Linha>
          <Linha rotulo="Situação"><SituacaoBadge arquivada={o.arquivada} /></Linha>
          {o.arquivada && o.arquivamento && (
            <div className="my-3 rounded-lg border border-line bg-gray-50 p-3 text-sm">
              <p className="font-semibold">Arquivada por {o.arquivamento.por?.nome} em {formatarDataHora(o.arquivamento.em)}</p>
              <p className="mt-1 text-muted">Motivo: {o.arquivamento.motivo}</p>
            </div>
          )}
        </dl>
      )}
    </Dialog>
  );
}
