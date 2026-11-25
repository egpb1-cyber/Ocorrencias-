export const TIPOS = [
  { valor: 'atraso', rotulo: 'Atraso' },
  { valor: 'indisciplina', rotulo: 'Indisciplina' },
  { valor: 'uso_indevido_celular', rotulo: 'Uso indevido de celular' },
  { valor: 'dano_patrimonio', rotulo: 'Dano ao patrimônio' },
  { valor: 'destaque_positivo', rotulo: 'Destaque positivo' },
];
export const GRAVIDADES = [
  { valor: 'leve', rotulo: 'Leve', cor: '#1f7a47' },
  { valor: 'media', rotulo: 'Média', cor: '#d97706' },
  { valor: 'grave', rotulo: 'Grave', cor: '#dc2626' },
];
export const rotuloTipo = (v) => TIPOS.find((t) => t.valor === v)?.rotulo ?? v;
export const rotuloGravidade = (v) => GRAVIDADES.find((g) => g.valor === v)?.rotulo ?? v;
export const TURNOS = [
  { valor: 'manha', rotulo: 'Manhã' },
  { valor: 'tarde', rotulo: 'Tarde' },
];
export const PERFIS = { coordenador: 'Coordenador(a)', professor: 'Professor(a)', aluno: 'Aluno(a)', secretaria: 'Secretaria' };
