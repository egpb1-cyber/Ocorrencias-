import { useRef, useState } from 'react';
import { Download, FileText, UploadCloud, X } from 'lucide-react';
import api, { baixarArquivo, lerErro } from '../../services/api';
import useFetch from '../../hooks/useFetch';
import { useToast } from '../../contexts/ToastContext';
import { formatarDataHora, tamanhoArquivo } from '../../utils/formatadores';
import { Dialog } from '../ui/Overlay';
import Button from '../ui/Button';

const EXTENSOES = ['pdf', 'doc', 'docx', 'xls', 'xlsx', 'csv', 'txt', 'png', 'jpg', 'jpeg'];
const LIMITE = 10 * 1024 * 1024;

/** "Exportar Relatório": o usuário anexa um arquivo e clica em "Enviar Relatório". */
export default function ExportarRelatorioModal({ aberto, onFechar, onEnviado }) {
  const toast = useToast();
  const entrada = useRef(null);
  const [arquivo, setArquivo] = useState(null);
  const [arrastando, setArrastando] = useState(false);
  const [erro, setErro] = useState('');
  const [enviando, setEnviando] = useState(false);
  const { dados: enviados, recarregar } = useFetch(() => api.get('/relatorios').then((r) => r.data), [aberto], { ativo: aberto });

  const limpar = () => { setArquivo(null); setErro(''); if (entrada.current) entrada.current.value = ''; };
  const fechar = () => { limpar(); onFechar(); };

  function escolher(f) {
    if (!f) return;
    const ext = f.name.split('.').pop().toLowerCase();
    if (!EXTENSOES.includes(ext)) return setErro(`Tipo não permitido. Use: ${EXTENSOES.join(', ')}.`);
    if (f.size > LIMITE) return setErro('O arquivo excede o limite de 10 MB.');
    setErro(''); setArquivo(f);
  }

  async function enviar() {
    const form = new FormData();
    form.append('arquivo', arquivo);
    setEnviando(true);
    try {
      await api.post('/relatorios', form);
      limpar(); recarregar(); onEnviado();
    } catch (e) { setErro(lerErro(e).mensagem); } finally { setEnviando(false); }
  }

  return (
    <Dialog
      aberto={aberto} titulo="Exportar Relatório" subtitulo="Anexe o relatório (até 10 MB) e envie." onFechar={fechar} larguraCls="max-w-lg"
      acao={<button onClick={limpar} className="text-xs font-semibold text-brand hover:underline">Limpar tudo</button>}
    >
      <input ref={entrada} type="file" hidden accept={EXTENSOES.map((e) => `.${e}`).join(',')} onChange={(e) => escolher(e.target.files[0])} />
      {arquivo ? (
        <div className="flex items-center gap-3 rounded-xl border border-green-200 bg-brand-soft px-4 py-3">
          <FileText className="text-brand" size={22} />
          <div className="min-w-0 flex-1"><p className="truncate text-sm font-semibold">{arquivo.name}</p><p className="text-xs text-muted">{tamanhoArquivo(arquivo.size)}</p></div>
          <button onClick={limpar} aria-label="Remover arquivo" className="text-muted hover:text-ink"><X size={16} /></button>
        </div>
      ) : (
        <button
          type="button" onClick={() => entrada.current.click()}
          onDragOver={(e) => { e.preventDefault(); setArrastando(true); }} onDragLeave={() => setArrastando(false)}
          onDrop={(e) => { e.preventDefault(); setArrastando(false); escolher(e.dataTransfer.files[0]); }}
          className={`flex w-full items-center justify-center gap-2 rounded-xl border-2 border-dashed px-4 py-7 text-sm transition-colors ${arrastando ? 'border-brand bg-brand-soft' : 'border-gray-300 hover:bg-gray-50'}`}
        >
          <UploadCloud size={18} className="text-muted" />
          <span className="text-muted">Arraste arquivos ou <b className="text-brand">clique para enviar</b></span>
        </button>
      )}
      {erro && <p role="alert" className="mt-2 text-xs font-medium text-red-600">{erro}</p>}

      <div className="mt-5 flex justify-center">
        <Button onClick={enviar} disabled={!arquivo} carregando={enviando}>Enviar Relatório</Button>
      </div>

      {!!enviados?.length && (
        <div className="mt-6 border-t border-line pt-4">
          <p className="mb-2 text-[11px] font-semibold uppercase tracking-wider text-muted">Relatórios enviados</p>
          <ul className="space-y-1.5">
            {enviados.slice(0, 5).map((r) => (
              <li key={r.id} className="flex items-center gap-3 rounded-lg px-2 py-1.5 text-sm hover:bg-gray-50">
                <FileText size={16} className="text-muted" />
                <span className="min-w-0 flex-1"><span className="block truncate font-medium">{r.nome}</span><span className="block text-xs text-muted">{r.enviadoPor?.nome} · {formatarDataHora(r.enviadoEm)}</span></span>
                <button onClick={() => baixarArquivo(`/relatorios/${r.id}/download`, r.nome).catch(() => toast.erro('Não foi possível baixar o arquivo.'))} aria-label={`Baixar ${r.nome}`} className="rounded p-1.5 text-muted hover:bg-gray-100 hover:text-brand"><Download size={16} /></button>
              </li>
            ))}
          </ul>
        </div>
      )}
    </Dialog>
  );
}
