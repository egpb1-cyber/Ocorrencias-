import axios from 'axios';

const apiOrigin = (import.meta.env.VITE_API_URL || 'http://localhost:3333/api').replace(/\/+$/, '');
const baseURL = /\/api$/i.test(apiOrigin) ? apiOrigin : `${apiOrigin}/api`;
const api = axios.create({ baseURL });

// Cliente sem token nem redirecionamento: usado no chat público "Fale com a secretaria".
export const apiPublica = axios.create({ baseURL });

// "Manter conectado" guarda o token no localStorage; sem ele, só na sessão do navegador.
export const armazenamentoToken = {
  ler: () => localStorage.getItem('token') ?? sessionStorage.getItem('token'),
  salvar(token, manter) {
    this.limpar();
    (manter ? localStorage : sessionStorage).setItem('token', token);
  },
  limpar() {
    localStorage.removeItem('token');
    sessionStorage.removeItem('token');
  },
};

api.interceptors.request.use((config) => {
  const token = armazenamentoToken.ler();
  if (token && !config.headers.Authorization) config.headers.Authorization = `Bearer ${token}`;
  return config;
});

api.interceptors.response.use(
  (r) => r,
  (erro) => {
    const url = erro.config?.url ?? '';
    const publica = url.includes('/auth/login') || url.includes('/auth/esqueci-senha');
    if (erro.response?.status === 401 && !publica && armazenamentoToken.ler()) {
      armazenamentoToken.limpar();
      window.location.assign('/login');
    }
    return Promise.reject(erro);
  },
);

/** Mensagem amigável e erros por campo a partir do formato único da API. */
export function lerErro(erro, padrao = 'Não foi possível concluir a ação. Tente novamente.') {
  const d = erro?.response?.data;
  if (!erro?.response) return { mensagem: 'Sem conexão com o servidor. Verifique se a API está rodando.', campos: {} };
  const campos = {};
  (d?.detalhes ?? []).forEach((x) => { if (x.campo) campos[x.campo] = x.mensagem; });
  return { mensagem: d?.mensagem ?? padrao, codigo: d?.codigo, campos, detalhes: d?.detalhes };
}

/** Baixa um arquivo protegido (precisa do token) e dispara o download no navegador. */
export async function baixarArquivo(url, nomePadrao, params) {
  const r = await api.get(url, { responseType: 'blob', params });
  const cd = r.headers['content-disposition'] ?? '';
  const nome = decodeURIComponent(cd.match(/filename\*?=(?:UTF-8'')?"?([^";]+)"?/i)?.[1] ?? nomePadrao);
  const link = document.createElement('a');
  link.href = URL.createObjectURL(r.data);
  link.download = nome;
  document.body.appendChild(link);
  link.click();
  link.remove();
  URL.revokeObjectURL(link.href);
}

export default api;
