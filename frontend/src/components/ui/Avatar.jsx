import { iniciais } from '../../utils/formatadores';

const CORES = ['bg-blue-100 text-blue-800', 'bg-amber-100 text-amber-800', 'bg-pink-100 text-pink-800', 'bg-rose-100 text-rose-800', 'bg-emerald-100 text-emerald-800', 'bg-violet-100 text-violet-800', 'bg-cyan-100 text-cyan-800'];

/** Iniciais com cor pastel determinística (mesmo nome → mesma cor). */
export default function Avatar({ nome, tamanho = 36 }) {
  const cor = CORES[[...nome].reduce((s, c) => s + c.charCodeAt(0), 0) % CORES.length];
  return (
    <span aria-hidden="true" style={{ width: tamanho, height: tamanho, fontSize: tamanho * 0.36 }} className={`inline-flex shrink-0 items-center justify-center rounded-full font-bold ${cor}`}>
      {iniciais(nome)}
    </span>
  );
}
