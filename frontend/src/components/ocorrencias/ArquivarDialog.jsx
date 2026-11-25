import { useEffect, useState } from 'react';
import api, { lerErro } from '../../services/api';
import { useToast } from '../../contexts/ToastContext';
import { Dialog } from '../ui/Overlay';
import Button from '../ui/Button';
import Campo, { classeControle } from '../ui/Campo';
import { rotuloTipo } from '../../utils/constantes';
import { formatarData } from '../../utils/formatadores';

export default function ArquivarDialog({ ocorrencia, onFechar, onArquivada }) {
  const toast = useToast();
  const [motivo, setMotivo] = useState('');
  const [erro, setErro] = useState('');
  const [enviando, setEnviando] = useState(false);

  useEffect(() => { setMotivo(''); setErro(''); }, [ocorrencia]);

  async function arquivar() {
    if (!motivo.trim()) return setErro('Informe o motivo do arquivamento.');
    setEnviando(true);
    try {
      await api.post(`/ocorrencias/${ocorrencia.id}/arquivamento`, { motivo: motivo.trim() });
      toast.sucesso('Ocorrência arquivada. O registro original foi preservado.');
      onArquivada();
    } catch (e) {
      const { mensagem, campos } = lerErro(e);
      setErro(campos.motivo ?? mensagem);
    } finally { setEnviando(false); }
  }

  return (
    <Dialog
      aberto={!!ocorrencia} titulo="Arquivar ocorrência" onFechar={onFechar}
      subtitulo="O arquivamento não exclui o registro: o original continua visível no histórico."
      rodape={<><Button variante="secundario" onClick={onFechar}>Cancelar</Button><Button variante="perigo" onClick={arquivar} carregando={enviando}>Arquivar</Button></>}
    >
      {ocorrencia && (
        <div className="space-y-4">
          <div className="rounded-lg bg-gray-50 p-3 text-sm">
            <p className="font-semibold">{ocorrencia.aluno.nome} · {rotuloTipo(ocorrencia.tipo)}</p>
            <p className="text-muted">{formatarData(ocorrencia.data)} — {ocorrencia.descricao}</p>
          </div>
          <Campo rotulo="Motivo do arquivamento" obrigatorio erro={erro}>
            {(a11y) => (
              <>
                <textarea {...a11y} data-autofocus value={motivo} maxLength={500} rows={4} onChange={(e) => { setMotivo(e.target.value); setErro(''); }} className={`${classeControle(erro)} h-auto resize-none py-2.5`} />
                <p className="mt-1 text-right text-xs text-muted">{motivo.length}/500</p>
              </>
            )}
          </Campo>
        </div>
      )}
    </Dialog>
  );
}
