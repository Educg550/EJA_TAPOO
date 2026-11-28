import api from './api';

export const LICENCIANDOS_POR_PAGINA = 12;

// Lista uma página de licenciandos (GET /licenciandos), visível só para estudantes.
// `pagina` começa em 0. O total vem no cabeçalho X-Total-Count; sem ele, cai para o tamanho da página.
export async function listarLicenciandos({ pagina = 0, porPagina = LICENCIANDOS_POR_PAGINA } = {}) {
    const resposta = await api.get('/licenciandos', { params: { limite: porPagina, inicio: pagina * porPagina } });
    const total = Number(resposta.headers?.['x-total-count']);
    return {
        licenciandos: resposta.data,
        total: Number.isFinite(total) ? total : resposta.data.length,
    };
}

// Atualiza disciplinas e disponibilidade do licenciando autenticado (PUT /licenciandos/me).
export async function atualizarMeuPerfil({ disciplinas, disponibilidade }) {
    const resposta = await api.put('/licenciandos/me', { disciplinas, disponibilidade });
    return resposta.data;
}
