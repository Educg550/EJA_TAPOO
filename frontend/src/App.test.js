import { act, fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import App from './App';
import api, { TOKEN_STORAGE_KEY, UNAUTHORIZED_EVENT } from './services/api';

jest.mock('./services/api', () => ({
    __esModule: true,
    TOKEN_STORAGE_KEY: '@PlataformaEJA:token',
    UNAUTHORIZED_EVENT: 'eja:unauthorized',
    default: { get: jest.fn(), post: jest.fn(), put: jest.fn(), delete: jest.fn() },
}));

const estudante = { id: 1, nome_exibicao: 'Ana', tipo: 'estudante' };

function renderizarEm(caminho) {
    window.history.pushState({}, '', caminho);
    return render(<App />);
}

beforeEach(() => {
    localStorage.clear();
    jest.resetAllMocks();
});

function curso(id, titulo = `Curso ${id}`) {
    return {
        id,
        titulo,
        carga_horaria_horas: 20,
        prazo_realizacao_dias: 30,
        url_oficial: `https://example.com/curso/${id}`,
        tipo_oferta: 'Curso Aberto',
    };
}

// Resposta de GET /cursos como o Axios entrega: lista no corpo e total no cabeçalho.
function paginaDeCursos(cursos, total = cursos.length) {
    return { data: cursos, headers: { 'x-total-count': String(total) } };
}

test('exibe o catálogo de cursos na página inicial', async () => {
    api.get.mockResolvedValue(paginaDeCursos([curso(1, 'Excel básico')]));
    renderizarEm('/');

    expect(await screen.findByRole('heading', { name: 'Catálogo de Cursos Externos' })).toBeInTheDocument();
    expect(await screen.findByRole('heading', { name: 'Excel básico' })).toBeInTheDocument();
    expect(screen.getByRole('link', { name: /Acessar o curso Excel básico/ })).toHaveAttribute(
        'href',
        'https://example.com/curso/1',
    );
    expect(api.get).toHaveBeenCalledWith('/cursos', { params: { limite: 12, inicio: 0 } });
    expect(screen.getByText('1 curso disponível')).toBeInTheDocument();
    expect(screen.queryByRole('navigation', { name: 'Paginação dos cursos' })).not.toBeInTheDocument();
});

test('busca de cursos envia o termo e volta para a primeira página', async () => {
    api.get.mockResolvedValue(paginaDeCursos([curso(1)]));
    renderizarEm('/cursos');

    await userEvent.type(await screen.findByLabelText('Buscar curso pelo nome'), '  excel ');
    await userEvent.click(screen.getByRole('button', { name: 'Buscar' }));

    await waitFor(() =>
        expect(api.get).toHaveBeenLastCalledWith('/cursos', { params: { limite: 12, inicio: 0, busca: 'excel' } }),
    );
    expect(await screen.findByText('1 curso encontrado para “excel”')).toBeInTheDocument();
});

test('paginação de cursos mostra o total e as páginas em grupos de cinco', async () => {
    const pagina = (n) => paginaDeCursos([curso(n, `Curso da página ${n}`)], 1027);
    api.get.mockImplementation((_, { params }) => Promise.resolve(pagina(params.inicio / 12 + 1)));
    renderizarEm('/cursos');

    const paginacao = await screen.findByRole('navigation', { name: 'Paginação dos cursos' });
    expect(screen.getByText('1.027 cursos disponíveis')).toBeInTheDocument();
    expect(within(paginacao).getByText('Página 1 de 86')).toBeInTheDocument();
    const numeros = () => within(paginacao).getAllByRole('button', { name: /página \d+/i }).map((b) => b.textContent);
    expect(numeros()).toEqual(['1', '2', '3', '4', '5']);
    expect(within(paginacao).getByRole('button', { name: 'Página 1, página atual' })).toHaveAttribute(
        'aria-current',
        'page',
    );
    expect(within(paginacao).getByRole('button', { name: 'Página anterior' })).toBeDisabled();
    expect(within(paginacao).getByRole('button', { name: '5 páginas anteriores' })).toBeDisabled();

    await userEvent.click(within(paginacao).getByRole('button', { name: 'Ir para a página 3' }));
    expect(await screen.findByRole('heading', { name: 'Curso da página 3' })).toBeInTheDocument();
    expect(api.get).toHaveBeenLastCalledWith('/cursos', { params: { limite: 12, inicio: 24 } });

    await userEvent.click(within(paginacao).getByRole('button', { name: '5 próximas páginas' }));
    expect(await screen.findByRole('heading', { name: 'Curso da página 6' })).toBeInTheDocument();
    expect(numeros()).toEqual(['6', '7', '8', '9', '10']);

    await userEvent.click(within(paginacao).getByRole('button', { name: 'Página anterior' }));
    expect(await screen.findByRole('heading', { name: 'Curso da página 5' })).toBeInTheDocument();
    expect(numeros()).toEqual(['1', '2', '3', '4', '5']);
});

test('último grupo de páginas pode ter menos de cinco e bloqueia o avanço', async () => {
    api.get.mockImplementation((_, { params }) =>
        Promise.resolve(paginaDeCursos([curso(params.inicio / 12 + 1)], 7 * 12)),
    );
    renderizarEm('/cursos');

    const paginacao = await screen.findByRole('navigation', { name: 'Paginação dos cursos' });
    await userEvent.click(within(paginacao).getByRole('button', { name: '5 próximas páginas' }));
    expect(await screen.findByRole('heading', { name: 'Curso 6' })).toBeInTheDocument();

    expect(within(paginacao).getAllByRole('button', { name: /página \d+/i }).map((b) => b.textContent)).toEqual([
        '6',
        '7',
    ]);
    expect(within(paginacao).getByRole('button', { name: '5 próximas páginas' })).toBeDisabled();
    await userEvent.click(within(paginacao).getByRole('button', { name: 'Ir para a página 7' }));
    expect(await screen.findByRole('heading', { name: 'Curso 7' })).toBeInTheDocument();
    expect(within(paginacao).getByRole('button', { name: 'Próxima página' })).toBeDisabled();
});

test('busca sem resultados informa o usuário', async () => {
    api.get.mockResolvedValue(paginaDeCursos([]));
    renderizarEm('/cursos');

    await userEvent.type(await screen.findByLabelText('Buscar curso pelo nome'), 'xyz');
    await userEvent.click(screen.getByRole('button', { name: 'Buscar' }));

    expect(await screen.findByText(/Nenhum curso encontrado para “xyz”/)).toBeInTheDocument();
});

test('falha ao carregar cursos permite tentar de novo', async () => {
    api.get.mockRejectedValueOnce({ request: {} }).mockResolvedValueOnce(paginaDeCursos([curso(1, 'Excel básico')]));
    renderizarEm('/cursos');

    expect(await screen.findByRole('alert')).toHaveTextContent('Não foi possível conectar ao servidor');
    await userEvent.click(screen.getByRole('button', { name: 'Tentar novamente' }));

    expect(await screen.findByRole('heading', { name: 'Excel básico' })).toBeInTheDocument();
});

function licenciando(id, nome = `Licenciando ${id}`, disciplinas = ['Matemática']) {
    return { id, nome_exibicao: nome, disciplinas, disponibilidade: 'Sábados pela manhã' };
}

const licenciandaMaria = {
    id: 2,
    nome_exibicao: 'Maria',
    tipo: 'licenciando',
    disciplinas: ['Matemática', 'Física'],
    disponibilidade: 'Sábados pela manhã',
};

// Página de uma listagem como o Axios entrega: lista no corpo e total no cabeçalho.
// `lista` pode ser um array ou uma função que recebe os parâmetros da página.
function paginaDe(lista, params, total) {
    const itens = typeof lista === 'function' ? lista(params) : lista;
    return { data: itens, headers: { 'x-total-count': String(total ?? itens.length) } };
}

// Sessão autenticada com respostas simuladas para os GETs das páginas privadas.
function sessao(usuario, { licenciandos = [], total, solicitacoes = [], totalSolicitacoes, contatos } = {}) {
    localStorage.setItem(TOKEN_STORAGE_KEY, 'token-ok');
    api.get.mockImplementation((url, config) => {
        if (url === '/usuarios/me') {
            return Promise.resolve({ data: usuario });
        }
        if (url === '/licenciandos') {
            return Promise.resolve(paginaDe(licenciandos, config.params, total));
        }
        if (url === '/solicitacoes') {
            return Promise.resolve(paginaDe(solicitacoes, config.params, totalSolicitacoes));
        }
        if (/^\/solicitacoes\/\d+\/contatos$/.test(url) && contatos) {
            return Promise.resolve({ data: contatos });
        }
        return Promise.reject(new Error(`GET inesperado: ${url}`));
    });
}

const sessaoDeEstudante = (opcoes) => sessao(estudante, opcoes);

function pedido(licenciando_id, estado, extras = {}) {
    return {
        id: licenciando_id * 10,
        estudante_id: 1,
        licenciando_id,
        estudante_nome: 'Ana',
        licenciando_nome: `Licenciando ${licenciando_id}`,
        estado,
        criada_em: '2026-11-20T14:30:00',
        ...extras,
    };
}

test('lista os licenciandos com disciplinas e disponibilidade', async () => {
    sessaoDeEstudante({ licenciandos: [licenciando(2, 'Maria', ['Matemática', 'Física'])] });
    renderizarEm('/licenciandos');

    expect(await screen.findByRole('heading', { name: 'Maria' })).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: 'Orientadores Acadêmicos (Licenciandos)' })).toBeInTheDocument();
    expect(screen.getByText('Matemática')).toBeInTheDocument();
    expect(screen.getByText('Física')).toBeInTheDocument();
    expect(screen.getByText('Sábados pela manhã')).toBeInTheDocument();
    expect(screen.getByText('1 orientador disponível')).toBeInTheDocument();
    expect(api.get).toHaveBeenCalledWith('/licenciandos', { params: { limite: 12, inicio: 0 } });
    expect(screen.queryByRole('navigation', { name: 'Paginação dos orientadores' })).not.toBeInTheDocument();
});

