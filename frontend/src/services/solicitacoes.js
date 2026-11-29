import api from './api';

export const SOLICITACOES_POR_PAGINA = 12;

// O backend aceita até 100 itens por página. A lista vem das mais recentes para as mais antigas,
// então os pedidos ativos (pendentes ou aceitos) tendem a estar nesta primeira página.
const LIMITE_PEDIDOS_ATIVOS = 100;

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
    const { solicitacoes } = await listarSolicitacoes({ porPagina: LIMITE_PEDIDOS_ATIVOS });
    const ativos = {};
    solicitacoes
        .filter(({ estado }) => estado === 'pendente' || estado === 'aceita')
        .forEach(({ licenciando_id, estado }) => {
            ativos[licenciando_id] = estado;
        });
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
