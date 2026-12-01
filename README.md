# Plataforma EJA

Sistema web da disciplina MAC0413/TAPOO que reúne, em um só lugar, cursos gratuitos, vagas de trabalho e orientação de estudos para estudantes da Educação de Jovens e Adultos (EJA).

## Acesse

- **Aplicação:** <https://plataforma-eja.onrender.com>
- **API:** <https://plataforma-eja-api.onrender.com> ([Swagger](https://plataforma-eja-api.onrender.com/docs))

A versão publicada usa o plano gratuito do Render. A API adormece após 15 minutos sem uso, e o primeiro acesso depois disso pode levar cerca de um minuto.

## Equipe

- Rafael Dias — NUSP 14804152
- Tiago Hudler — NUSP 11203631
- Sebastian Aguilera Novoa — NUSP 14551147
- Vinicius Gomes Paz — NUSP 14611140
- Eduardo Guedes — NUSP 13672752

---

## 1. O que é o projeto

**Plataforma EJA** (`Descrição do Trabalho - TAPOO.pdf`). Conecta estudantes da *Educação de Jovens e Adultos* (EJA) com:

- **cursos externos** (navegação pública gratuita, sem login),
- **vagas de trabalho** (*vagas*, listagem pública com filtros, sem login),
- **licenciandos** — estudantes universitários em formação docente que oferecem orientação individual por e-mail.

**Papéis:** `estudante` (estudante da EJA), `licenciando`, `administrador`.
**Stack:** FastAPI + SQLAlchemy + PostgreSQL (Python 3.15.2, `uv`); React (Create React App) + Material UI + React Router + Axios; nginx; **Docker Compose**.
**Segurança:** senhas com hash **Argon2** (`pwdlib` `PasswordHash.recommended()`); tokens de sessão Bearer (24 h, armazenados com hash SHA-256).
**Idioma:** nomes de domínio e interface em **português**.

### O problema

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

### Público-alvo

- **Estudantes da EJA**, o público principal: jovens e adultos em processo de escolarização que buscam qualificação, emprego e apoio nos estudos.
- **Licenciandos**, futuros professores que oferecem orientação voluntária e informam as disciplinas em que atuam e sua disponibilidade.
- **Administradores**, responsáveis por manter o catálogo de vagas atualizado.

A interface foi pensada para quem tem pouca prática com computadores: textos diretos, botões grandes, confirmação antes de ações importantes, navegação por teclado e compatibilidade com leitores de tela.

### Como executar

