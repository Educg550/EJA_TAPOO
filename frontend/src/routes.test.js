import rotas, { DESTINO_PADRAO, destinoPermitido } from './routes';

const PAPEIS = ['estudante', 'licenciando', 'administrador'];
const usuarioCom = (tipo) => ({ id: 1, nome_exibicao: 'Teste', tipo });

// Matriz completa rota × papel, derivada da própria tabela de rotas: uma rota nova
// ou um papel alterado em routes.jsx entra automaticamente na verificação.
const ROTAS_DE_CONTA = ['/login', '/cadastro'];
const casos = rotas
    .filter(({ caminho }) => !ROTAS_DE_CONTA.includes(caminho))
    .flatMap(({ caminho, papeis }) =>
        PAPEIS.map((tipo) => {
            const permitido = !papeis || papeis.includes(tipo);
            return [caminho, tipo, permitido ? caminho : DESTINO_PADRAO];
        }),
    );

describe('destinoPermitido', () => {
    test.each(casos)('%s para %s leva a %s', (caminho, tipo, esperado) => {
        expect(destinoPermitido(caminho, usuarioCom(tipo))).toBe(esperado);
    });

    test('cobre o caso do bug: licenciando vindo de /licenciandos vai para a página inicial', () => {
        expect(destinoPermitido('/licenciandos', usuarioCom('licenciando'))).toBe('/cursos');
    });

    test('estudante vindo de /licenciandos continua indo para lá', () => {
        expect(destinoPermitido('/licenciandos', usuarioCom('estudante'))).toBe('/licenciandos');
    });

    test.each(PAPEIS)('nenhum destino devolvido para %s é uma rota que ele não pode acessar', (tipo) => {
        const usuario = usuarioCom(tipo);
        rotas.forEach(({ caminho }) => {
            const destino = destinoPermitido(caminho, usuario);
            const rota = rotas.find((r) => r.caminho === destino);
            expect(rota).toBeDefined();
            expect(!rota.papeis || rota.papeis.includes(tipo)).toBe(true);
        });
    });

    test.each(ROTAS_DE_CONTA)('%s nunca é destino, para não criar ciclo de redirecionamento', (caminho) => {
        PAPEIS.forEach((tipo) => expect(destinoPermitido(caminho, usuarioCom(tipo))).toBe(DESTINO_PADRAO));
    });

    test.each([
        ['rota inexistente', '/nao-existe'],
        ['subcaminho de rota protegida', '/admin/vagas/1'],
        ['prefixo parcial', '/licenciandos-falso'],
        ['raiz', '/'],
        ['texto vazio', ''],
        ['URL externa', 'https://exemplo.com/licenciandos'],
        ['caminho relativo', 'licenciandos'],
    ])('%s leva à página inicial', (_, caminho) => {
        expect(destinoPermitido(caminho, usuarioCom('estudante'))).toBe(DESTINO_PADRAO);
    });

    test.each([undefined, null, 42, { pathname: '/licenciandos' }])(
        'origem inválida (%p) leva à página inicial',
        (caminho) => {
            expect(destinoPermitido(caminho, usuarioCom('estudante'))).toBe(DESTINO_PADRAO);
        },
    );

    test('barra no final é tolerada sem abrir exceção de permissão', () => {
        expect(destinoPermitido('/licenciandos/', usuarioCom('estudante'))).toBe('/licenciandos');
        expect(destinoPermitido('/licenciandos/', usuarioCom('licenciando'))).toBe(DESTINO_PADRAO);
    });

    test('sem usuário (papel ainda desconhecido) não libera rota protegida', () => {
        expect(destinoPermitido('/licenciandos', null)).toBe(DESTINO_PADRAO);
        expect(destinoPermitido('/licenciandos', undefined)).toBe(DESTINO_PADRAO);
    });

    test('usuário sem tipo ou com tipo desconhecido só recebe rotas públicas', () => {
        expect(destinoPermitido('/solicitacoes', { id: 1 })).toBe(DESTINO_PADRAO);
        expect(destinoPermitido('/solicitacoes', usuarioCom('visitante'))).toBe(DESTINO_PADRAO);
        expect(destinoPermitido('/vagas', usuarioCom('visitante'))).toBe('/vagas');
    });
});
