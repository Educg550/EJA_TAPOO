# Plataforma EJA

Projeto da disciplina MAC0413/TAPOO.

## Acesse

- **Aplicação:** <https://plataforma-eja.onrender.com>
- **API:** <https://plataforma-eja-api.onrender.com> ([Swagger](https://plataforma-eja-api.onrender.com/docs))

A versão publicada usa o plano gratuito do Render. A API adormece após 15 minutos sem uso, e o primeiro acesso depois disso pode levar cerca de um minuto.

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

3. Na primeira execução, importe os catálogos (1.029 cursos e 138 vagas) e crie um administrador. O segundo comando pede a senha no terminal, com 12 a 128 caracteres:

   ```sh
   docker compose exec api uv run --no-sync python -m backend.cli importar
   docker compose exec api uv run --no-sync python -m backend.cli criar-admin --nome Administrador --email admin@example.com
   ```

4. Acesse:

- Aplicação (Frontend) <htt://localhost:3000>
- Backend <http://localhost:8000>
- API <http://localhost:8000>
- Documentação interativa da API (Swagger) <http://localhost:8000/docs>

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

#### Publicação

O passo a passo para publicar gratuitamente (Render e Neon) está em [DEPLOY.md](DEPLOY.md).

### Tecnologia

- **Frontend:** React com Material UI e React Router, responsivo e com tema acessível.
- **Backend:** Python 3.15, FastAPI e SQLAlchemy, com controle de acesso por papel, senhas com Argon2 e tokens de sessão armazenados apenas como hash.
- **Banco de dados:** PostgreSQL.
- **Integração externa:** API de localidades do IBGE para estados e municípios.
- **Execução:** Docker Compose, com três serviços (`db`, `api` e `web`).

### Padrões de projeto

Os padrões de projeto ajudam a organizar responsabilidades, reduzir duplicação e facilitar a evolução do sistema. O padrão State concentra as regras de transição e acesso dos estados das solicitações; o Template Method reutiliza o fluxo comum de importação de cursos e vagas, deixando a leitura e a conversão específicas para cada formato. Essas escolhas tornam a manutenção mais eficiente e previsível. Veja os diagramas em [UML da plataforma EJA](./docs/uml/README.md).

---

## 2. Estrutura de pastas

### Raiz

| Entrada | O que é |
|---|---|
| `backend/` | Aplicação Python FastAPI |
| `frontend/` | Aplicação web React |
| `docs/` | `backend.md`, contrato OpenAPI versionado `openapi.json`, `uml/`, `README.md` |
| `compose.yaml` | Stack Docker Compose: `db` (postgres:17), `api`, `web`; volume `postgres` persistente; banco não exposto ao host; healthcheck; comando `init-db` + uvicorn |
| `compose.dev.yaml` | Overlay de desenvolvimento: hot reload + fontes montadas (bind mounts) |
| `.env` / `.env.example` | Variáveis de ambiente; `.env` **não** versionado |
| `.dockerignore`, `.gitignore`, `.git/` | Arquivos padrão de ignore/VCS |
| `DEPLOY.md` | Guia de implantação |
| `README.md` | Visão geral, requisitos funcionais/não funcionais, instruções de execução |
| `Descrição do Trabalho - TAPOO.pdf` | Enunciado original da atividade |

### `backend/`

