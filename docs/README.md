# Plataforma EJA

Sistema da disciplina MAC0413/TAPOO para conectar estudantes da Educação de Jovens e Adultos a cursos externos, oportunidades de trabalho e licenciandos que oferecem orientação por e-mail.

O backend usa Python 3.15.2, FastAPI, SQLAlchemy, PostgreSQL e `uv`. O frontend React usa Material UI e React Router, com cliente Axios autenticado, sessão via `AuthContext` e rotas protegidas por papel. Todas as páginas do domínio estão implementadas.

- [Visão geral, problema, público-alvo, funcionalidades e execução](../README.md).
- [Execução, API, decisões e testes do backend](backend.md).
- [Organização e testes do frontend](../frontend/README.md).
- [Diagramas de classes, casos de uso e padrões](uml/README.md).
- [Relatório de boas práticas de programação e de POO](relatorios/boas-praticas.md) · [PDF](relatorios/boas-praticas.pdf).
- [Relatório de Padrões de Projeto e Trade-offs](relatorios/padroes.md) · [PDF](relatorios/padroes.pdf).
- [Relatório de testes de software](relatorios/testes.md) · [PDF](relatorios/testes.pdf).
- [Relatório de conceitos de POO aplicados](relatorios/conceitos-poo.md) · [PDF](relatorios/conceitos-poo.pdf).
- [Publicação](../DEPLOY.md).

O código está em `backend/`, os dados iniciais em `backend/data/`, a interface em `frontend/` e a configuração dos serviços em `compose.yaml`.
