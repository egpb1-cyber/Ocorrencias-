import Button from './Button';

export default function Pagination({ page, pageSize, total, onChange, rotulo = 'registros' }) {
  const ate = Math.min(page * pageSize, total);
  const exibindo = total === 0 ? 0 : ate - (page - 1) * pageSize;
  return (
    <div className="flex items-center justify-between gap-3 border-t border-line px-5 py-3 text-sm text-muted">
      <span>Exibindo {exibindo} de {total} {rotulo}</span>
      <div className="flex gap-2">
        <Button variante="secundario" className="h-8 px-3" disabled={page <= 1} onClick={() => onChange(page - 1)}>Anterior</Button>
        <Button variante="secundario" className="h-8 px-3" disabled={ate >= total} onClick={() => onChange(page + 1)}>Próxima</Button>
      </div>
    </div>
  );
}
