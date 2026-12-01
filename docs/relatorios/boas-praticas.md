# Relatório de Boas Práticas de Programação e Orientação a Objetos

**Instituição:** Instituto de Matemática e Estatística — Universidade de São Paulo (IME-USP)  
**Disciplina:** MAC0413 — TAPOO  
**Projeto:** Plataforma EJA  

**Integrantes:**
- Rafael Dias — NUSP: 14804152
- Tiago Hudler — NUSP: 11203631
- Sebastian Aguilera Novoa — NUSP: 14551147
- Vinicius Gomes Paz — NUSP: 14611140
- Eduardo Guedes — NUSP: 13672752

---

Este relatório lista as práticas de programação adotadas na Plataforma EJA e indica, para cada uma, o módulo, a classe ou o trecho em que ela aparece. As referências usam o formato `arquivo:linha` e valem para o estado atual da branch `main`. No fim, a seção 9 registra onde o código se afasta dessas práticas e por quê.

## 1. Separação de responsabilidades

O backend tem um módulo por responsabilidade, e as dependências seguem uma só direção:

| Módulo | Responsabilidade | Depende de |
| :--- | :--- | :--- |
| `backend/domain.py` | Entidades e regras de negócio | Só a biblioteca padrão |
| `backend/database.py` | Tabelas e mapeamento das entidades para o banco | `domain` |
| `backend/schemas.py` | Formato e validação dos dados da API (DTOs) | `domain` (só os enums) |
| `backend/security.py` | Senhas, tokens de sessão e autorização | `database`, `domain` |
| `backend/main.py` | Rotas HTTP, transações e tradução de erros | todos os anteriores |
| `backend/importacao.py` | Carga dos dados iniciais | `domain`, `schemas` |
| `backend/cli.py` | Comandos de administração | `importacao`, `security` |

O ponto central é que `domain.py` não importa FastAPI, Pydantic nem SQLAlchemy (`backend/domain.py:1-4`). As regras de negócio, por exemplo "só o licenciando destinatário aceita um pedido", podem ser testadas sem banco e sem servidor, como faz `test_abstracao_polimorfismo_e_encapsulamento` (`backend/tests/test_backend.py:74`).

O mapeamento é **imperativo** (`mapper.map_imperatively`, `backend/database.py:46-57`): o SQLAlchemy recebe as classes de domínio prontas e as associa às tabelas. Assim não existe uma segunda classe `UsuarioModel` para manter em sincronia, e a classe de domínio continua sem nenhuma anotação de banco.

No frontend, a mesma separação aparece assim:

- `src/services/` concentra todo o acesso HTTP. `api.js` configura o cliente Axios e há um arquivo por recurso (`cursos.js`, `vagas.js`, `licenciandos.js`, `solicitacoes.js`). As páginas nunca chamam `axios` diretamente.
- `src/context/AuthContext.jsx` guarda a sessão (token, usuário atual, login, cadastro e logout).
- `src/pages/` monta as telas, e `src/components/` reúne as peças reaproveitadas, como `Paginacao`, `DialogoConfirmacao` e `FormularioVaga`.

## 2. Princípios SOLID

### S — Responsabilidade única

- `SolicitacaoApoio` (`backend/domain.py:91-120`) verifica **quem** pode agir. A hierarquia `EstadoApoio` (`backend/domain.py:14-37`) verifica **se o estado atual** permite a ação. Cada regra fica num único lugar.
- `Importador.importar` (`backend/importacao.py:14-27`) cuida do fluxo de carga e da deduplicação. As subclasses só sabem ler e converter o próprio formato de arquivo.
- `security.py` reúne tudo o que é sessão e autorização. As rotas não calculam hash nem consultam a tabela `sessoes` diretamente, com uma exceção: o logout apaga a sessão em `main.py:139`.
- No frontend, `services/erros.js` só converte erros da API em mensagens e não sabe nada de telas.

### O — Aberto/fechado

