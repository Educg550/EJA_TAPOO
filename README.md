# Plataforma EJA

Sistema web da disciplina MAC0413/TAPOO que reúne, em um só lugar, cursos gratuitos, vagas de trabalho e orientação de estudos para estudantes da Educação de Jovens e Adultos (EJA).

## Acesse

- **Aplicação:** <https://plataforma-eja.onrender.com>
- **API:** <https://plataforma-eja-api.onrender.com> ([Swagger](https://plataforma-eja-api.onrender.com/docs))

A versão publicada usa o plano gratuito do Render. A API adormece após 15 minutos sem uso, e o primeiro acesso depois disso pode levar cerca de um minuto.

## O problema

A EJA atende quem não concluiu o ensino fundamental ou médio na idade regular. São, em geral, pessoas que trabalham, procuram emprego ou cuidam da família, e que voltam a estudar para conseguir um trabalho melhor ou continuar a formação.

O público potencial é grande. Em 2025, 42,6% das pessoas com 25 anos ou mais no Brasil não haviam concluído a educação básica obrigatória, e 8,4 milhões de pessoas com 15 anos ou mais não sabiam ler e escrever (IBGE, PNAD Contínua Educação 2025). Ainda assim, as matrículas na EJA passaram de 2.391.319 em 2024 para 2.252.069 em 2025 (Inep, Censo Escolar da Educação Básica 2025). Entre os 7,7 milhões de jovens de 14 a 29 anos que não completaram o ensino médio, a necessidade de trabalhar foi o motivo mais citado para abandonar ou nunca frequentar a escola, por 43,0% deles (IBGE, PNAD Contínua Educação 2025).

Esses números indicam que muitos estudantes da EJA tentam conciliar estudo e trabalho. Três dificuldades se somam:

- **Informação espalhada.** Cursos gratuitos de qualificação e vagas que aceitam baixa escolaridade existem, mas ficam em sites diferentes, misturados a ofertas que não servem a esse público.
- **Pouco tempo e pouca familiaridade digital.** Procurar e comparar oportunidades em vários portais exige tempo e prática que quem divide o dia entre trabalho e estudo raramente tem.
- **Falta de acompanhamento.** Fora da sala de aula, o estudante raramente tem a quem perguntar sobre uma matéria, o que torna mais difícil continuar estudando.

A plataforma ataca esses três pontos: organiza um catálogo de cursos abertos e gratuitos, reúne vagas com filtros simples por local, área e escolaridade, e liga o estudante a licenciandos (estudantes de licenciatura) dispostos a orientá-lo por e-mail. O licenciando, por sua vez, ganha experiência de ensino com o público que vai encontrar na profissão.

Fontes:

