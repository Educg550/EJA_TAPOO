# Backend EJA

Python 3.15.2, FastAPI e PostgreSQL. Execute os comandos na raiz do repositório.

## Rodar

Copie `.env.example` para `.env` e ajuste `POSTGRES_PASSWORD` antes de iniciar:

```sh
cp .env.example .env
```

```sh
docker compose up --build -d
docker compose exec api uv run --no-sync python -m backend.cli importar
docker compose exec api uv run --no-sync python -m backend.cli criar-admin --nome Administrador --email admin@example.com
```

O Compose lê `.env` automaticamente; o arquivo não é versionado. O último comando pede a senha do administrador. Frontend: `http://localhost:3000`; API: `http://localhost:8000`; Swagger: `http://localhost:8000/docs`.

## Integrar o frontend

O [contrato OpenAPI](../docs/openapi.json) contém métodos, caminhos, parâmetros, corpos e respostas. A versão em execução está em `/openapi.json`.

- Cadastre em `POST /auth/cadastro` e faça login em `POST /auth/login`, enviando JSON. Use `Authorization: Bearer <access_token>` nas chamadas autenticadas; o token dura 24 horas. `DELETE /auth/sessao` encerra a sessão.
- `GET /usuarios/me` retorna a própria conta e, para licenciandos, disciplinas e disponibilidade para preencher a edição do perfil.
- Catálogos públicos: `GET /cursos` e `GET /vagas`. Localidades: `GET /localidades/ufs` e `GET /localidades/ufs/{uf}/municipios`.
- Estudante: `GET /licenciandos`, `POST /solicitacoes` com `{"licenciando_id": 1}` e `GET /solicitacoes`.
- As respostas de solicitações incluem `estudante_nome` e `licenciando_nome`, sem os e-mails dos participantes.
- Responda em `POST /solicitacoes/{id}/{acao}`, com `acao` igual a `aceitar`, `recusar` ou `cancelar`, conforme o papel. Contatos: `GET /solicitacoes/{id}/contatos`, após o aceite.
- Licenciando atualiza o perfil em `PUT /licenciandos/me`. Administrador mantém vagas em `POST /vagas`, `PUT /vagas/{id}` e `DELETE /vagas/{id}`; consulta todas em `GET /admin/vagas`.

Envie `Content-Type: application/json` quando houver corpo. Respostas 204 não têm JSON. Listagens persistidas aceitam `limite` e `inicio`; os filtros estão no contrato. CORS permite `localhost:3000` e `127.0.0.1:3000`; ajuste `CORS_ORIGINS` para outra origem. O frontend já envia o token `Bearer` pelo cliente Axios em `frontend/src/services/api.js` e carrega a sessão por `/usuarios/me`; as páginas do domínio ainda precisam ser integradas.

[Execução sem Docker, regras e testes](../docs/backend.md).

Para atualizar o contrato após alterar a API:

```sh
uv run --project backend python -c 'import json; from backend.main import app; print(json.dumps(app.openapi(), ensure_ascii=False, indent=2))' > docs/openapi.json
```

## Estrutura de pastas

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


## Referência da API (de `backend/main.py`, contrato em `docs/openapi.json`)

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