| Arquivo | Responsabilidade |
|---|---|
| `main.py` (~373 linhas) | `app` FastAPI: CORS, handlers de exceção customizados (422/403/409/404), todas as rotas |
| `domain.py` | Modelo de domínio puro (sem banco): `Usuario` (ABC) → `EstudanteEJA`, `Licenciando`, `Administrador`; `SolicitacaoApoio`; `CursoExterno`; `OportunidadeTrabalho`; enums `Escolaridade`, `EstadoSolicitacao`; **padrão State** (`EstadoApoio`, `Pendente`, `Aceita`, `Recusada`, `Cancelada`, `ESTADOS_APOIO`) |
| `schemas.py` | Schemas Pydantic: estritos (`extra="forbid"`, remoção de espaços, limites de tamanho); `*Entrada`/`*Saida`; validadores (ex.: regras de perfil de licenciando, vaga exige URL ou contato); padrão de UF; senha 12–128 |
| `database.py` | Tabelas SQLAlchemy Core `usuarios`, `solicitacoes`, `cursos`, `vagas`, `sessoes`; engine/sessão (`DATABASE_URL`, PostgreSQL `postgresql+psycopg`); herança de tabela única; restrições de FK |
| `security.py` | Hash Argon2; `dummy_hash` (mitigação de timing); emissão/hash/verificação de token; `usuario_atual`; `exigir(usuario, permissao)`; `DB`, `Atual`, `Credenciais` |
| `cli.py` | `python -m backend.cli` → `init-db`, `importar`, `criar-admin --nome --email` (senha pedida duas vezes; sem admin padrão; rejeita e-mail duplicado) |
| `importacao.py` | `Importador` (ABC, template method, `@final importar`) → `ImportadorCursos`, `ImportadorVagas`; idempotente |
| `data/` | Sementes: `catalogo_evg.csv` (catálogo EVG/Escola Virtual com delimitador `|` → `CursoExterno`, `tipo_oferta`, `url_oficial=https://www.escolavirtual.gov.br/curso/{id}`), `vagas_eja.json` (`{"vagas": [...]}`) |
| `tests/` | pytest `conftest.py`, `test_backend.py`, `test_padroes.py`; SQLite em memória ou `TEST_DATABASE_URL` → `eja_test` isolado; pragma de FK; `TestClient` |
| `Dockerfile`, `pyproject.toml`, `uv.lock`, `.python-version`, `README.md`, `__init__.py` | Empacotamento/runtime + docs |

### `frontend/`

React CRA; tema MUI; React Router; Axios; sessão via `AuthContext`; rotas protegidas por papel; nginx no Docker; `REACT_APP_API_URL` no build.

- `public/` — `index.html`, `favicon.ico`, `logo192.png`, `logo512.png`, `manifest.json`, `robots.txt`
- `src/`:
  - `index.js`, `App.js`, `setupTests.js`, `App.test.js`
  - `routes.jsx` — **tabela única de rotas**: `caminho`, `componente`, `papeis` (ausente = pública), `menu` (ícone/texto); alimenta router e menu
  - `pages/` (8): `CursosPage`, `VagasPage`, `LicenciandosPage`, `SolicitacoesPage`, `AdminVagasPage`, `CadastroPage`, `LoginPage`, `MeuPerfilPage`
  - `components/common/`: `ProtectedRoute`, `Paginacao` (grupos de 5 páginas), `DialogoConfirmacao`
  - `components/layout/`: `MainLayout` (casca responsiva + menu)
  - `components/licenciandos/`: `CartaoLicenciando` (cartão público + prévia)
  - `components/vagas/`: `FormularioVaga`, `ListaVagas`, `CamposLocalidade`, `Escolaridade`
  - `context/AuthContext.jsx` — sessão, login, cadastro, logout, atualização local; carrega `/usuarios/me`; envia Bearer
  - `services/`: `api.js` (Axios + token + `X-Total-Count`), `cursos.js`, `vagas.js`, `licenciandos.js`, `solicitacoes.js`, `erros.js` (erro da API → mensagem)
  - `theme/theme.js` — tema MUI acessível
- `Dockerfile`, `nginx.conf`, `package.json`, `package-lock.json`, `.dockerignore`, `.gitignore`, `README.md`

### `docs/`

- `backend.md` — execução (Docker / sem Docker), regras, decisões, testes; comando de regeneração do OpenAPI
- `openapi.json` — contrato versionado; teste do backend verifica igualdade com `app.openapi()`
- `uml/` — `classes.puml/svg`, `casos-de-uso.puml/svg`, `padroes.puml/svg`, `README.md`
- `README.md` — visão geral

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

### 3.1 Público (sem login)

**Cursos externos** — `GET /cursos`, página `/cursos`
- Apenas `tipo_oferta == "Curso Aberto"` e `carga_horaria_horas > 0`.
- Busca `busca` por título (substring case-insensitive, com escape automático); `limite` 1–100 (padrão 20) + `inicio`; `X-Total-Count`.
- Campos: id, titulo, carga_horaria_horas, prazo_realizacao_dias, url_oficial, tipo_oferta. Cartões linkam ao curso oficial (nova aba); busca + paginação na UI.
- Semeado a partir de `backend/data/catalogo_evg.csv` via `cli importar`.

**Vagas de trabalho** — `GET /vagas`, página `/vagas`
- Apenas `ativa=true` e (`inscricoes_ate` nulo ou `>= hoje`).
- Filtros: `cidade`, `uf`, `area_trabalho`, `escolaridade`, `escolaridade_desconhecida`; `escolaridade` + `escolaridade_desconhecida` juntos → 422; `limite`/`inicio`.
- Enum `escolaridade`: `sem_exigencia`, `fundamental_incompleto`, `fundamental_completo`, `medio_incompleto`, `medio_completo`, `superior_incompleto`, `superior_completo`.
- Campos: id, titulo, empresa, cidade, uf, area_trabalho, escolaridade_minima, url_candidatura, contato_candidatura, inscricoes_ate, ativa.
- Semeado a partir de `backend/data/vagas_eja.json` via `cli importar`.