test('cartões refletem os pedidos pendentes e aceitos do estudante', async () => {
    sessaoDeEstudante({
        licenciandos: [licenciando(2, 'Maria'), licenciando(3, 'João'), licenciando(4, 'Rita')],
        solicitacoes: [pedido(2, 'pendente'), pedido(3, 'aceita'), pedido(4, 'recusada')],
    });
    renderizarEm('/licenciandos');

    expect(await screen.findByText('Pedido enviado, aguardando resposta')).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Solicitar apoio de Maria' })).not.toBeInTheDocument();
    expect(screen.getByText('Apoio aceito')).toBeInTheDocument();
    expect(screen.getByRole('link', { name: /Ver o contato de João/ })).toHaveAttribute('href', '/solicitacoes');
    // Depois de uma recusa, o estudante pode pedir de novo.
    expect(screen.getByRole('button', { name: 'Solicitar apoio de Rita' })).toBeInTheDocument();
});

test('cartão reconhece pedido aceito depois dos cem pedidos mais recentes', async () => {
    const historico = Array.from({ length: 100 }, (_, i) => pedido(i + 3, 'cancelada'));
    historico.push(pedido(2, 'aceita'));
    sessaoDeEstudante({
        licenciandos: [licenciando(2, 'Maria')],
        solicitacoes: ({ inicio, limite }) => historico.slice(inicio, inicio + limite),
        totalSolicitacoes: historico.length,
    });
    renderizarEm('/licenciandos');

    expect(await screen.findByText('Apoio aceito')).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Solicitar apoio de Maria' })).not.toBeInTheDocument();
    expect(api.get).toHaveBeenCalledWith('/solicitacoes', { params: { limite: 100, inicio: 100 } });
});

test('estudante confirma e envia um pedido de apoio', async () => {
    sessaoDeEstudante({ licenciandos: [licenciando(2, 'Maria')] });
    api.post.mockResolvedValue({ data: pedido(2, 'pendente') });
    renderizarEm('/licenciandos');

    await userEvent.click(await screen.findByRole('button', { name: 'Solicitar apoio de Maria' }));
    const dialogo = screen.getByRole('dialog', { name: 'Enviar pedido de apoio para Maria?' });
    await userEvent.click(within(dialogo).getByRole('button', { name: 'Enviar pedido' }));

    expect(api.post).toHaveBeenCalledWith('/solicitacoes', { licenciando_id: 2 });
    expect(await screen.findByText(/Pedido enviado para Maria/)).toBeInTheDocument();
    expect(screen.getByText('Pedido enviado, aguardando resposta')).toBeInTheDocument();
    await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument());
});

test('cancelar a confirmação não envia o pedido', async () => {
    sessaoDeEstudante({ licenciandos: [licenciando(2, 'Maria')] });
    renderizarEm('/licenciandos');

    await userEvent.click(await screen.findByRole('button', { name: 'Solicitar apoio de Maria' }));
    await userEvent.click(within(screen.getByRole('dialog')).getByRole('button', { name: 'Voltar' }));

    await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument());
    expect(api.post).not.toHaveBeenCalled();
});

test('pedido repetido (409) explica o motivo no diálogo', async () => {
    sessaoDeEstudante({ licenciandos: [licenciando(2, 'Maria')] });
    api.post.mockRejectedValue({
        response: { status: 409, data: { detail: 'Registro duplicado ou relação inválida.' } },
    });
    renderizarEm('/licenciandos');

    await userEvent.click(await screen.findByRole('button', { name: 'Solicitar apoio de Maria' }));
    await userEvent.click(within(screen.getByRole('dialog')).getByRole('button', { name: 'Enviar pedido' }));

    expect(await within(screen.getByRole('dialog')).findByRole('alert')).toHaveTextContent(
        'Você já tem um pedido pendente ou aceito com Maria',
    );
});