Requer [Docker](https://docs.docker.com/get-docker/) com Docker Compose. Todos os comandos são executados na raiz do repositório.

1. Crie o arquivo de configuração e defina a senha do banco em `POSTGRES_PASSWORD`. Use uma senha sem caracteres reservados de URL, como `@ : / ? #`:

   ```sh
   cp .env.example .env
   ```

2. Construa e inicie os serviços:

   ```sh
   docker compose up --build -d
   ```

3. Na primeira execução, importe os catálogos (1.029 cursos e 138 vagas; o catálogo público mostra 1.027 cursos porque oculta a oferta exclusiva e a de carga horária zero) e crie um administrador. O segundo comando pede a senha no terminal, com 12 a 128 caracteres:

   ```sh
   docker compose exec api uv run --no-sync python -m backend.cli importar
   docker compose exec api uv run --no-sync python -m backend.cli criar-admin --nome Administrador --email admin@example.com
   ```

4. Acesse:

- Aplicação (Frontend): <http://localhost:3000>
- API: <http://localhost:8000>
- Documentação interativa da API (Swagger): <http://localhost:8000/docs>

Contas de estudante e licenciando são criadas pela própria aplicação, em **Criar Conta**. Não existe administrador nem senha padrão.

Para parar, use `docker compose down`; os dados ficam preservados. `docker compose down --volumes` apaga o banco. O PostgreSQL só aplica `POSTGRES_PASSWORD` na primeira criação do volume: se a senha do `.env` mudar depois, a API não consegue se conectar até que a senha antiga volte ao arquivo ou o volume seja recriado.

#### Desenvolvimento

Para recarregar automaticamente o backend e o frontend a cada alteração:

```sh
docker compose -f compose.yaml -f compose.dev.yaml up --build -d
```

#### Testes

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

### Tecnologia

- **Frontend:** React com Material UI e React Router, responsivo e com tema acessível.
- **Backend:** Python 3.15, FastAPI e SQLAlchemy, com controle de acesso por papel, senhas com Argon2 e tokens de sessão armazenados apenas como hash.
- **Banco de dados:** PostgreSQL.
- **Integração externa:** API de localidades do IBGE para estados e municípios.
- **Execução:** Docker Compose, com três serviços (`db`, `api` e `web`).

### Padrões de projeto

Os padrões de projeto ajudam a organizar responsabilidades, reduzir duplicação e facilitar a evolução do sistema. O padrão State concentra as regras de transição e acesso dos estados das solicitações; o Template Method reutiliza o fluxo comum de importação de cursos e vagas, deixando a leitura e a conversão específicas para cada formato. Essas escolhas tornam a manutenção mais eficiente e previsível. Veja os diagramas de [classes](docs/uml/classes.svg), [casos de uso](docs/uml/casos-de-uso.svg) e [padrões](docs/uml/padroes.svg).

---

## 2. Estrutura de pastas

O pacote de entrega (`.zip`) tem a árvore abaixo, que é o repositório sem as fontes dos documentos.

```text
plataforma-eja/
├── README.md                    visão geral, execução, requisitos e esta árvore
├── compose.yaml                 serviços db (PostgreSQL 17), api e web; volume persistente; healthcheck
├── compose.dev.yaml             sobreposição de desenvolvimento: hot reload com fontes montadas
├── .env.example                 modelo do .env (POSTGRES_PASSWORD); o .env não é versionado
├── .gitignore, .dockerignore
├── backend/                     API FastAPI (pacote Python)
│   ├── domain.py                classes de domínio: Usuario e papéis, SolicitacaoApoio (State), vagas e cursos
│   ├── database.py              mapeamento SQLAlchemy das próprias classes de domínio
│   ├── schemas.py               DTOs Pydantic de entrada e saída
│   ├── main.py                  rotas, transações e tratamento de erros
│   ├── security.py              Argon2 e tokens de sessão
│   ├── importacao.py            importadores de cursos e vagas (Template Method)
│   ├── cli.py                   comandos init-db, importar e criar-admin
│   ├── data/
│   │   ├── catalogo_evg.csv     catálogo de cursos da Escola Virtual de Governo
│   │   └── vagas_eja.json       vagas iniciais
│   ├── tests/
│   │   ├── conftest.py          banco de teste (SQLite em memória ou PostgreSQL eja_test)
│   │   ├── test_backend.py      API, domínio, permissões, validação e concorrência
│   │   └── test_padroes.py      verificação dos padrões de projeto
│   ├── Dockerfile, pyproject.toml, uv.lock, .python-version
│   └── README.md
├── frontend/                    aplicação React (Create React App)
│   ├── src/
│   │   ├── App.js, index.js
│   │   ├── routes.jsx           fonte única das rotas, papéis e menu
│   │   ├── pages/               Cursos, Vagas, Login, Cadastro, Licenciandos, Solicitações,
│   │   │                        Meu perfil e administração de vagas
│   │   ├── components/          layout, rota protegida, paginação, diálogo de confirmação,
│   │   │                        cartão de licenciando e componentes de vagas
│   │   ├── context/AuthContext.jsx   sessão, login, cadastro e logout
│   │   ├── services/            cliente Axios (api.js), tradução de erros e um arquivo por recurso
│   │   ├── theme/theme.js       tema acessível do Material UI
│   │   └── App.test.js, routes.test.js, setupTests.js
│   ├── public/                  index.html, ícones e manifest
│   ├── Dockerfile, nginx.conf, package.json, package-lock.json
│   └── README.md
└── docs/
    ├── README.md                índice da documentação
    ├── backend.md               execução sem Docker, rotas, regras de domínio e testes
    ├── openapi.json             contrato da API, verificado por teste
    ├── uml/
    │   ├── classes.svg          diagrama de classes
    │   ├── casos-de-uso.svg     diagrama de casos de uso
    │   └── padroes.svg          State e Template Method
    └── relatorios/
        ├── boas-praticas.pdf    boas práticas de programação e de POO
        ├── padroes.pdf          catálogo de padrões de projeto e trade-offs
        ├── testes.pdf           testes de software
        ├── conceitos-poo.pdf    conceitos de POO aplicados
        └── evidencias/          logs e capturas do pytest, do Jest, da cobertura e do Ruff
```

O [repositório no GitHub](https://github.com/Educg550/EJA_TAPOO) também guarda as fontes desses documentos: os diagramas em PlantUML (`docs/uml/*.puml`), os relatórios em Markdown (`docs/relatorios/*.md`) e em LaTeX (`docs/relatorios/latex/`, gerados com `make`), além do enunciado da atividade.

### Modelo mental

```text
compose.yaml ──► db (PostgreSQL) ◄── api (FastAPI backend/) ◄── web (nginx + React frontend/)
                                        ▲                                │
                                        │  HTTP /openapi.json            ▼
                                        └────────── contrato: docs/openapi.json
```

- Separação: domínio puro ↔ persistência ↔ fronteira da API; frontend só fala com a API via `src/services/`.
- Convenções: nomes em português; `*Entrada`/`*Saida`; paginação `limite`/`inicio`; `X-Total-Count`; 204 vazio; CORS `X-Total-Count`.
- Executar da raiz do repositório; `backend` é pacote (`backend.main:app`, `python -m backend.cli`).
- **Python 3.15.2**; o código já usa sintaxe 3.15 (`lazy import`, PEP 758 `except X, Y, Z:` sem parênteses).

---

## 3. Funcionalidades atuais

Todas as funcionalidades abaixo estão implementadas e cobertas por testes automatizados.

### Visitantes

- **Cursos externos:** cursos abertos e gratuitos da Escola Virtual de Governo (Enap), com busca por título, carga horária, prazo para conclusão, link para inscrição no site oficial e navegação em grupos de cinco páginas.
- **Vagas de trabalho:** oportunidades com inscrições abertas, filtradas por estado, município (com dados oficiais do IBGE), área e escolaridade mínima. Cada vaga informa como se candidatar por link ou contato.
- **Cadastro e login:** criação de conta como estudante da EJA ou licenciando.

### Estudantes da EJA

- **Buscar orientadores:** consulta aos licenciandos, suas disciplinas e disponibilidade, e envio de pedido de apoio com confirmação.
- **Acompanhar solicitações:** consulta dos pedidos (aguardando, aceitos, recusados ou cancelados), cancelamento enquanto aguardam resposta e acesso ao e-mail do orientador após o aceite.

### Licenciandos

- **Responder a solicitações:** aceitar ou recusar pedidos recebidos e, após o aceite, consultar o e-mail do estudante.
- **Manter o perfil:** editar disciplinas e disponibilidade e pré-visualizar como o perfil aparece para os estudantes.

### Administradores

- **Gerenciar vagas:** consultar todas as vagas, inclusive encerradas ou vencidas; cadastrar, editar e encerrar vagas. O encerramento preserva o histórico.

**Privacidade:** os e-mails ficam ocultos até o aceite e só são compartilhados entre as pessoas envolvidas no pedido. A conversa acontece por e-mail, fora da plataforma.

---

## 4. Comportamento transversal

- **Validação**: Pydantic estrito; `extra="forbid"`; remoção de espaços; validadores de campo/modelo; formato customizado de **422** `{detail:[{loc,msg,type}]}`.
- **Erros**: 401 (+`WWW-Authenticate`), 403 `PermissionError`, **409** `ValueError`→conflito + `IntegrityError`→"Registro duplicado ou relação inválida.", 404, 422, 502 (IBGE), 204 vazios. Erros de domínio como `PermissionError`/`ValueError`.
- **Paginação**: `limite` (1–100, padrão 20), `inicio` (≥0); `X-Total-Count`; exposto via CORS; ordenação determinística.
- **CORS**: `CORS_ORIGINS` (padrão `http://localhost:3000,http://127.0.0.1:3000`); GET/POST/PUT/DELETE; `Authorization`, `Content-Type`; expõe `X-Total-Count`.
- **Persistência**: PostgreSQL; `DATABASE_URL`; 5 tabelas; FKs; `with_for_update()` nas transições de solicitação; `init-db` só cria.
- **Contrato**: `docs/openapi.json` regenerado de `app.openapi()`; teste garante sincronia; Swagger UI.
- **Padrões de projeto** (ver `docs/uml/padroes.*`, `test_padroes.py`): **State** (`EstadoApoio` e subclasses), **Template Method** (`Importador`, `@final`) e **DTO** (`schemas.py`). Também usa herança de tabela única no mapeamento e injeção de dependência do FastAPI (`DB`, `Atual`, `Credenciais`). As permissões por papel são polimorfismo (`permissoes()`), não um padrão GoF. Frontend: tabela única de rotas, context, rotas protegidas, componentes/services compartilhados.

---

## 5. Testes

**Backend** (`backend/tests/`, pytest; `conftest.py`: SQLite `sqlite://` em memória ou `TEST_DATABASE_URL` exigindo nome `eja_test`; FK ligada; `TestClient`; `app.dependency_overrides`):
- `test_backend.py` (~820 linhas): auth/papéis, validação, máquina de estados, transições/permissões, privacidade de contatos, paginação/filtros, sementes, sincronia OpenAPI, códigos de erro, 404/409/422…
- `test_padroes.py`: verificações de padrões de projeto.
- **Resultado (Docker, Python 3.15.2, PostgreSQL 17 como `eja_test`): 74 aprovados, 0 ignorados**, incluindo os dois testes que exigem PostgreSQL (`test_backend.py:411` bloqueio de linha, `:443` concorrência de conexões). Sem `TEST_DATABASE_URL`, esses dois são ignorados e os outros 72 rodam em SQLite. Ruff (`check` e `format --check`) sem apontamentos.
- Comando: `uv run --project backend pytest backend/tests -q`.

**Frontend** (`frontend/src/App.test.js`, ~1.100 linhas, e `routes.test.js`; `setupTests.js`; simula `services/api.js`): navegação, login, cadastro, sessão, logout, busca/paginação de cursos, vagas (filtros, paginação e gestão pelo administrador), busca de orientadores, solicitações dos dois papéis (aceitar/recusar/cancelar/contatos/conflitos), perfil de licenciando. **Resultado (imagem Docker do projeto, Node 24): 2 suítes, 128 testes aprovados.** Comando: `npm test` (ou o fluxo Docker em "Testes", na seção 1).

---

## 6. Cobertura dos requisitos

**Funcionais**
1. ✅ Buscar cursos por título + filtrar vagas por UF, município, área, escolaridade, sem login.
2. ✅ Cadastrar, entrar; licenciando edita disciplinas e disponibilidade.
3. ✅ Solicitar/aceitar/recusar/cancelar apoio conforme papel; **libera os e-mails dos participantes após o aceite**.
4. ✅ Admin cadastrar/editar/encerrar vagas; listar todas.
5. ✅ Uso da API pública para consulta de referência geográfica, [Instituto Brasileiro de Geografia e Estatística (IBGE)](https://servicodados.ibge.gov.br/api/docs/).

**Não funcionais**
- ✅ Interface web responsiva (React + MUI).
- ✅ FastAPI, **controle de acesso por papel**, **Argon2**.
- ✅ PostgreSQL; execução local via **Docker Compose**.

---

## 7. O que *não* está (ainda) implementado / lacunas conhecidas

- Sem mensageria interna — contato só por e-mail após liberação.
- Admin só gerencia **vagas**; sem admin de usuários/cursos.
- **Sem migrações de banco** (`init-db` só `create_all`).
- Sem redefinição de senha, sem verificação de e-mail, sem rate limiting, sem refresh tokens, sem promoção a admin.
- Sementes só via CLI `importar`; nada importa automaticamente no startup.
- Sem filtragem personalizada por estudante; filtros de vagas manuais.
- Sem envio de e-mail.
- Sem candidatura dentro da plataforma: a candidatura é feita no site da empresa.
- Os cursos importados foram filtrados por tipo de oferta e carga horária, mas não passaram por curadoria pedagógica para a EJA.
- As vagas importadas não informam escolaridade mínima; um administrador pode preenchê-la. Os filtros de cidade e área comparam o texto exato.
- Peculiaridade menor: `backend/main.py` usa `lazy import httpx` + `except httpx.HTTPError, ValueError, KeyError, TypeError:` — válido em **Python 3.15**, não em versões antigas.

---

## 8. Documentação

- [Backend: execução sem Docker, rotas, regras de domínio e testes](docs/backend.md)
- [Frontend: organização e testes](frontend/README.md)
- Diagramas UML: [classes](docs/uml/classes.svg), [casos de uso](docs/uml/casos-de-uso.svg) e [padrões](docs/uml/padroes.svg)
- [Contrato OpenAPI](docs/openapi.json)

### Relatórios

- [Boas práticas de programação e de POO](docs/relatorios/boas-praticas.pdf)
- [Catálogo de padrões de projeto e trade-offs](docs/relatorios/padroes.pdf)
- [Testes de software](docs/relatorios/testes.pdf)
- [Conceitos de POO aplicados](docs/relatorios/conceitos-poo.pdf)
