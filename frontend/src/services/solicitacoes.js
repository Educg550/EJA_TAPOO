import api from './api';

export const SOLICITACOES_POR_PAGINA = 12;

const PEDIDOS_POR_PAGINA = 100;

// Lista uma página das solicitações do participante autenticado (GET /solicitacoes).
// `pagina` começa em 0. O total vem no cabeçalho X-Total-Count; sem ele, cai para o tamanho da página.
export async function listarSolicitacoes({ pagina = 0, porPagina = SOLICITACOES_POR_PAGINA } = {}) {
    const resposta = await api.get('/solicitacoes', { params: { limite: porPagina, inicio: pagina * porPagina } });
    const total = Number(resposta.headers?.['x-total-count']);
    return {
        solicitacoes: resposta.data,
        total: Number.isFinite(total) ? total : resposta.data.length,
    };
}

// Mapa licenciando_id → estado do pedido ativo (pendente ou aceita) do estudante autenticado.
// Recusas e cancelamentos não entram: depois deles, o estudante pode pedir apoio de novo.
export async function listarPedidosAtivos() {
    const ativos = {};
    let total = 0;
    for (let pagina = 0; pagina === 0 || pagina * PEDIDOS_POR_PAGINA < total; pagina += 1) {
        const resultado = await listarSolicitacoes({ pagina, porPagina: PEDIDOS_POR_PAGINA });
        if (pagina === 0) {
            total = resultado.total;
        }
        for (const { licenciando_id, estado } of resultado.solicitacoes) {
            if (estado === 'pendente' || estado === 'aceita') {
                ativos[licenciando_id] = estado;
            }
        }
    }
    return ativos;
}

// Envia um pedido de apoio ao licenciando (POST /solicitacoes) e devolve a solicitação criada.
export async function solicitarApoio(licenciandoId) {
    const resposta = await api.post('/solicitacoes', { licenciando_id: licenciandoId });
    return resposta.data;
}

// `acao`: 'aceitar' ou 'recusar' (licenciando) ou 'cancelar' (estudante). Devolve a solicitação atualizada.
export async function responderSolicitacao(id, acao) {
    const resposta = await api.post(`/solicitacoes/${id}/${acao}`);
    return resposta.data;
}

// E-mails dos dois participantes, liberados só depois do aceite (GET /solicitacoes/{id}/contatos).
export async function obterContatos(id) {
    const resposta = await api.get(`/solicitacoes/${id}/contatos`);
    return resposta.data;
}
