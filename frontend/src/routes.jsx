import React from 'react';
import SchoolIcon from '@mui/icons-material/School';
import WorkIcon from '@mui/icons-material/Work';
import PeopleIcon from '@mui/icons-material/People';
import ForumIcon from '@mui/icons-material/Forum';
import PersonIcon from '@mui/icons-material/Person';
import AdminPanelSettingsIcon from '@mui/icons-material/AdminPanelSettings';
import LoginPage from './pages/LoginPage';
import CadastroPage from './pages/CadastroPage';
import CursosPage from './pages/CursosPage';
import VagasPage from './pages/VagasPage';
import AdminVagasPage from './pages/AdminVagasPage';
import LicenciandosPage from './pages/LicenciandosPage';
import SolicitacoesPage from './pages/SolicitacoesPage';
import MeuPerfilPage from './pages/MeuPerfilPage';

// Fonte única das rotas: o App monta as rotas e o MainLayout monta o menu a partir desta tabela.
// `papeis` ausente = rota pública; `menu` ausente = rota fora do menu de navegação.
const rotas = [
    {
        caminho: '/cursos',
        componente: CursosPage,
        menu: { texto: 'Cursos Externos', icone: <SchoolIcon /> },
    },
    {
        caminho: '/vagas',
        componente: VagasPage,
        menu: { texto: 'Vagas de Trabalho', icone: <WorkIcon /> },
    },
    {
        caminho: '/login',
        componente: LoginPage,
    },
    {
        caminho: '/cadastro',
        componente: CadastroPage,
    },
    {
        caminho: '/licenciandos',
        componente: LicenciandosPage,
        papeis: ['estudante'],
        menu: { texto: 'Buscar Orientadores', icone: <PeopleIcon /> },
    },
    {
        caminho: '/solicitacoes',
        componente: SolicitacoesPage,
        papeis: ['estudante', 'licenciando'],
        menu: { texto: 'Minhas Solicitações', icone: <ForumIcon /> },
    },
    {
        caminho: '/meu-perfil',
        componente: MeuPerfilPage,
        papeis: ['licenciando'],
        menu: { texto: 'Meu Perfil de Orientador', icone: <PersonIcon /> },
    },
    {
        caminho: '/admin/vagas',
        componente: AdminVagasPage,
        papeis: ['administrador'],
        menu: { texto: 'Gerenciar Vagas (Admin)', icone: <AdminPanelSettingsIcon /> },
    },
];

export default rotas;

export const DESTINO_PADRAO = '/cursos';

// Telas de conta nunca são destino pós-login: com sessão ativa elas redirecionam, e o ciclo não acabaria.
const ROTAS_DE_CONTA = ['/login', '/cadastro'];

// Decide para onde levar o usuário depois de entrar ou criar conta. Devolve `caminho` só se ele for
// uma rota conhecida que o papel do usuário pode acessar; senão, a página inicial.
// O papel só é conhecido depois do login, então chame com o usuário já autenticado.
export function destinoPermitido(caminho, usuario) {
    if (typeof caminho !== 'string' || !usuario) {
        return DESTINO_PADRAO;
    }
    const normalizado = caminho.length > 1 ? caminho.replace(/\/+$/, '') : caminho;
    if (ROTAS_DE_CONTA.includes(normalizado)) {
        return DESTINO_PADRAO;
    }
    const rota = rotas.find((r) => r.caminho === normalizado);
    if (!rota || (rota.papeis && !rota.papeis.includes(usuario.tipo))) {
        return DESTINO_PADRAO;
    }
    return normalizado;
}