test('paginação de licenciandos pede a página escolhida', async () => {
    sessaoDeEstudante({
        licenciandos: ({ inicio }) => [licenciando(inicio + 1, `Orientador ${inicio / 12 + 1}`)],
        total: 30,
    });
    renderizarEm('/licenciandos');

    const paginacao = await screen.findByRole('navigation', { name: 'Paginação dos orientadores' });
    expect(screen.getByText('30 orientadores disponíveis')).toBeInTheDocument();
    expect(within(paginacao).getByText('Página 1 de 3')).toBeInTheDocument();

    await userEvent.click(within(paginacao).getByRole('button', { name: 'Ir para a página 2' }));
    expect(await screen.findByRole('heading', { name: 'Orientador 2' })).toBeInTheDocument();
    expect(api.get).toHaveBeenLastCalledWith('/licenciandos', { params: { limite: 12, inicio: 12 } });
});

test('falha ao carregar licenciandos permite tentar de novo', async () => {
    sessaoDeEstudante({ licenciandos: [licenciando(2, 'Maria')] });
    const respostaPadrao = api.get.getMockImplementation();
    api.get.mockImplementation((url, config) =>
        url === '/licenciandos' ? Promise.reject({ request: {} }) : respostaPadrao(url, config),
    );
    renderizarEm('/licenciandos');

    expect(await screen.findByRole('alert')).toHaveTextContent('Não foi possível conectar ao servidor');
    api.get.mockImplementation(respostaPadrao);
    await userEvent.click(screen.getByRole('button', { name: 'Tentar novamente' }));

    expect(await screen.findByRole('heading', { name: 'Maria' })).toBeInTheDocument();
});

test('estudante vê suas solicitações com o estado de cada uma', async () => {
    sessaoDeEstudante({
        solicitacoes: [
            pedido(2, 'pendente', { licenciando_nome: 'Maria' }),
            pedido(3, 'aceita', { licenciando_nome: 'João' }),
            pedido(4, 'recusada', { licenciando_nome: 'Rita' }),
            pedido(5, 'cancelada', { licenciando_nome: 'Paulo' }),
        ],
    });
    renderizarEm('/solicitacoes');

    expect(await screen.findByRole('heading', { name: 'Maria' })).toBeInTheDocument();
    expect(api.get).toHaveBeenCalledWith('/solicitacoes', { params: { limite: 12, inicio: 0 } });
    expect(screen.getByText('4 solicitações, das mais recentes para as mais antigas')).toBeInTheDocument();
    expect(screen.getByText('Aguardando a resposta de Maria.')).toBeInTheDocument();
    expect(screen.getByText('Aguardando resposta')).toBeInTheDocument();
    expect(screen.getByText('Aceita')).toBeInTheDocument();
    expect(screen.getByText('Recusada')).toBeInTheDocument();
    expect(screen.getByText('Cancelada')).toBeInTheDocument();
    expect(screen.getAllByText('Enviado em 20/11/2026')).toHaveLength(4);
    expect(screen.getByRole('button', { name: 'Cancelar pedido' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Ver o e-mail de João' })).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Buscar outro orientador' })).toHaveAttribute('href', '/licenciandos');
    expect(screen.queryByRole('button', { name: /Aceitar/ })).not.toBeInTheDocument();
});

test('estudante sem pedidos é levado à busca de orientadores', async () => {
    sessaoDeEstudante();
    renderizarEm('/solicitacoes');

    expect(await screen.findByText('Você ainda não enviou nenhum pedido de apoio.')).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Buscar orientadores' })).toHaveAttribute('href', '/licenciandos');
});

test('estudante vê o e-mail do licenciando depois do aceite', async () => {
    sessaoDeEstudante({
        solicitacoes: [pedido(3, 'aceita', { licenciando_nome: 'João' })],
        contatos: { estudante_email: 'ana@example.com', licenciando_email: 'joao@example.com' },
    });
    renderizarEm('/solicitacoes');

    await userEvent.click(await screen.findByRole('button', { name: 'Ver o e-mail de João' }));

    expect(api.get).toHaveBeenCalledWith('/solicitacoes/30/contatos');
    expect(await screen.findByRole('link', { name: 'joao@example.com' })).toHaveAttribute(
        'href',
        'mailto:joao@example.com',
    );
    expect(screen.queryByText('ana@example.com')).not.toBeInTheDocument();
});

test('estudante cancela um pedido pendente', async () => {
    sessaoDeEstudante({ solicitacoes: [pedido(2, 'pendente', { licenciando_nome: 'Maria' })] });
    api.post.mockResolvedValue({ data: pedido(2, 'cancelada', { licenciando_nome: 'Maria' }) });
    renderizarEm('/solicitacoes');

    await userEvent.click(await screen.findByRole('button', { name: 'Cancelar pedido' }));
    const dialogo = screen.getByRole('dialog', { name: 'Cancelar o pedido para Maria?' });
    await userEvent.click(within(dialogo).getByRole('button', { name: 'Cancelar pedido' }));

    expect(api.post).toHaveBeenCalledWith('/solicitacoes/20/cancelar');
    expect(await screen.findByText('Pedido para Maria cancelado.')).toBeInTheDocument();
    expect(screen.getByText('Você cancelou este pedido.')).toBeInTheDocument();
    await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument());
    expect(screen.queryByRole('button', { name: 'Cancelar pedido' })).not.toBeInTheDocument();
});

test('licenciando aceita um pedido e vê o e-mail do estudante', async () => {
    sessao(licenciandaMaria, {
        solicitacoes: [pedido(2, 'pendente')],
        contatos: { estudante_email: 'ana@example.com', licenciando_email: 'maria@example.com' },
    });
    api.post.mockResolvedValue({ data: pedido(2, 'aceita') });
    renderizarEm('/solicitacoes');

    expect(await screen.findByText(/Ana pediu sua orientação/)).toBeInTheDocument();
    expect(screen.getByText('Pedido recebido de')).toBeInTheDocument();
    await userEvent.click(screen.getByRole('button', { name: 'Aceitar o pedido de Ana' }));
    const dialogo = screen.getByRole('dialog', { name: 'Aceitar o pedido de Ana?' });
    await userEvent.click(within(dialogo).getByRole('button', { name: 'Aceitar pedido' }));

    expect(api.post).toHaveBeenCalledWith('/solicitacoes/20/aceitar');
    expect(await screen.findByRole('link', { name: 'ana@example.com' })).toHaveAttribute(
        'href',
        'mailto:ana@example.com',
    );
    expect(screen.getByText('Aceita')).toBeInTheDocument();
});

