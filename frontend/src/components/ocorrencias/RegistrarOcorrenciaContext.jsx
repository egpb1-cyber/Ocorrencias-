import { createContext, useCallback, useContext, useMemo, useState } from 'react';
import RegistrarOcorrenciaDrawer from './RegistrarOcorrenciaDrawer';
import { Dialog } from '../ui/Overlay';
import Button from '../ui/Button';
import { CheckCircle2 } from 'lucide-react';

const Ctx = createContext(null);
export const useRegistroOcorrencia = () => useContext(Ctx);

/**
 * Mantém o drawer "Registrar ocorrência" disponível em qualquer página.
 * `versao` muda a cada registro — as páginas usam como dependência para recarregar a lista.
 */
export function RegistroOcorrenciaProvider({ children }) {
  const [drawer, setDrawer] = useState({ aberto: false, aluno: null, referenciaId: null });
  const [sucesso, setSucesso] = useState(false);
  const [versao, setVersao] = useState(0);

  const abrir = useCallback((opcoes = {}) => setDrawer({ aberto: true, aluno: opcoes.aluno ?? null, referenciaId: opcoes.referenciaId ?? null }), []);
  const fechar = useCallback(() => setDrawer((d) => ({ ...d, aberto: false })), []);
  const valor = useMemo(() => ({ abrir, versao, recarregar: () => setVersao((v) => v + 1) }), [abrir, versao]);

  return (
    <Ctx.Provider value={valor}>
      {children}
      <RegistrarOcorrenciaDrawer
        aberto={drawer.aberto} alunoInicial={drawer.aluno} referenciaId={drawer.referenciaId} onFechar={fechar}
        onRegistrada={() => { fechar(); setSucesso(true); setVersao((v) => v + 1); }}
      />
      <Dialog aberto={sucesso} titulo="Informação" onFechar={() => setSucesso(false)} larguraCls="max-w-sm">
        <div className="flex flex-col items-center gap-3 text-center">
          <CheckCircle2 size={36} className="text-brand" />
          <p className="text-sm font-medium">Ocorrência registrada com sucesso.</p>
          <Button onClick={() => setSucesso(false)} data-autofocus className="w-24">OK</Button>
        </div>
      </Dialog>
    </Ctx.Provider>
  );
}