- IBGE. [*Educação 2025*: PNAD Contínua](https://biblioteca.ibge.gov.br/visualizacao/livros/liv102286_informativo.pdf). Rio de Janeiro: IBGE, 2026. Informativo, p. 2 (analfabetismo), 4 (educação básica), 10 e 11 (abandono). A série 2016–2025 foi repesada com base no Censo 2022; não compare com edições anteriores.
- Inep. [*Censo Escolar da Educação Básica 2025*: apresentação coletiva](https://download.inep.gov.br/censo_escolar/resultados/2025/apresentacao_coletiva.pdf). Brasília: Inep, 2026. Slide 24, matrículas iniciais da EJA.

## Público-alvo

- **Estudantes da EJA**, o público principal: jovens e adultos em processo de escolarização que buscam qualificação, emprego e apoio nos estudos.
- **Licenciandos**, futuros professores que oferecem orientação voluntária e informam as disciplinas em que atuam e sua disponibilidade.
- **Administradores**, responsáveis por manter o catálogo de vagas atualizado.

A interface foi pensada para quem tem pouca prática com computadores: textos diretos, botões grandes, confirmação antes de ações importantes, navegação por teclado e compatibilidade com leitores de tela.

## Funcionalidades

Todas as funcionalidades abaixo estão implementadas e cobertas por testes automatizados.

**Sem login (visitante)**

- **Cursos externos:** catálogo de cursos abertos e gratuitos da Escola Virtual de Governo (Enap), com busca pelo título, carga horária, prazo para concluir, link para a inscrição no site oficial e paginação em grupos de cinco páginas.
- **Vagas de trabalho:** vagas com inscrições abertas, filtradas por UF e município (lista oficial do IBGE), área de trabalho e escolaridade mínima, com link ou contato para a candidatura.
- **Cadastro e login** como estudante ou licenciando.

**Estudante da EJA**

- **Buscar orientadores:** lista de licenciandos com disciplinas e disponibilidade, sem expor e-mails, e envio de pedido de apoio com confirmação.
- **Minhas solicitações:** acompanhamento dos pedidos (aguardando, aceito, recusado ou cancelado), cancelamento de pedidos pendentes e acesso ao e-mail do orientador depois do aceite.

**Licenciando**

- **Minhas solicitações:** aceitar ou recusar pedidos recebidos e ver o e-mail do estudante depois do aceite.
- **Meu perfil de orientador:** edição das disciplinas e da disponibilidade, com prévia de como os estudantes veem o perfil.

**Administrador**

- **Gerenciar vagas:** consulta de todas as vagas, inclusive encerradas e vencidas, além de cadastro, edição e encerramento. O encerramento preserva o histórico.

Os e-mails dos participantes só ficam visíveis para os dois envolvidos e somente depois que o licenciando aceita o pedido. A conversa acontece fora da plataforma, por e-mail.

### Limitações conhecidas

- Não há recuperação de senha, envio automático de e-mails nem candidatura dentro da plataforma: a candidatura é feita no site da empresa.
- Os cursos importados foram filtrados por tipo de oferta e carga horária, mas não passaram por curadoria pedagógica para a EJA.
- As vagas importadas não informam escolaridade mínima; um administrador pode preenchê-la. Os filtros de cidade e área comparam o texto exato.

## Tecnologia

- **Frontend:** React com Material UI e React Router, responsivo e com tema acessível.
- **Backend:** Python 3.15, FastAPI e SQLAlchemy, com controle de acesso por papel, senhas com Argon2 e tokens de sessão armazenados apenas como hash.
- **Banco de dados:** PostgreSQL.
- **Integração externa:** API de localidades do IBGE para estados e municípios.
- **Execução:** Docker Compose, com três serviços (`db`, `api` e `web`).

## Como executar

Requer [Docker](https://docs.docker.com/get-docker/) com Docker Compose. Todos os comandos são executados na raiz do repositório.

1. Crie o arquivo de configuração e defina a senha do banco em `POSTGRES_PASSWORD`. Use uma senha sem caracteres reservados de URL, como `@ : / ? #`:

   ```sh
   cp .env.example .env
   ```

2. Construa e inicie os serviços:

   ```sh
   docker compose up --build -d
   ```

3. Na primeira execução, importe os catálogos (1.029 cursos e 138 vagas) e crie um administrador. O segundo comando pede a senha no terminal, com 12 a 128 caracteres:

   ```sh
   docker compose exec api uv run --no-sync python -m backend.cli importar
   docker compose exec api uv run --no-sync python -m backend.cli criar-admin --nome Administrador --email admin@example.com
   ```

4. Acesse:

   - Aplicação: <http://localhost:3000>
   - API: <http://localhost:8000>
   - Documentação interativa da API (Swagger): <http://localhost:8000/docs>

Contas de estudante e licenciando são criadas pela própria aplicação, em **Criar Conta**. Não existe administrador nem senha padrão.

Para parar, use `docker compose down`; os dados ficam preservados. `docker compose down --volumes` apaga o banco. O PostgreSQL só aplica `POSTGRES_PASSWORD` na primeira criação do volume: se a senha do `.env` mudar depois, a API não consegue se conectar até que a senha antiga volte ao arquivo ou o volume seja recriado.

### Desenvolvimento

Para recarregar automaticamente o backend e o frontend a cada alteração:

```sh
docker compose -f compose.yaml -f compose.dev.yaml up --build -d
```

### Testes

```sh
# Backend: SQLite em memória por padrão (ver docs/backend.md para PostgreSQL)
uv run --project backend pytest backend/tests -q

# Frontend: requer Node.js 20 ou mais recente (a imagem Docker usa Node 24)
cd frontend && npm ci && npm test
```

Sem Node.js 20 local, os testes do frontend podem rodar na imagem Docker do projeto:

```sh
cd frontend
docker build --target deps -t eja-frontend-deps .
docker run --rm -e CI=true -v "$PWD/src:/app/src:ro" -v "$PWD/public:/app/public:ro" \
  eja-frontend-deps npx react-scripts test --watchAll=false
```

### Publicação

O passo a passo para publicar gratuitamente (Render e Neon) está em [DEPLOY.md](DEPLOY.md).

## Documentação

- [Backend: execução sem Docker, rotas, regras de domínio e testes](docs/backend.md)
- [Frontend: organização e testes](frontend/README.md)
- [Diagramas UML de classes, casos de uso e padrões](docs/uml/README.md)
- [Contrato OpenAPI](docs/openapi.json)
- [Publicação](DEPLOY.md)