test('licenciando recusa um pedido', async () => {
    sessao(licenciandaMaria, { solicitacoes: [pedido(2, 'pendente')] });
    api.post.mockResolvedValue({ data: pedido(2, 'recusada') });
    renderizarEm('/solicitacoes');

    await userEvent.click(await screen.findByRole('button', { name: 'Recusar o pedido de Ana' }));
    await userEvent.click(within(screen.getByRole('dialog')).getByRole('button', { name: 'Recusar pedido' }));

    expect(api.post).toHaveBeenCalledWith('/solicitacoes/20/recusar');
    expect(await screen.findByText('Você recusou este pedido.')).toBeInTheDocument();
});

test('licenciando sem pedidos é levado ao próprio perfil', async () => {
    sessao(licenciandaMaria);
    renderizarEm('/solicitacoes');

    expect(await screen.findByText(/Você ainda não recebeu pedidos de apoio/)).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Editar meu perfil' })).toHaveAttribute('href', '/meu-perfil');
});

test('pedido já respondido (409) avisa e recarrega a lista', async () => {
    sessao(licenciandaMaria, { solicitacoes: [pedido(2, 'pendente')] });
    api.post.mockRejectedValue({ response: { status: 409, data: { detail: 'Somente solicitações pendentes.' } } });
    renderizarEm('/solicitacoes');

    await userEvent.click(await screen.findByRole('button', { name: 'Aceitar o pedido de Ana' }));
    await userEvent.click(within(screen.getByRole('dialog')).getByRole('button', { name: 'Aceitar pedido' }));

    expect(await within(screen.getByRole('dialog')).findByRole('alert')).toHaveTextContent(
        'Este pedido já foi respondido ou cancelado',
    );
    await waitFor(() => expect(api.get.mock.calls.filter(([url]) => url === '/solicitacoes')).toHaveLength(2));
});

test('paginação de solicitações pede a página escolhida', async () => {
    sessaoDeEstudante({
        solicitacoes: ({ inicio }) => [
            pedido(inicio + 1, 'pendente', { licenciando_nome: `Pessoa ${inicio / 12 + 1}` }),
        ],
        totalSolicitacoes: 13,
    });
    renderizarEm('/solicitacoes');

    const paginacao = await screen.findByRole('navigation', { name: 'Paginação das solicitações' });
    await userEvent.click(within(paginacao).getByRole('button', { name: 'Ir para a página 2' }));

    expect(await screen.findByRole('heading', { name: 'Pessoa 2' })).toBeInTheDocument();
    expect(api.get).toHaveBeenLastCalledWith('/solicitacoes', { params: { limite: 12, inicio: 12 } });
});

test('perfil do licenciando mostra os dados atuais e a prévia do cartão', async () => {
    sessao(licenciandaMaria);
    renderizarEm('/meu-perfil');

    expect(await screen.findByRole('heading', { name: 'Meu Perfil de Licenciando' })).toBeInTheDocument();
    const disciplinas = screen.getByRole('list', { name: 'Disciplinas em que você orienta' });
    expect(within(disciplinas).getByText('Matemática')).toBeInTheDocument();
    expect(within(disciplinas).getByText('Física')).toBeInTheDocument();
    expect(screen.getByLabelText(/Disponibilidade/)).toHaveValue('Sábados pela manhã');
    expect(screen.getByRole('heading', { name: 'Maria' })).toBeInTheDocument();
});

test('licenciando adiciona e remove disciplinas e salva o perfil', async () => {
    sessao(licenciandaMaria);
    api.put.mockImplementation((_, dados) => Promise.resolve({ data: { id: 2, nome_exibicao: 'Maria', ...dados } }));
    renderizarEm('/meu-perfil');

    await userEvent.type(await screen.findByLabelText('Adicionar disciplina'), 'Química{enter}');
    await userEvent.click(screen.getByTitle('Remover Física'));
    const disponibilidade = screen.getByLabelText(/Disponibilidade/);
    await userEvent.clear(disponibilidade);
    await userEvent.type(disponibilidade, '  Terças à noite ');
    await userEvent.click(screen.getByRole('button', { name: 'Salvar alterações' }));

    expect(api.put).toHaveBeenCalledWith('/licenciandos/me', {
        disciplinas: ['Matemática', 'Química'],
        disponibilidade: 'Terças à noite',
    });
    expect(await screen.findByText(/Perfil atualizado/)).toBeInTheDocument();
});

test('perfil impede edições enquanto a gravação está em andamento', async () => {
    sessao(licenciandaMaria);
    let concluir;
    api.put.mockReturnValue(
        new Promise((resolve) => {
            concluir = resolve;
        }),
    );
    renderizarEm('/meu-perfil');

    const salvar = await screen.findByRole('button', { name: 'Salvar alterações' });
    await userEvent.click(salvar);

    expect(screen.getByLabelText('Adicionar disciplina')).toBeDisabled();
    expect(screen.getByLabelText(/Disponibilidade/)).toBeDisabled();
    expect(screen.queryByTitle('Remover Física')).not.toBeInTheDocument();

    concluir({ data: licenciandaMaria });
    expect(await screen.findByRole('button', { name: 'Salvar alterações' })).toBeEnabled();
    expect(screen.getByLabelText(/Disponibilidade/)).toBeEnabled();
    expect(screen.getByTitle('Remover Física')).toBeInTheDocument();
});

test('disciplina repetida é recusada e a digitada sem adicionar também é salva', async () => {
    sessao(licenciandaMaria);
    api.put.mockImplementation((_, dados) => Promise.resolve({ data: { id: 2, nome_exibicao: 'Maria', ...dados } }));
    renderizarEm('/meu-perfil');

    const campo = await screen.findByLabelText('Adicionar disciplina');
    await userEvent.type(campo, 'matemática{enter}');
    expect(screen.getByText('“matemática” já está na lista.')).toBeInTheDocument();

    await userEvent.clear(campo);
    await userEvent.type(campo, 'Inglês');
    await userEvent.click(screen.getByRole('button', { name: 'Salvar alterações' }));

    expect(api.put).toHaveBeenCalledWith('/licenciandos/me', {
        disciplinas: ['Matemática', 'Física', 'Inglês'],
        disponibilidade: 'Sábados pela manhã',
    });
});

test('perfil sem disciplinas não é enviado', async () => {
    sessao(licenciandaMaria);
    renderizarEm('/meu-perfil');

    await userEvent.click(await screen.findByTitle('Remover Matemática'));
    await userEvent.click(screen.getByTitle('Remover Física'));
    await userEvent.click(screen.getByRole('button', { name: 'Salvar alterações' }));

    expect(await screen.findByRole('alert')).toHaveTextContent('Informe pelo menos uma disciplina');
    expect(api.put).not.toHaveBeenCalled();
});

