import { Plus } from 'lucide-react';
import { CabecalhoPagina, Pagina } from '../components/layout/Pagina';
import { useRegistroOcorrencia } from '../components/ocorrencias/RegistrarOcorrenciaContext';
import ListaOcorrencias from '../components/ocorrencias/ListaOcorrencias';
import Button from '../components/ui/Button';

export default function OcorrenciasPage() {
  const registro = useRegistroOcorrencia();
  return (
    <Pagina>
      <CabecalhoPagina
        titulo="Ocorrências" subtitulo="Consulte, filtre e arquive. Registros nunca são excluídos nem editados."
        acoes={<Button icone={Plus} onClick={() => registro.abrir()}>Nova ocorrência</Button>}
      />
      <ListaOcorrencias pageSize={10} colunas={['aluno', 'situacao', 'acoes']} />
    </Pagina>
  );
}
