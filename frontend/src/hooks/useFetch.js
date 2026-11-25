import { useCallback, useEffect, useRef, useState } from 'react';
import { lerErro } from '../services/api';

/** Carrega dados da API. `deps` controla quando recarregar. Devolve { dados, carregando, erro, recarregar }. */
export default function useFetch(buscar, deps = [], { ativo = true } = {}) {
  const [estado, setEstado] = useState({ dados: null, carregando: ativo, erro: null });
  const contador = useRef(0);
  const fn = useRef(buscar);
  fn.current = buscar;

  const carregar = useCallback(async () => {
    const id = ++contador.current;
    setEstado((e) => ({ ...e, carregando: true, erro: null }));
    try {
      const dados = await fn.current();
      if (id === contador.current) setEstado({ dados, carregando: false, erro: null });
    } catch (e) {
      if (id === contador.current) setEstado((s) => ({ ...s, carregando: false, erro: lerErro(e).mensagem }));
    }
  }, []);

  useEffect(() => {
    if (ativo) carregar();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [ativo, ...deps]);

  return { ...estado, recarregar: carregar };
}
