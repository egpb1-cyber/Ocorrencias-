import Campo, { classeControle } from './Campo';

/** Select de formulário (largura total, com rótulo e erro). */
export default function FormSelect({ rotulo, obrigatorio, erro, opcoes, placeholder = 'Selecione...', value, onChange, ...props }) {
  return (
    <Campo rotulo={rotulo} obrigatorio={obrigatorio} erro={erro}>
      {(a11y) => (
        <select {...a11y} {...props} value={value ?? ''} onChange={(e) => onChange(e.target.value)} className={`${classeControle(erro)} ${value ? '' : 'text-gray-400'}`}>
          <option value="">{placeholder}</option>
          {opcoes.map((o) => <option key={o.valor} value={o.valor} className="text-ink">{o.rotulo}</option>)}
        </select>
      )}
    </Campo>
  );
}
