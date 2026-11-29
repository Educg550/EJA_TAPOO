import api from './api';

const VAGAS_POR_PAGINA = 12;

export async function listarVagas({ administracao, filtros, pagina }) {
    const { data } = await api.get(administracao ? '/admin/vagas' : '/vagas', {
        params: { ...filtros, limite: VAGAS_POR_PAGINA + 1, inicio: pagina * VAGAS_POR_PAGINA },
    });
    return { vagas: data.slice(0, VAGAS_POR_PAGINA), temProxima: data.length > VAGAS_POR_PAGINA };
}

export function salvarVaga(id, dados) {
    return id ? api.put(`/vagas/${id}`, dados) : api.post('/vagas', dados);
}

export function encerrarVaga(id) {
    return api.delete(`/vagas/${id}`);
}
