import { useState } from 'react';
import { useRegistroOcorrencia } from './RegistrarOcorrenciaContext';
import ArquivarDialog from './ArquivarDialog';
import DetalheDialog from './DetalheDialog';

/** Liga o menu ⋮ (Ver detalhes · Arquivar · Registrar correção) e renderiza os diálogos correspondentes. */
export default function useAcoesOcorrencia({ onMudou }) {
  const registro = useRegistroOcorrencia();
  const [detalhe, setDetalhe] = useState(null);
  const [arquivando, setArquivando] = useState(null);

  const acoes = (o) => [
    { rotulo: 'Ver detalhes', onClick: () => setDetalhe(o) },
    !o.arquivada && { rotulo: 'Arquivar', onClick: () => setArquivando(o), perigo: true },
    { rotulo: 'Registrar correção', onClick: () => registro.abrir({ aluno: { id: o.aluno.id, nome: o.aluno.nome, matricula: o.aluno.matricula, turma: o.turma }, referenciaId: o.id }) },
  ];

  const dialogos = (
    <>
      <DetalheDialog ocorrencia={detalhe} onFechar={() => setDetalhe(null)} />
      <ArquivarDialog ocorrencia={arquivando} onFechar={() => setArquivando(null)} onArquivada={() => { setArquivando(null); onMudou(); }} />
    </>
  );
  return { acoes, dialogos };
}