**Localidades** — `GET /localidades/ufs`, `GET /localidades/ufs/{uf}/municipios`
- Proxy para a API oficial do **IBGE** (`servicodados.ibge.gov.br/api/v1/localidades`, timeout 5 s, `orderBy=nome`); UF validada; **502** se IBGE indisponível; alimenta `CamposLocalidade`.

### 3.2 Contas e autenticação

- `POST /auth/cadastro` (201): `nome_exibicao` (≤120), `email` (minúsculo, `EmailStr`, ≤254, único → 409), `senha` (12–128), `tipo`: `estudante` | `licenciando`. Licenciando **deve** enviar `disciplinas` (1–30 × ≤120, não vazias) + `disponibilidade` (≤500); estudante **não**. **Sem cadastro público de admin.** UI `CadastroPage`.
- `POST /auth/login` → `{access_token, token_type: "bearer", expires_in: 86400}`; 401 `WWW-Authenticate: Bearer`; verificação contra `dummy_hash` quando o e-mail não existe.
- `DELETE /auth/sessao` (204): remove a sessão atual.
- `GET /usuarios/me`: id, nome_exibicao, email, tipo + disciplinas/disponibilidade para licenciandos.
- **Sessões**: tabela `sessoes`; `secrets.token_urlsafe(32)`; armazenado como SHA-256; expira em 24 h; expiradas purgadas na emissão.
- **CLI admin**: `criar-admin`; `init-db` `create_all` (**sem migrações**, não apaga); `importar`.

### 3.3 Papéis e permissões (`domain.Usuario.permissoes`, `security.exigir`, 403)

| Papel | Permissões |
|---|---|
| `estudante` | `solicitar_apoio`, `cancelar_apoio`, `consultar_apoio` |
| `licenciando` | `responder_apoio`, `consultar_apoio`, `editar_perfil` |
| `administrador` | `gerir_vagas` |

Frontend `ProtectedRoute` + `papeis` em `routes.jsx`.

### 3.4 Licenciandos

- `GET /licenciandos` (estudante + `solicitar_apoio`): paginado por id, `X-Total-Count`; **sem e-mail**; id, nome, disciplinas, disponibilidade. UI `LicenciandosPage` ("Buscar Orientadores"), `CartaoLicenciando`, paginação, solicitar apoio.
- `PUT /licenciandos/me` (licenciando + `editar_perfil`): atualiza `disciplinas` + `disponibilidade`. UI `MeuPerfilPage`: adicionar/remover chips (trim, dedupe case-insensitive pt-BR, máx. 30 × 120), disponibilidade (máx. 500), prévia ao vivo, snackbars; pré-carrega `GET /usuarios/me`.

### 3.5 Solicitações de apoio

- `POST /solicitacoes` (estudante): `{licenciando_id}` (>0); alvo deve existir (404); inicia `pendente`; 201. UI botão no cartão do licenciando.
- `GET /solicitacoes` (`consultar_apoio`): apenas solicitações em que o chamador é estudante **ou** licenciando; mais recentes primeiro; `limite`/`inicio` + `X-Total-Count`; `estudante_nome` + `licenciando_nome`, **sem e-mails**; `estado`, `criada_em`. UI `SolicitacoesPage`.
- `POST /solicitacoes/{id}/{acao}`, `acao ∈ {aceitar, recusar, cancelar}`:
  - `aceitar`/`recusar`: apenas o **licenciando** participante + `responder_apoio`; só a partir de `pendente`.
  - `cancelar`: apenas o **estudante** participante + `cancelar_apoio`; só a partir de `pendente`.
  - não participante → 403; transição inválida → **409**; linha com `with_for_update()`; `getattr(solicitacao, acao)(ator_id)`.
  - UI: rótulos/explicações por papel, chips de estado (`pendente`/`aceita`/`recusada`/`cancelada`), `DialogoConfirmacao`, `Snackbar`, paginação; `X-Total-Count`.
