import Campo from './Campo';

/** Campo de texto com ícone à esquerda e ação opcional à direita (ex.: "Mostrar"). */
export default function TextField({ rotulo, obrigatorio, erro, dica, icone: Icone, acaoDireita, className = '', ...props }) {
  return (
    <Campo rotulo={rotulo} obrigatorio={obrigatorio} erro={erro} dica={dica} className={className}>
      {(a11y) => (
        <div className={`flex h-11 items-center gap-2 rounded-lg border bg-white px-3 transition-colors focus-within:border-brand focus-within:ring-2 focus-within:ring-brand/20 ${erro ? 'border-red-400' : 'border-line'}`}>
          {Icone && <Icone size={16} className="shrink-0 text-muted" />}
          <input {...a11y} {...props} className="h-full min-w-0 flex-1 bg-transparent text-sm outline-none placeholder:text-gray-400" />
          {acaoDireita}
        </div>
      )}
    </Campo>
  );
}