- **Novos papéis de usuário:** `exigir` (`backend/security.py:59-61`) pergunta ao objeto `usuario.permissoes()` e não testa o tipo. Um papel novo seria uma nova subclasse de `Usuario` com seu próprio `permissoes()`, sem mudar `exigir` nem as rotas.
- **Novas fontes de dados:** bastaria criar outra subclasse de `Importador` com `registros` e `converter`. O método `importar` é `@final` e não precisa mudar.
- **Novos estados de pedido:** uma nova subclasse de `EstadoApoio` e uma entrada em `ESTADOS_APOIO` (`backend/domain.py:40-45`).
- **Novas páginas no frontend:** uma entrada em `src/routes.jsx`. `App.js` cria a rota e `MainLayout` cria o item de menu a partir dessa tabela, sem edição nos dois arquivos.

### L — Substituição de Liskov

- A dependência `Atual` (`backend/security.py:56`) devolve um `Usuario`, que pode ser `EstudanteEJA`, `Licenciando` ou `Administrador`. Todas as rotas funcionam com qualquer um deles, porque as três subclasses respeitam o mesmo contrato: `permissoes()` devolve um `frozenset[str]`.
- As subclasses de `EstadoApoio` também mantêm o contrato da classe base: ou a operação é permitida, ou lança `ValueError`. Quem chama (`SolicitacaoApoio`) não precisa saber qual estado recebeu.

### I — Segregação de interfaces

- Em Python não há `interface` explícita. Por isso o princípio aparece nos DTOs: cada rota recebe e devolve só os campos de que precisa. A listagem pública de orientadores usa `LicenciandoSaida` (`backend/schemas.py:82-86`), sem e-mail. O próprio usuário recebe `MeuPerfilSaida` (`backend/schemas.py:77-79`). Os e-mails dos participantes só saem em `ContatosSaida` (`backend/schemas.py:109-111`).
- As permissões são pequenas e específicas (`"solicitar_apoio"`, `"responder_apoio"`, `"gerir_vagas"`...) em vez de um único nível de acesso genérico.

### D — Inversão de dependência

- O domínio não depende do banco; é o banco (`database.py`) que depende do domínio.
- As rotas recebem sessão do banco e usuário autenticado por **injeção de dependência** do FastAPI (`DB`, `Atual`, `Credenciais` em `backend/security.py:18-19,56`). Nos testes, `conftest.py:40` troca a sessão real por uma de SQLite em memória com `app.dependency_overrides[session]`, sem alterar nenhuma rota.
- `Importador.importar` recebe a `Session` de quem chama e nunca faz `commit`. Quem decide o limite da transação é `cli.py:53`, com `db.begin()`.

## 3. Nomenclatura consistente

- **Idioma único:** domínio, código, mensagens e interface em português, com os termos do glossário do projeto: `EstudanteEJA`, `Licenciando`, `SolicitacaoApoio`, `OportunidadeTrabalho`, `CursoExterno`.
- **Sufixos fixos nos DTOs:** `*Entrada` para o que chega (`VagaEntrada`) e `*Saida` para o que sai (`VagaSaida`, `UsuarioSaida`), herdando das bases `Entrada` e `Saida` (`backend/schemas.py:30,66`).
- **Métodos como verbos do domínio:** `aceitar`, `recusar`, `cancelar`, `autorizar_contatos`, `encerrar`.
- **Enums para valores fechados:** `EstadoSolicitacao` e `Escolaridade` são `StrEnum` (`backend/domain.py:7,48`), o que evita strings soltas para estados e níveis de escolaridade.
- **Convenções da API:** paginação sempre com `limite` e `inicio` (aliases `Limite` e `Inicio`, `backend/main.py:62-63`), total no cabeçalho `X-Total-Count` e respostas 204 sem corpo.
- **Frontend:** páginas terminam em `Page` (`VagasPage.jsx`), e cada arquivo de `services/` leva o nome do recurso da API que acessa.
- **Estilo verificado por ferramenta:** `ruff check` e `ruff format --check` (linha de 100 colunas, `backend/pyproject.toml`) rodam sem apontamentos (`docs/relatorios/evidencias/ruff.log`).