test('falha ao salvar o perfil mostra a mensagem da API', async () => {
    sessao(licenciandaMaria);
    api.put.mockRejectedValue({ request: {} });
    renderizarEm('/meu-perfil');

    await userEvent.click(await screen.findByRole('button', { name: 'Salvar alterações' }));

    expect(await screen.findByRole('alert')).toHaveTextContent('Não foi possível conectar ao servidor');
});

test('redireciona visitante de rota protegida para o login', async () => {
    renderizarEm('/solicitacoes');
    expect(await screen.findByRole('heading', { name: 'Entrar na Plataforma' })).toBeInTheDocument();
});

test('após o login, volta para a página protegida que foi pedida', async () => {
    sessaoDeEstudante();
    localStorage.clear();
    api.post.mockResolvedValue({ data: { access_token: 'token-ok' } });
    renderizarEm('/solicitacoes');

    await userEvent.type(await screen.findByLabelText(/E-mail/), 'ana@example.com');
    await userEvent.type(screen.getByLabelText(/Senha/), 'senha-bem-longa');
    await userEvent.click(screen.getByRole('button', { name: 'Entrar' }));

    expect(await screen.findByRole('heading', { name: 'Minhas Solicitações de Apoio' })).toBeInTheDocument();
    expect(localStorage.getItem(TOKEN_STORAGE_KEY)).toBe('token-ok');
});

test('credenciais incorretas mostram a mensagem da API', async () => {
    api.post.mockRejectedValue({ response: { status: 401, data: { detail: 'E-mail ou senha inválidos.' } } });
    renderizarEm('/login');

    await userEvent.type(await screen.findByLabelText(/E-mail/), 'ana@example.com');
    await userEvent.type(screen.getByLabelText(/Senha/), 'senha-errada-123');
    await userEvent.click(screen.getByRole('button', { name: 'Entrar' }));

    expect(await screen.findByRole('alert')).toHaveTextContent('E-mail ou senha inválidos.');
});

test('falha temporária ao verificar a sessão mantém o token e permite tentar de novo', async () => {
    sessaoDeEstudante();
    localStorage.setItem(TOKEN_STORAGE_KEY, 'token-salvo');
    api.get.mockRejectedValueOnce({ request: {} });
    renderizarEm('/solicitacoes');

    await userEvent.click(await screen.findByRole('button', { name: 'Tentar novamente' }));

    expect(await screen.findByRole('heading', { name: 'Minhas Solicitações de Apoio' })).toBeInTheDocument();
    expect(localStorage.getItem(TOKEN_STORAGE_KEY)).toBe('token-salvo');
});

test('sessão expirada (401) remove o token', async () => {
    localStorage.setItem(TOKEN_STORAGE_KEY, 'token-vencido');
    api.get.mockRejectedValue({ response: { status: 401 } });
    renderizarEm('/solicitacoes');

    expect(await screen.findByRole('heading', { name: 'Entrar na Plataforma' })).toBeInTheDocument();
    await waitFor(() => expect(localStorage.getItem(TOKEN_STORAGE_KEY)).toBeNull());
});

test('conta criada com falha no login automático orienta a entrar manualmente', async () => {
    api.post.mockResolvedValueOnce({ data: { id: 2 } }).mockRejectedValueOnce({ request: {} });
    renderizarEm('/cadastro');

    await userEvent.type(await screen.findByLabelText(/Nome de exibição/), 'Ana');
    await userEvent.type(screen.getByLabelText(/E-mail/), 'ana@example.com');
    await userEvent.type(screen.getByLabelText(/Senha/), 'senha-bem-longa');
    await userEvent.click(screen.getByRole('button', { name: 'Criar conta' }));

    expect(await screen.findByText(/Sua conta foi criada/)).toBeInTheDocument();
});

// ---------------------------------------------------------------------------
// Destino depois de login, cadastro e logout.
// Regressão: um licenciando que se cadastrava vindo de /licenciandos (rota só de estudantes)
// caía na tela "Seu perfil de usuário não possui permissão para acessar esta página.".
// ---------------------------------------------------------------------------

const SEM_PERMISSAO = /não possui permissão para acessar esta página/;

const TITULOS = {
    '/cursos': 'Catálogo de Cursos Externos',
    '/vagas': 'Vagas de Trabalho',
    '/licenciandos': 'Orientadores Acadêmicos (Licenciandos)',
    '/solicitacoes': 'Minhas Solicitações de Apoio',
    '/meu-perfil': 'Meu Perfil de Licenciando',
    '/admin/vagas': 'Gestão Administrativa de Vagas',
};

const contas = {
    estudante: { usuario: estudante, email: 'ana@example.com' },
    licenciando: { usuario: licenciandaMaria, email: 'maria@example.com' },
    administrador: { usuario: { id: 9, nome_exibicao: 'Admin', tipo: 'administrador' }, email: 'admin@example.com' },
};

// Servidor simulado com contas, sessão e as listagens que as páginas pedem ao abrir.
function servidorDeAutenticacao() {
    const porEmail = {};
    let usuarioDaSessao = null;
    let proximoId = 100;

    api.get.mockImplementation((url) => {
        if (url === '/usuarios/me') {
            return usuarioDaSessao
                ? Promise.resolve({ data: usuarioDaSessao })
                : Promise.reject({ response: { status: 401 } });
        }
        if (['/cursos', '/licenciandos', '/solicitacoes'].includes(url)) {
            return Promise.resolve(paginaDe([]));
        }
        if (url === '/vagas' || url === '/admin/vagas') {
            return Promise.resolve({ data: [] });
        }
        return Promise.reject(new Error(`GET inesperado: ${url}`));
    });
    api.post.mockImplementation((url, dados) => {
        if (url === '/auth/cadastro') {
            const { senha, ...perfil } = dados;
            porEmail[dados.email] = { id: proximoId++, ...perfil };
            return Promise.resolve({ data: porEmail[dados.email] });
        }
        if (url === '/auth/login') {
            const usuario = porEmail[dados.email];
            if (!usuario) {
                return Promise.reject({ response: { status: 401, data: { detail: 'E-mail ou senha inválidos.' } } });
            }
            usuarioDaSessao = usuario;
            return Promise.resolve({ data: { access_token: `token-${usuario.id}` } });
        }
        return Promise.reject(new Error(`POST inesperado: ${url}`));
    });
    api.delete.mockImplementation((url) => {
        if (url === '/auth/sessao') {
            usuarioDaSessao = null;
            return Promise.resolve({ data: null });
        }
        return Promise.reject(new Error(`DELETE inesperado: ${url}`));
    });

    Object.values(contas).forEach(({ usuario, email }) => {
        porEmail[email] = usuario;
    });

    return {
        // Começa o teste já autenticado, como se a página tivesse sido recarregada com sessão válida.
        entrarComo(papel) {
            usuarioDaSessao = contas[papel].usuario;
            localStorage.setItem(TOKEN_STORAGE_KEY, 'token-ok');
        },
    };
}

