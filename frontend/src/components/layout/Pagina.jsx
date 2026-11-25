import { Link } from 'react-router-dom';

export function Pagina({ children }) {
  return <main className="mx-auto w-full max-w-[1280px] px-6 pb-16 pt-8">{children}</main>;
}

export function CabecalhoPagina({ titulo, subtitulo, trilha, acoes }) {
  return (
    <div className="mb-6 flex flex-wrap items-end justify-between gap-4">
      <div>
        {trilha && (
          <p className="mb-2 text-xs text-muted">
            {trilha.map(([rotulo, to], i) => (
              <span key={rotulo}>
                {i > 0 && <span className="mx-1.5">/</span>}
                {to ? <Link to={to} className="hover:underline">{rotulo}</Link> : <span className="font-medium text-brand">{rotulo}</span>}
              </span>
            ))}
          </p>
        )}
        <h1 className="text-[26px] font-extrabold leading-tight tracking-tight">{titulo}</h1>
        {subtitulo && <p className="mt-1 text-sm text-muted">{subtitulo}</p>}
      </div>
      {acoes && <div className="flex flex-wrap items-center gap-2">{acoes}</div>}
    </div>
  );
}