## 4. Baixo acoplamento e alta coesão

- **Fonte única de rotas no frontend:** `src/routes.jsx` descreve caminho, componente, papéis e item de menu de cada tela. `App.js:20` e `MainLayout.jsx:87` leem essa tabela, e a função `destinoPermitido` (`src/routes.jsx:74`) também. Mudar o papel de uma tela altera rota, menu e redirecionamento pós-login de uma vez.
- **Cliente HTTP isolado:** o token entra em todas as requisições por um interceptor (`src/services/api.js:14-23`), e um segundo interceptor trata a sessão expirada (`api.js:25-35`). As páginas não lidam com cabeçalhos.
- **Cadastro de vagas reaproveitado:** `ImportadorVagas.converter` (`backend/importacao.py:70-81`) valida as vagas iniciais com o mesmo `VagaEntrada` da rota `POST /vagas`. Uma regra nova sobre vagas vale nos dois caminhos.
- **Coesão das classes de domínio:** `OportunidadeTrabalho.encerrar()` (`backend/domain.py:147`) fica na própria vaga. A rota `DELETE /vagas/{id}` (`backend/main.py:336-340`) só localiza a vaga e chama o método.

## 5. Tratamento de erros nas bordas do sistema

O domínio sinaliza erros com exceções comuns do Python e não conhece códigos HTTP. A tradução para HTTP acontece uma única vez, em handlers globais na borda da aplicação (`backend/main.py:67-94`):

| Exceção | Origem típica | Resposta |
| :--- | :--- | :--- |
| `PermissionError` | Ator errado em `SolicitacaoApoio._transicionar` | 403 |
| `ValueError` | Estado não permite a operação (`EstadoApoio`) | 409 |
| `IntegrityError` | Índice único ou restrição do banco violada | 409, mensagem genérica |
| `RequestValidationError` | Pydantic rejeitou a entrada | 422 em formato próprio |
| `httpx.HTTPError` e afins | API do IBGE fora do ar ou com resposta inesperada | 502 (`main.py:351-363`) |

Alguns cuidados nesse ponto:

- O 422 devolve só `loc`, `msg` e `type` (`main.py:67-77`), sem ecoar os valores enviados. Assim uma senha digitada errado não volta na resposta.
- O 409 de `IntegrityError` não repete a mensagem do banco, que poderia expor nomes de tabelas e colunas.
- A falha do IBGE usa `raise ... from None` (`main.py:363`) para não vazar o rastro interno.
- No frontend, a outra ponta da borda é `extrairMensagemErro` (`src/services/erros.js`): ela converte qualquer erro da API numa frase para o usuário, inclusive a falta de conexão. O `AuthContext` separa um 401, que encerra a sessão, de falhas temporárias de rede, que mantêm o token e oferecem "Tentar novamente" (`src/context/AuthContext.jsx:40-50`).

## 6. Validação da entrada e defesa em profundidade

- **DTOs estritos:** toda entrada herda de `Entrada`, com `extra="forbid"` (`backend/schemas.py:30-31`). Um campo não previsto, como `"tipo": "administrador"` no cadastro, é rejeitado com 422, sem passar em silêncio.
- **Tipos com restrição:** `Nome`, `Texto`, `Senha` e `UF` (`backend/schemas.py:18-26`) concentram tamanho, remoção de espaços e formato. A sigla de UF é conferida contra as 27 unidades da federação.
- **Regras entre campos:** `Cadastro.validar_perfil` (`schemas.py:50-58`) exige disciplinas e disponibilidade só do licenciando. `VagaEntrada.validar_candidatura` (`schemas.py:144-148`) exige link ou contato.
- **O banco repete as regras críticas**, para o caso de um dado entrar por outro caminho: `CheckConstraint` no tipo de usuário, no estado do pedido, na carga horária dos cursos e na forma de candidatura (`backend/database.py:44,67-68,105,123`). O índice único parcial `conexao_unica` (`database.py:70-77`) impede dois pedidos pendentes ou aceitos entre o mesmo par.