// Abre `caminho` com `from` no state da navegação, como o ProtectedRoute faz ao redirecionar.
function renderizarComOrigem(caminho, origem) {
    window.history.replaceState({ usr: { from: { pathname: origem } }, key: 'origem', idx: 0 }, '', caminho);
    return render(<App />);
}

// `paste` em vez de `type`: os fluxos são longos e digitar letra por letra estoura o tempo do Jest.
async function preencherLogin(email) {
    userEvent.paste(await screen.findByLabelText(/E-mail/), email);
    userEvent.paste(screen.getByLabelText(/Senha/), 'senha-bem-longa');
    await userEvent.click(screen.getByRole('button', { name: 'Entrar' }));
}

async function preencherCadastro(tipo, email = `novo-${tipo}@example.com`) {
    userEvent.paste(await screen.findByLabelText(/Nome de exibição/), `Novo ${tipo}`);
    if (tipo === 'licenciando') {
        await userEvent.click(screen.getByRole('radio', { name: /Licenciando/ }));
        userEvent.paste(screen.getByLabelText(/Disciplinas/), 'Matemática');
        userEvent.paste(screen.getByLabelText(/Disponibilidade/), 'Sábados');
    }
    userEvent.paste(screen.getByLabelText(/E-mail/), email);
    userEvent.paste(screen.getByLabelText(/Senha/), 'senha-bem-longa');
    await userEvent.click(screen.getByRole('button', { name: 'Criar conta' }));
}

async function esperarPagina(caminho) {
    expect(await screen.findByRole('heading', { name: TITULOS[caminho] })).toBeInTheDocument();
    expect(window.location.pathname).toBe(caminho);
    expect(screen.queryByText(SEM_PERMISSAO)).not.toBeInTheDocument();
}

async function sair() {
    await userEvent.click(await screen.findByRole('button', { name: 'Sair' }));
    expect(await screen.findByRole('heading', { name: 'Entrar na Plataforma' })).toBeInTheDocument();
}

describe('destino depois do cadastro', () => {
    test('licenciando cadastrado vindo de /licenciandos vai para /cursos', async () => {
        servidorDeAutenticacao();
        renderizarEm('/licenciandos');

        await userEvent.click(await screen.findByRole('link', { name: 'Criar conta' }));
        await preencherCadastro('licenciando');

        await esperarPagina('/cursos');
    });

    test('estudante cadastrado vindo de /licenciandos continua indo para /licenciandos', async () => {
        servidorDeAutenticacao();
        renderizarEm('/licenciandos');

        await userEvent.click(await screen.findByRole('link', { name: 'Criar conta' }));
        await preencherCadastro('estudante');

        await esperarPagina('/licenciandos');
    });

    test.each([
        ['licenciando', '/licenciandos', '/cursos'],
        ['licenciando', '/meu-perfil', '/meu-perfil'],
        ['licenciando', '/solicitacoes', '/solicitacoes'],
        ['licenciando', '/admin/vagas', '/cursos'],
        ['licenciando', '/vagas', '/vagas'],
        ['estudante', '/licenciandos', '/licenciandos'],
        ['estudante', '/meu-perfil', '/cursos'],
        ['estudante', '/solicitacoes', '/solicitacoes'],
        ['estudante', '/admin/vagas', '/cursos'],
        ['estudante', '/rota-que-nao-existe', '/cursos'],
        ['estudante', '/login', '/cursos'],
        ['estudante', '/cadastro', '/cursos'],
    ])('%s cadastrado com from=%s vai para %s', async (tipo, origem, esperado) => {
        servidorDeAutenticacao();
        renderizarComOrigem('/cadastro', origem);

        await preencherCadastro(tipo);

        await esperarPagina(esperado);
    });
});

describe('destino depois do login', () => {
    test.each([
        ['estudante', '/licenciandos', '/licenciandos'],
        ['estudante', '/solicitacoes', '/solicitacoes'],
        ['estudante', '/meu-perfil', '/cursos'],
        ['estudante', '/admin/vagas', '/cursos'],
        ['licenciando', '/licenciandos', '/cursos'],
        ['licenciando', '/meu-perfil', '/meu-perfil'],
        ['licenciando', '/solicitacoes', '/solicitacoes'],
        ['licenciando', '/admin/vagas', '/cursos'],
        ['administrador', '/admin/vagas', '/admin/vagas'],
        ['administrador', '/licenciandos', '/cursos'],
        ['administrador', '/solicitacoes', '/cursos'],
        ['administrador', '/meu-perfil', '/cursos'],
        ['administrador', '/vagas', '/vagas'],
        ['estudante', '/rota-que-nao-existe', '/cursos'],
        ['estudante', '/login', '/cursos'],
    ])('%s com from=%s vai para %s', async (papel, origem, esperado) => {
        servidorDeAutenticacao();
        renderizarComOrigem('/login', origem);

        await preencherLogin(contas[papel].email);

        await esperarPagina(esperado);
    });

    test('licenciando redirecionado de /licenciandos para o login não volta para lá', async () => {
        servidorDeAutenticacao();
        renderizarEm('/licenciandos');

        await preencherLogin(contas.licenciando.email);

        await esperarPagina('/cursos');
    });

    test('cadastro que volta para o login preserva a origem e ainda respeita o papel', async () => {
        servidorDeAutenticacao();
        renderizarEm('/licenciandos');

        await userEvent.click(await screen.findByRole('link', { name: 'Criar conta' }));
        await userEvent.click(within(await screen.findByRole('main')).getByRole('link', { name: 'Entrar' }));
        await preencherLogin(contas.licenciando.email);

        await esperarPagina('/cursos');
    });
});

describe('quem já está autenticado e abre o login ou o cadastro', () => {
    test.each([
        ['/login', 'estudante', '/licenciandos', '/licenciandos'],
        ['/login', 'licenciando', '/licenciandos', '/cursos'],
        ['/login', 'administrador', '/meu-perfil', '/cursos'],
        ['/login', 'licenciando', '/login', '/cursos'],
        ['/cadastro', 'estudante', '/licenciandos', '/licenciandos'],
        ['/cadastro', 'licenciando', '/licenciandos', '/cursos'],
        ['/cadastro', 'estudante', '/admin/vagas', '/cursos'],
        ['/cadastro', 'licenciando', '/cadastro', '/cursos'],
    ])('em %s, %s com from=%s vai para %s', async (pagina, papel, origem, esperado) => {
        servidorDeAutenticacao().entrarComo(papel);
        renderizarComOrigem(pagina, origem);

        await esperarPagina(esperado);
    });
});