- **Máquina de estados** (padrão State, `ESTADOS_APOIO`): `Pendente → aceita | recusada | cancelada`; `Aceita`, `Recusada`, `Cancelada` terminais; só `Pendente.transicionar` permitido; `test_padroes.py` verifica.
- `GET /solicitacoes/{id}/contatos`: só participantes; só quando `aceita`; retorna `estudante_email` + `licenciando_email`. **Sem mensageria interna** — ambas as partes se contatam **por e-mail** depois.

### 3.6 Administrador — gestão de vagas

Exige `gerir_vagas`:
- `POST /vagas` (201), `PUT /vagas/{id}`, `DELETE /vagas/{id}` (**exclusão lógica** `ativa=false`, 204, `encerrar()`), `GET /admin/vagas` (todas incl. inativas, `limite`/`inicio`, ordenado).
- Validação `VagaEntrada`: titulo ≤300, empresa ≤200, cidade/área obrigatórias, uf, opcional `escolaridade_minima`, `inscricoes_ate`, `ativa`, **pelo menos um de `url_candidatura` (`HttpUrl`) ou `contato_candidatura`**, `extra="forbid"`.
- UI `AdminVagasPage`: lista + criar/editar (`FormularioVaga`) + encerrar com confirmação + mensagens; menu admin `/admin/vagas`.
- Admin gerencia **apenas vagas** (sem admin de usuários/cursos).

### 3.7 Rotas do frontend

| Rota | Papel | Página |
|---|---|---|
| `/cursos` | pública | `CursosPage` |
| `/vagas` | pública | `VagasPage` |
| `/login` | pública | `LoginPage` |
| `/cadastro` | pública | `CadastroPage` |
| `/licenciandos` | `estudante` | `LicenciandosPage` |
| `/solicitacoes` | `estudante`, `licenciando` | `SolicitacoesPage` |
| `/meu-perfil` | `licenciando` | `MeuPerfilPage` |
| `/admin/vagas` | `administrador` | `AdminVagasPage` |

Índice `/` → redireciona `/cursos`; desconhecida `*` → `/cursos`; `ProtectedRoute` por papel; `MainLayout` responsivo; tema MUI acessível; UI em português.

### 3.8 CLI (`python -m backend.cli`)

- `init-db`
- `importar` (idempotente; cursos por `id`, vagas por `url_candidatura`; imprime contagens JSON)
- `criar-admin --nome --email` (getpass ×2; confirma igualdade; sem padrão)

---

## 4. Referência da API (de `backend/main.py`, contrato em `docs/openapi.json`)

| Método | Caminho | Auth | Observações |
|---|---|---|---|
| GET | `/` | público | `{"nome": "Plataforma EJA"}` |
| POST | `/auth/cadastro` | público | 201; estudante/licenciando |
| POST | `/auth/login` | público | token 24 h |
| DELETE | `/auth/sessao` | Bearer | 204 |
| GET | `/usuarios/me` | Bearer | perfil |
| GET | `/licenciandos` | Bearer + `solicitar_apoio` | paginado; sem e-mails; `X-Total-Count` |
| PUT | `/licenciandos/me` | Bearer + `editar_perfil` | perfil de licenciando |
| POST | `/solicitacoes` | Bearer + `solicitar_apoio` | 201 |
| GET | `/solicitacoes` | Bearer + `consultar_apoio` | só participantes; paginado; `X-Total-Count` |
| POST | `/solicitacoes/{id}/aceitar` | Bearer + `responder_apoio` | licenciando; `pendente→aceita` |
| POST | `/solicitacoes/{id}/recusar` | Bearer + `responder_apoio` | licenciando; `pendente→recusada` |
| POST | `/solicitacoes/{id}/cancelar` | Bearer + `cancelar_apoio` | estudante; `pendente→cancelada` |
| GET | `/solicitacoes/{id}/contatos` | Bearer | participante; só `aceita` |
| GET | `/cursos` | público | `busca`, paginação; `X-Total-Count` |
| GET | `/vagas` | público | filtros; paginação |
| POST | `/vagas` | Bearer + `gerir_vagas` | 201 |
| PUT | `/vagas/{id}` | Bearer + `gerir_vagas` | |
| DELETE | `/vagas/{id}` | Bearer + `gerir_vagas` | 204 exclusão lógica |
| GET | `/admin/vagas` | Bearer + `gerir_vagas` | todas; paginado |
| GET | `/localidades/ufs` | público | proxy IBGE |
| GET | `/localidades/ufs/{uf}/municipios` | público | proxy IBGE |
| GET | `/openapi.json`, `/docs` | público | FastAPI |

---

## 5. Comportamento transversal

