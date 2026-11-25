import { AlertTriangle, Inbox } from 'lucide-react';
import Button from './Button';

export function EmptyState({ mensagem, icone: Icone = Inbox }) {
  return (
    <div className="flex flex-col items-center gap-2 px-6 py-14 text-center text-muted">
      <Icone size={28} className="text-gray-300" />
      <p className="text-sm">{mensagem}</p>
    </div>
  );
}

export function ErrorState({ mensagem, onTentarNovamente }) {
  return (
    <div role="alert" className="flex flex-col items-center gap-3 px-6 py-12 text-center">
      <AlertTriangle size={28} className="text-red-400" />
      <p className="text-sm text-muted">{mensagem}</p>
      {onTentarNovamente && <Button variante="secundario" onClick={onTentarNovamente}>Tentar novamente</Button>}
    </div>
  );
}

export function Skeleton({ linhas = 5 }) {
  return (
    <div className="space-y-3 p-5" aria-busy="true" aria-label="Carregando">
      {Array.from({ length: linhas }, (_, i) => (
        <div key={i} className="flex animate-pulse items-center gap-3">
          <div className="h-9 w-9 rounded-full bg-gray-100" />
          <div className="flex-1 space-y-2"><div className="h-3 w-1/3 rounded bg-gray-100" /><div className="h-3 w-1/2 rounded bg-gray-100" /></div>
        </div>
      ))}
    </div>
  );
}

export const Cartao = ({ className = '', children, ...p }) => (
  <section {...p} className={`rounded-card border border-line bg-white shadow-sm ${className}`}>{children}</section>
);