describe('logout', () => {
    test('depois do logout, o login não volta para a rota anterior', async () => {
        servidorDeAutenticacao().entrarComo('estudante');
        renderizarEm('/licenciandos');
        await esperarPagina('/licenciandos');

        await sair();
        expect(window.location.pathname).toBe('/login');
        expect(window.history.state?.usr).toBeFalsy();

        await preencherLogin(contas.estudante.email);
        await esperarPagina('/cursos');
    }, 15000);

    test('reprodução do bug: estudante sai de /licenciandos e cria conta de licenciando', async () => {
        servidorDeAutenticacao().entrarComo('estudante');
        renderizarEm('/licenciandos');
        await esperarPagina('/licenciandos');

        await sair();
        await userEvent.click(screen.getByRole('link', { name: 'Criar conta' }));
        await preencherCadastro('licenciando');

        await esperarPagina('/cursos');
    }, 15000);

    test('outro usuário que entra depois do logout não herda a página do anterior', async () => {
        servidorDeAutenticacao().entrarComo('estudante');
        renderizarEm('/licenciandos');
        await esperarPagina('/licenciandos');

        await sair();
        await preencherLogin(contas.licenciando.email);

        await esperarPagina('/cursos');
    }, 15000);

    test.each([
        ['estudante', '/licenciandos'],
        ['estudante', '/solicitacoes'],
        ['licenciando', '/solicitacoes'],
        ['licenciando', '/meu-perfil'],
        ['administrador', '/admin/vagas'],
    ])('%s que sai de %s e entra de novo vai para /cursos', async (papel, pagina) => {
        servidorDeAutenticacao().entrarComo(papel);
        renderizarEm(pagina);
        await esperarPagina(pagina);

        await sair();
        expect(window.history.state?.usr).toBeFalsy();
        await preencherLogin(contas[papel].email);

        await esperarPagina('/cursos');
    }, 15000);

    test('logout substitui a página protegida no histórico', async () => {
        servidorDeAutenticacao().entrarComo('estudante');
        renderizarEm('/licenciandos');
        await esperarPagina('/licenciandos');
        const tamanhoAntes = window.history.length;

        await sair();

        expect(window.history.length).toBe(tamanhoAntes);
    }, 15000);

    test('falha ao revogar a sessão no servidor também não guarda a rota anterior', async () => {
        servidorDeAutenticacao().entrarComo('estudante');
        api.delete.mockRejectedValue({ request: {} });
        renderizarEm('/licenciandos');
        await esperarPagina('/licenciandos');

        await sair();
        expect(window.history.state?.usr).toBeFalsy();
        expect(localStorage.getItem(TOKEN_STORAGE_KEY)).toBeNull();

        await preencherLogin(contas.estudante.email);
        await esperarPagina('/cursos');
    }, 15000);

    test('sessão expirada (não é logout) ainda volta para a página pedida depois do login', async () => {
        servidorDeAutenticacao().entrarComo('estudante');
        renderizarEm('/solicitacoes');
        await esperarPagina('/solicitacoes');

        act(() => window.dispatchEvent(new Event(UNAUTHORIZED_EVENT)));
        expect(await screen.findByRole('heading', { name: 'Entrar na Plataforma' })).toBeInTheDocument();

        await preencherLogin(contas.estudante.email);
        await esperarPagina('/solicitacoes');
    }, 15000);

    test('depois de sair e entrar de novo, sessão expirada volta a guardar a página pedida', async () => {
        servidorDeAutenticacao().entrarComo('estudante');
        renderizarEm('/licenciandos');
        await esperarPagina('/licenciandos');

        await sair();
        await preencherLogin(contas.estudante.email);
        await esperarPagina('/cursos');

        await userEvent.click(screen.getByRole('link', { name: 'Minhas Solicitações' }));
        await esperarPagina('/solicitacoes');

        act(() => window.dispatchEvent(new Event(UNAUTHORIZED_EVENT)));
        expect(await screen.findByRole('heading', { name: 'Entrar na Plataforma' })).toBeInTheDocument();

        await preencherLogin(contas.estudante.email);
        await esperarPagina('/solicitacoes');
    }, 15000);
});

const dadosVaga = {
    titulo: 'Auxiliar de padaria',
    empresa: 'Padaria Central',
    cidade: 'São Paulo',
    uf: 'SP',
    area_trabalho: 'Alimentação',
    escolaridade_minima: null,
    url_candidatura: 'https://example.com/vaga',
    contato_candidatura: null,
    inscricoes_ate: null,
    ativa: true,
};

test('visitante pagina, combina filtros de vagas e volta à primeira página ao limpar', async () => {
    api.get.mockImplementation((url, { params } = {}) => {
        if (url === '/localidades/ufs') {
            return Promise.resolve({ data: [{ id: 35, sigla: 'SP', nome: 'São Paulo' }] });
        }
        if (url === '/localidades/ufs/SP/municipios') {
            return Promise.resolve({ data: [{ id: 3550308, nome: 'São Paulo' }] });
        }
        if (url === '/vagas') {
            if (params.escolaridade_desconhecida) {
                return Promise.resolve({ data: [{ ...dadosVaga, id: 1, contato_candidatura: 'RH da padaria' }] });
            }
            if (params.escolaridade) return Promise.resolve({ data: [] });
            const vagas = Array.from({ length: 13 }, (_, i) => ({
                ...dadosVaga, id: i + 1, titulo: `Vaga ${i + 1}`,
            }));
            return Promise.resolve({ data: vagas.slice(params.inicio, params.inicio + params.limite) });
        }
        return Promise.reject(new Error(`GET inesperado: ${url}`));
    });
    renderizarEm('/vagas');

    expect(await screen.findByRole('heading', { name: 'Vaga 1' })).toBeInTheDocument();
    expect(screen.queryByRole('heading', { name: 'Vaga 13' })).not.toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: 'Próxima' }));
    expect(await screen.findByRole('heading', { name: 'Vaga 13' })).toBeInTheDocument();
    expect(api.get).toHaveBeenCalledWith('/vagas', { params: { limite: 13, inicio: 12 } });
    expect(screen.getByRole('button', { name: 'Próxima' })).toBeDisabled();

    const uf = screen.getByLabelText('UF');
    const municipio = screen.getByLabelText('Município');
    const area = screen.getByLabelText('Área de trabalho');
    const escolaridade = screen.getByLabelText('Escolaridade mínima');
    expect(document.getElementById(uf.getAttribute('list')).options[0]).toHaveValue('SP');
    fireEvent.change(uf, { target: { value: 'sp' } });
    await waitFor(() => {
        expect(document.getElementById(municipio.getAttribute('list')).options[0]).toHaveValue('São Paulo');
    });
    fireEvent.change(municipio, { target: { value: 'São Paulo' } });
    fireEvent.change(area, { target: { value: ' Alimentação ' } });
    fireEvent.change(escolaridade, { target: { value: 'desconhecida' } });
    fireEvent.click(screen.getByRole('button', { name: 'Filtrar vagas' }));

    expect(await screen.findByRole('heading', { name: dadosVaga.titulo })).toBeInTheDocument();
    expect(api.get).toHaveBeenLastCalledWith('/vagas', {
        params: { limite: 13, inicio: 0, uf: 'SP', cidade: 'São Paulo', area_trabalho: 'Alimentação', escolaridade_desconhecida: true },
    });
    expect(screen.getByText(/Contato para candidatura: RH da padaria/)).toBeInTheDocument();
    expect(screen.getByRole('link', { name: /Candidatar-se à vaga/ })).toHaveAttribute('href', dadosVaga.url_candidatura);

    fireEvent.change(escolaridade, { target: { value: 'sem_exigencia' } });
    fireEvent.click(screen.getByRole('button', { name: 'Filtrar vagas' }));
    expect(await screen.findByText('Nenhuma vaga encontrada.')).toBeInTheDocument();
    expect(api.get).toHaveBeenLastCalledWith('/vagas', {
        params: { limite: 13, inicio: 0, uf: 'SP', cidade: 'São Paulo', area_trabalho: 'Alimentação', escolaridade: 'sem_exigencia' },
    });

    fireEvent.click(screen.getByRole('button', { name: 'Limpar filtros' }));
    expect(await screen.findByRole('heading', { name: 'Vaga 1' })).toBeInTheDocument();
    expect(api.get).toHaveBeenLastCalledWith('/vagas', { params: { limite: 13, inicio: 0 } });
    for (const campo of [uf, municipio, area, escolaridade]) expect(campo).toHaveValue('');
    expect(api.get.mock.calls.map(([url]) => url)).not.toContain('/usuarios/me');
}, 15000);