- **Validação**: Pydantic estrito; `extra="forbid"`; remoção de espaços; validadores de campo/modelo; formato customizado de **422** `{detail:[{loc,msg,type}]}`.
- **Erros**: 401 (+`WWW-Authenticate`), 403 `PermissionError`, **409** `ValueError`→conflito + `IntegrityError`→"Registro duplicado ou relação inválida.", 404, 422, 502 (IBGE), 204 vazios. Erros de domínio como `PermissionError`/`ValueError`.
- **Paginação**: `limite` (1–100, padrão 20), `inicio` (≥0); `X-Total-Count`; exposto via CORS; ordenação determinística.
- **CORS**: `CORS_ORIGINS` (padrão `http://localhost:3000,http://127.0.0.1:3000`); GET/POST/PUT/DELETE; `Authorization`, `Content-Type`; expõe `X-Total-Count`.
- **Persistência**: PostgreSQL; `DATABASE_URL`; 5 tabelas; FKs; `with_for_update()` nas transições de solicitação; `init-db` só cria.
- **Contrato**: `docs/openapi.json` regenerado de `app.openapi()`; teste garante sincronia; Swagger UI.
- **Padrões de projeto** (ver `docs/uml/padroes.*`, `test_padroes.py`): **State** (`EstadoApoio`…), **Abstract Factory/Template Method** (`Importador`, `@final`), **permissões tipo Strategy** (`permissoes()` por papel), herança de tabela única, DTOs Pydantic, injeção de dependência FastAPI (`DB`, `Atual`, `Credenciais`). Frontend: tabela única de rotas, context, rotas protegidas, componentes/services compartilhados.

---

## 6. Testes

**Backend** (`backend/tests/`, pytest; `conftest.py`: SQLite `sqlite://` em memória ou `TEST_DATABASE_URL` exigindo nome `eja_test`; FK ligada; `TestClient`; `app.dependency_overrides`):
- `test_backend.py` (~820 linhas): auth/papéis, validação, máquina de estados, transições/permissões, privacidade de contatos, paginação/filtros, sementes, sincronia OpenAPI, códigos de erro, 404/409/422…
- `test_padroes.py`: verificações de padrões de projeto.
- **Verificado aqui: 72 aprovados, 2 ignorados.** Ignorados (exigem PostgreSQL): `test_backend.py:411` bloqueio de linha, `:443` concorrência de conexões.
- Comando: `uv run --project backend pytest backend/tests -q` (ambiente Python 3.15.2 em `backend/.venv`).

**Frontend** (`frontend/src/App.test.js`, ~760 linhas; `setupTests.js`; simula `services/api.js`): navegação, login, cadastro, sessão, busca/paginação de cursos, busca de orientadores, solicitações dos dois papéis (aceitar/recusar/cancelar/contatos/conflitos), perfil de licenciando. `npm test`. (Não executado aqui: `node_modules` ausente; `npx react-scripts test` tentado, sem instalação via rede.)

---

## 7. Cobertura dos requisitos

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

## 8. O que *não* está (ainda) implementado / lacunas conhecidas

- Sem mensageria interna — contato só por e-mail após liberação.
- Admin só gerencia **vagas**; sem admin de usuários/cursos.
- **Sem migrações de banco** (`init-db` só `create_all`).
- Sem redefinição de senha, sem verificação de e-mail, sem rate limiting, sem refresh tokens, sem promoção a admin.
- Sementes só via CLI `importar`; nada importa automaticamente no startup.
- Sem filtragem personalizada por estudante; filtros de vagas manuais.
- Sem envio de e-mail.
- **Docs desatualizadas notadas**: `docs/README.md` ("as páginas do domínio ainda estão em construção"), `backend/README.md` ("as páginas do domínio ainda precisam ser integradas"), `frontend/README.md` ("Rotas sem `componente` … página provisória") conflitam com o código atual: todas as 8 rotas implementadas, sem fallback provisório em `App.js`, toda rota tem `componente`.
- Peculiaridade menor: `backend/main.py` usa `lazy import httpx` + `except httpx.HTTPError, ValueError, KeyError, TypeError:` — válido em **Python 3.15**, não em versões antigas.

---

## 9. Documentação

- [Backend: execução sem Docker, rotas, regras de domínio e testes](docs/backend.md)
- [Frontend: organização e testes](frontend/README.md)
- [Diagramas UML de classes, casos de uso e padrões](docs/uml/README.md)
- [Contrato OpenAPI](docs/openapi.json)
- [Publicação](DEPLOY.md)