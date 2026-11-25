import { rotuloGravidade } from '../../utils/constantes';

const base = 'inline-flex items-center gap-1.5 whitespace-nowrap rounded-full px-2.5 py-0.5 text-xs font-semibold';

export function GravidadeBadge({ gravidade }) {
  const cls = { leve: 'bg-leve-bg text-leve', media: 'bg-media-bg text-media', grave: 'bg-grave-bg text-grave' }[gravidade];
  return <span className={`${base} ${cls}`}>{rotuloGravidade(gravidade)}</span>;
}

export function SituacaoBadge({ arquivada }) {
  return arquivada
    ? <span className={`${base} bg-arq-bg text-arq`}><i className="h-1.5 w-1.5 rounded-full bg-gray-400" />Arquivada</span>
    : <span className={`${base} bg-ativa-bg text-ativa`}><i className="h-1.5 w-1.5 rounded-full bg-blue-500" />Ativa</span>;
}

export function SituacaoAlunoBadge({ situacao }) {
  return situacao === 'atencao'
    ? <span className={`${base} bg-media-bg text-media`}><i className="h-1.5 w-1.5 rounded-full bg-amber-500" />Em atenção</span>
    : <span className={`${base} bg-leve-bg text-leve`}><i className="h-1.5 w-1.5 rounded-full bg-green-600" />Regular</span>;
}