## 7. Segurança e privacidade

- **Senhas** com Argon2 via `PasswordHash.recommended()` (`backend/security.py:15`).
- **Login sem revelar e-mails cadastrados:** se o e-mail não existe, a senha é comparada com um `dummy_hash` (`backend/main.py:129`). Assim o tempo de resposta não revela quais e-mails estão cadastrados.
- **Tokens** aleatórios de 32 bytes (`secrets.token_urlsafe`), guardados no banco só como SHA-256 (`security.py:22-38`). Um vazamento da tabela `sessoes` não permite reutilizar as sessões. As sessões vencidas são apagadas a cada novo login.
- **E-mails** só aparecem depois do aceite e só para os dois participantes, por `GET /solicitacoes/{id}/contatos` (`main.py:242-249`), que antes chama `autorizar_contatos`.
- **Atributos sensíveis fora de logs:** `senha_hash` é declarado com `field(repr=False)` (`backend/domain.py:62`) e não aparece ao imprimir um usuário.
- **Concorrência:** as transições de pedido travam a linha com `with_for_update()` (`main.py:228-234`). Assim duas respostas simultâneas não aceitam e recusam o mesmo pedido. Isso é verificado contra PostgreSQL real em dois testes (`docs/relatorios/testes.md`).

## 8. Configuração, contrato e automação

- **Configuração por ambiente:** `DATABASE_URL`, `CORS_ORIGINS` e `REACT_APP_API_URL` vêm de variáveis de ambiente, e o `.env` não é versionado. O mesmo código roda localmente no Docker Compose e no Render.
- **Recursos criados sob demanda:** o motor do banco só é criado no primeiro uso (`@lru_cache` em `backend/database.py:136-138`). Módulos usados só em alguns caminhos (`httpx`, `json`, `getpass`) são carregados com `lazy import` do Python 3.15 (`main.py:11`, `cli.py:3-4`).
- **Contrato da API versionado:** `docs/openapi.json` precisa ser idêntico a `app.openapi()`. O teste `test_openapi_e_cors` (`backend/tests/test_backend.py:392`) falha se alguém muda uma rota sem atualizar o contrato.
- **Padrões verificados por teste:** `backend/tests/test_padroes.py` confere o comportamento do State após recarregar do banco e a idempotência do Template Method.

## 9. Onde o código se afasta dessas práticas

- **`main.py` concentra todas as rotas** (373 linhas). Separar em `APIRouter` por recurso seria o passo seguinte se a API crescesse. Com cerca de 20 rotas, um arquivo único ainda é fácil de percorrer.
- **Permissões como strings.** Um erro de digitação em `exigir(usuario, "gerir_vaga")` não é detectado antes da execução: a rota apenas responderia 403. Um `StrEnum` de permissões resolveria isso, mas os testes de cada rota já cobrem esse risco.
- **Escolha do tipo de usuário no cadastro.** A rota `cadastrar` (`main.py:113-120`) decide entre `Licenciando` e `EstudanteEJA` com um `if`. Com só dois tipos cadastráveis, uma fábrica não compensaria (ver `docs/relatorios/padroes.md`, seção 4).
- **Atributos de classe implícitos em `Importador`.** `arquivo`, `entidade` e `chave` não são declarados na classe base, e esquecê-los numa subclasse só falha em execução. O trade-off está descrito em `docs/relatorios/padroes.md`, seção 2.
- **Sem migrações de banco.** `init-db` apenas cria as tabelas (`cli.py:50-51`). Mudar o esquema em produção exige recriar o banco. Para o escopo do trabalho, isso foi aceito conscientemente.
