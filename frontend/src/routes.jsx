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