test('administrador cadastra, edita e encerra uma vaga mantendo o registro no histórico', async () => {
    let registro;
    localStorage.setItem(TOKEN_STORAGE_KEY, 'token-admin');
    api.get.mockImplementation(async (url) => {
        if (url === '/usuarios/me') return { data: { id: 3, nome_exibicao: 'Admin', tipo: 'administrador' } };
        if (url === '/admin/vagas') return { data: registro ? [registro] : [] };
        if (url.startsWith('/localidades/')) return { data: [] };
        throw new Error(`GET inesperado: ${url}`);
    });
    api.post.mockImplementation(async (_, dados) => {
        registro = { ...dados, id: 7 };
        return { data: registro };
    });
    api.put.mockImplementation(async (_, dados) => {
        registro = { ...dados, id: 7 };
        return { data: registro };
    });
    api.delete.mockRejectedValueOnce({ request: {} }).mockImplementationOnce(async () => {
        registro = { ...registro, ativa: false };
        return { status: 204 };
    });

    renderizarEm('/admin/vagas');
    fireEvent.click(await screen.findByRole('button', { name: 'Cadastrar vaga' }));
    const cadastro = within(screen.getByRole('dialog', { name: 'Cadastrar vaga' }));
    for (const [rotulo, valor] of [
        [/Título/, dadosVaga.titulo], [/Empresa/, dadosVaga.empresa], [/Área de trabalho/, dadosVaga.area_trabalho],
        [/UF/, dadosVaga.uf], [/Município/, dadosVaga.cidade],
    ]) {
        fireEvent.change(cadastro.getByLabelText(rotulo), { target: { value: valor } });
    }
    fireEvent.click(cadastro.getByRole('button', { name: 'Salvar vaga' }));
    expect(await cadastro.findByRole('alert')).toHaveTextContent('Informe um link ou um contato');
    expect(api.post).not.toHaveBeenCalled();
    fireEvent.change(cadastro.getByLabelText('Link para candidatura'), { target: { value: dadosVaga.url_candidatura } });
    fireEvent.click(cadastro.getByRole('button', { name: 'Salvar vaga' }));
    expect(await screen.findByRole('heading', { name: dadosVaga.titulo })).toBeInTheDocument();
    expect(api.post).toHaveBeenCalledWith('/vagas', dadosVaga);

    fireEvent.click(screen.getByRole('button', { name: `Editar vaga ${dadosVaga.titulo}` }));
    const edicao = within(screen.getByRole('dialog', { name: 'Editar vaga' }));
    expect(edicao.getByLabelText(/Município/)).toHaveValue(dadosVaga.cidade);
    expect(edicao.getByLabelText('Link para candidatura')).toHaveValue(dadosVaga.url_candidatura);
    fireEvent.change(edicao.getByLabelText('Escolaridade mínima'), { target: { value: 'sem_exigencia' } });
    fireEvent.click(edicao.getByRole('button', { name: 'Salvar vaga' }));
    expect(await screen.findByText('Escolaridade: Sem exigência')).toBeInTheDocument();
    expect(api.put).toHaveBeenCalledWith('/vagas/7', { ...dadosVaga, escolaridade_minima: 'sem_exigencia' });

    fireEvent.click(await screen.findByRole('button', { name: `Encerrar vaga ${dadosVaga.titulo}` }));
    const confirmacao = within(screen.getByRole('dialog', { name: /Encerrar a vaga/ }));
    expect(api.delete).not.toHaveBeenCalled();
    fireEvent.click(confirmacao.getByRole('button', { name: 'Encerrar vaga' }));
    expect(await confirmacao.findByRole('alert')).toHaveTextContent('Não foi possível conectar ao servidor');
    fireEvent.click(confirmacao.getByRole('button', { name: 'Encerrar vaga' }));
    expect(await screen.findByText('Encerrada')).toBeInTheDocument();
    expect(api.delete).toHaveBeenLastCalledWith('/vagas/7');
    expect(await screen.findByRole('heading', { name: dadosVaga.titulo })).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: `Encerrar vaga ${dadosVaga.titulo}` })).not.toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: `Editar vaga ${dadosVaga.titulo}` }));
    fireEvent.click(within(screen.getByRole('dialog', { name: 'Editar vaga' })).getByRole('button', { name: 'Salvar vaga' }));
    await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument());
    expect(await screen.findByText('Encerrada')).toBeInTheDocument();
    expect(api.put).toHaveBeenLastCalledWith('/vagas/7', {
        ...dadosVaga, ativa: false, escolaridade_minima: 'sem_exigencia',
    });
}, 15000);

test('gestão de vagas exige login e perfil de administrador', async () => {
    const visitante = renderizarEm('/admin/vagas');
    expect(await screen.findByRole('heading', { name: 'Entrar na Plataforma' })).toBeInTheDocument();
    visitante.unmount();

    sessaoDeEstudante();
    renderizarEm('/admin/vagas');
    expect(await screen.findByRole('alert')).toHaveTextContent('não possui permissão');
    expect(screen.queryByRole('link', { name: 'Gerenciar Vagas (Admin)' })).not.toBeInTheDocument();
    expect(api.get.mock.calls.map(([url]) => url)).not.toContain('/admin/vagas');
});
