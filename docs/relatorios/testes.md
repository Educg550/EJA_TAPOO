# Relatório de Testes de Software

Este relatório descreve como a Plataforma EJA foi testada: a estratégia adotada, as ferramentas, o que cada suíte cobre, o que ficou fora do escopo e as evidências de execução.

## 1. Versão testada e ambiente

| Item | Valor |
|---|---|
| Sistema operacional | Windows 10 Pro 10.0.19045 |
| Backend | Python 3.15.2, pytest 9.1.1, pytest-cov 7.1.0 (coverage.py 7.17.0), FastAPI 0.162.0, SQLAlchemy 2.0.55 |
| Banco de dados | SQLite em memória e PostgreSQL 17.12 em contêiner Docker descartável |
| Frontend | Node 22.20.0, npm 11.21.3, Jest 27.5.1 (via react-scripts 5), React Testing Library 16, user-event 13 |
| Análise estática | Ruff (lint e verificação de formatação) |

## 2. Estratégia

Os testes seguem uma pirâmide em três níveis, mais verificações estáticas. Cada nível responde a uma pergunta diferente.

**Unitários:** Verificam as regras de negócio diretamente nas classes de `backend/domain.py`: que `Usuario` é abstrata e não pode ser instanciada, que cada subclasse devolve suas próprias permissões (polimorfismo), que o estado de uma `SolicitacaoApoio` não pode ser atribuído de fora (encapsulamento) e que as transições do padrão State só são aceitas a partir de `pendente` e pelo participante correto. São rápidos e independem de fatores externos como bancos de dados. No frontend, `routes.test.js` testa da mesma forma a função pura `destinoPermitido`, que decide para onde cada papel pode ser levado depois do login ou do cadastro.

**Integração:** A maior parte da suíte do backend. Cada teste chama a API real do FastAPI pelo `TestClient`, com uma sessão SQLAlchemy real. A fixture `db` (`backend/tests/conftest.py`) apaga e recria todas as tabelas a cada caso, então os testes não dependem uns dos outros. Por padrão o banco é SQLite em memória; com `TEST_DATABASE_URL` a mesma suíte roda com um PostgreSQL. Por segurança, a fixture se recusa a rodar se o banco não se chamar `eja_test`.

Dependências externas são isoladas:

- O serviço de localidades do IBGE é substituído com `monkeypatch` por respostas `httpx` controladas, inclusive timeouts e respostas com o formato inválido.
- A senha digitada na CLI é simulada.

**Interface:** Cada teste renderiza o `<App />` inteiro em uma rota, com roteamento, `AuthContext`, layout e páginas reais, e simula o usuário com `user-event`: digita, clica, confirma diálogos. Somente o cliente HTTP (`services/api`) é substituído por `jest.mock`, com respostas no mesmo formato que o Axios entrega, inclusive o cabeçalho `X-Total-Count`.

Os elementos são localizados como uma pessoa ou um leitor de tela os encontraria: por papel, rótulo e nome acessível (`getByRole('button', { name: 'Solicitar apoio' })`). Assim, os testes também verificam que os controles têm nomes acessíveis.

Os cenários são escritos do ponto de vista de cada papel de usuário (visitante, estudante, licenciando, administrador), na forma de critérios de aceitação: "estudante cancela um pedido pendente", "administrador cadastra, edita e encerra uma vaga", etc.

**Verificações estáticas e de build.**

- `ruff check` e `ruff format --check` garantem estilo e ausência de erros comuns no backend.
- O build de produção do frontend roda com `CI=true`, em que qualquer aviso do ESLint vira erro.

## 3. Como executar

Backend, na raiz do repositório:

```sh
uv run --project backend pytest backend/tests -v --cov=backend --cov-branch --cov-config=backend/pyproject.toml --cov-report=term-missing
uv run --project backend ruff check backend
uv run --project backend ruff format --check backend
```

Para incluir os testes de concorrência, suba um PostgreSQL descartável com um banco chamado `eja_test` e aponte a suíte para ele:

```sh
docker run -d --rm --name eja-test-pg -e POSTGRES_USER=eja -e POSTGRES_PASSWORD=<senha> -e POSTGRES_DB=eja_test -p 127.0.0.1:55432:5432 postgres:17
export TEST_DATABASE_URL='postgresql+psycopg://eja:<senha>@127.0.0.1:55432/eja_test'
uv run --project backend pytest backend/tests -v -rs --cov=backend --cov-branch --cov-config=backend/pyproject.toml --cov-report=term-missing
docker stop eja-test-pg
```

Frontend, dentro de `frontend/`:

```sh
CI=true npx react-scripts test --watchAll=false --coverage --verbose
CI=true npm run build
```

## 4. O que foi coberto

### 4.1 Backend: 74 casos em 34 funções de teste

Vários testes são parametrizados; por isso há mais casos do que funções.

| Área | Casos | O que é verificado |
|---|---:|---|
| Domínio e padrões de projeto | 10 | Abstração de `Usuario`, permissões polimórficas, estado só de leitura. Transições e atores do State, inclusive o estado reconstituído a partir do banco. Template Method dos importadores: ignora repetições e desfaz tudo se o segundo importador falhar. Imports adiados da CLI. |
| Contas, autenticação e autorização | 26 | Cadastro, login e logout com revogação do token. E-mail único e normalizado. Sessão expirada. Oito entradas de cadastro inválidas. Administrador não sobrescreve conta existente. Sessões reais por requisição, isoladas após um erro de unicidade. As 14 operações privadas recusam acesso sem token. |
| Solicitações de apoio | 7 | Fluxo completo: pedido, aceite, recusa e cancelamento. E-mails só são liberados após o aceite e só para os dois participantes. Novo pedido permitido após recusa ou cancelamento. Perfil completo do licenciando. Ordem das mais recentes para as mais antigas e total em `X-Total-Count`. Duas transições simultâneas no mesmo pedido: só uma vence. Dois pedidos simultâneos iguais: só um é criado. |
| Catálogos e vagas | 16 | Filtros de vagas por UF, município, área e escolaridade, isolados e combinados, e prazo de inscrição igual a hoje. Busca de cursos com caracteres literais (`%`, `_`). Paginação nas cinco listagens persistidas. Totais de cursos e licenciandos no cabeçalho. Cadastro, edição e encerramento de vagas só por administrador (6 combinações de papel e método), sem alterar dados. Vaga inexistente devolve 404. Importação idempotente. Importação inválida desfaz a transação. |
| Localidades (IBGE) | 12 | UFs e municípios. UF inválida devolve 422. Timeout do provedor e cinco formatos de resposta inválida, testados nas duas rotas, devolvem 502 sem quebrar a API. |
| CLI | 2 | `init-db`, `importar` e `criar-admin` de ponta a ponta. Senhas diferentes na confirmação não criam o administrador. |
| Contrato HTTP | 1 | Documento OpenAPI publicado e CORS restrito às origens configuradas. |

### 4.2 Frontend: 128 testes em 2 arquivos

`App.test.js` tem 89 cenários que renderizam a aplicação inteira; `routes.test.js` tem 39 testes unitários das regras de rota. Vários são parametrizados com `test.each`.

| Página / fluxo | Cenários | O que é verificado |
|---|---:|---|
| Catálogo de cursos (`/cursos`) | 6 | Listagem inicial. Busca por título volta à primeira página. Paginação em grupos de cinco com o total formatado. Último grupo incompleto bloqueia o avanço. Mensagem para busca sem resultados. Erro com opção de tentar de novo. |
| Buscar orientadores (`/licenciandos`) | 8 | Cartões com disciplinas e disponibilidade. Indicação de pedido pendente ou aceito, inclusive além dos cem pedidos mais recentes. Envio com diálogo de confirmação. Cancelar o diálogo não envia nada. Pedido repetido (409) é explicado no diálogo. Paginação. Erro com nova tentativa. |
| Minhas solicitações (`/solicitacoes`) | 9 | Estado de cada pedido. Estado vazio leva o estudante à busca e o licenciando ao perfil. O estudante cancela. O licenciando aceita ou recusa. O e-mail da outra parte aparece após o aceite. Pedido já respondido (409) avisa e recarrega. Paginação. |
| Meu perfil (`/meu-perfil`) | 6 | Dados atuais e prévia do cartão. Adicionar e remover disciplinas e salvar. Edição bloqueada durante a gravação. Disciplina repetida é recusada, ignorando maiúsculas e minúsculas. Texto digitado sem clicar em "Adicionar" também é salvo. Perfil sem disciplinas não é enviado. Erro da API é exibido. |
| Autenticação e rotas protegidas | 6 | Visitante é redirecionado ao login e volta à página pedida depois de entrar. Credenciais incorretas mostram a mensagem da API. Falha temporária ao verificar a sessão mantém o token. Sessão expirada (401) remove o token. Conta criada com falha no login automático orienta a entrar manualmente. |
| Vagas (`/vagas` e `/admin/vagas`) | 3 | Visitante pagina e combina filtros, e limpar volta à primeira página. O administrador cadastra, edita e encerra uma vaga, que permanece no histórico. A gestão exige login e papel de administrador. |
| Redirecionamento por papel após cadastro, login e logout | 51 | Depois do cadastro (14) e do login (17), o usuário volta à página de origem só se o seu papel puder acessá-la; senão vai para `/cursos`. Exemplo: um licenciando que se cadastra vindo de `/licenciandos`, página só de estudantes, vai para `/cursos`. Quem já está autenticado e abre `/login` ou `/cadastro` é redirecionado (8). No logout (12): a rota anterior não é guardada, a página protegida é substituída no histórico e outro usuário que entra em seguida não herda a página do anterior, mesmo se a revogação no servidor falhar. Uma sessão expirada, que não é logout, continua voltando à página pedida. |
| Regras de rota (`routes.test.js`, unitários) | 39 | Matriz completa rota × papel, gerada a partir da própria tabela de rotas, para que uma rota nova entre na verificação sozinha. Nenhum destino devolvido é uma rota proibida para o papel. `/login` e `/cadastro` nunca são destino, para não haver ciclo de redirecionamento. Rota inexistente, subcaminho, prefixo parcial, URL externa, caminho relativo e origens inválidas (`undefined`, `null`, número, objeto) levam à página inicial. Barra no final é tolerada. Sem usuário ou com papel desconhecido, só rotas públicas são liberadas. |

## 5. Resultados e cobertura

| Suíte | Resultado | Tempo |
|---|---|---:|
| Backend e SQLite | 72 passaram, 2 ignorados (os testes de concorrência, que exigem PostgreSQL) | 11,9 s |
| Backend e PostgreSQL 17.12 | **74 passaram**, nenhum ignorado | 19,3 s |
| Ruff (lint e formatação) | Sem apontamentos; 12 arquivos já formatados | — |
| Frontend (Jest) | **128 passaram** em 2 suítes, em três execuções seguidas (ver seção 7) | 134,2 s |
| Build de produção do frontend | Compilado sem avisos; JS com 215 kB após gzip | — |

### Como a cobertura foi medida

Os percentuais não foram calculados à mão. Cada ferramenta mede a cobertura durante a própria execução dos testes, e os números deste relatório foram copiados dos relatórios que elas geram: a saída no terminal e as páginas HTML mostradas na seção 8. As duas ferramentas não medem exatamente a mesma coisa, por isso os números do backend e do frontend não são diretamente comparáveis.

**Backend: coverage.py, via pytest-cov.** Registra cada linha executada do pacote `backend` e, com `--cov-branch`, cada lado das decisões (`if`, laços). Os próprios testes ficam fora da conta pela opção `omit` em `backend/pyproject.toml`. O percentual combina instruções e decisões.

**Frontend: Istanbul, via Jest.** Com `--coverage`, o Jest instrumenta os arquivos de `src/` ao transpilá-los e mede quatro métricas em separado: instruções, decisões, funções e linhas.

### Cobertura do backend (linhas e decisões, sem contar os próprios testes)

| Módulo | Instruções | Não executadas | Decisões | Parciais | Cobertura |
|---|---:|---:|---:|---:|---:|
| `main.py` (API) | 163 | 0 | 22 | 0 | 100% |
| `schemas.py` | 60 | 0 | 6 | 0 | 100% |
| `security.py` | 35 | 0 | 6 | 0 | 100% |
| `database.py` | 25 | 0 | 2 | 0 | 100% |
| `domain.py` | 86 | 1 | 4 | 0 | 99% |
| `importacao.py` | 52 | 2 | 6 | 0 | 97% |
| `cli.py` | 45 | 1 | 10 | 1 | 96% |
| **Total** | **466** | **4** | **56** | **1** | **99%** |

As quatro linhas não executadas são esperadas:

- `domain.py:67` é o corpo do método abstrato `Usuario.permissoes()`.
- `importacao.py:31` e `importacao.py:35` são os corpos dos métodos abstratos `registros()` e `converter()` do Template Method. Nenhuma subclasse concreta os chama.
- `cli.py:64` é a chamada de `main()` dentro do bloco `if __name__ == "__main__"`. A CLI é testada chamando `main()` diretamente.

### Cobertura do frontend

| Métrica | Cobertura |
|---|---:|
| Instruções | 91,00% |
| Decisões (branches) | 81,09% |
| Funções | 86,50% |
| Linhas | 91,66% |

As páginas do domínio ficam entre 88% e 100% de instruções. `routes.jsx`, os componentes compartilhados (`DialogoConfirmacao`, `Paginacao`, `ProtectedRoute`, `CartaoLicenciando`) e o `AuthContext` têm entre 98% e 100% de linhas. Os números mais baixos têm explicação:

- `services/api.js` (33%) é a camada substituída pelo `jest.mock` em `App.test.js`. Só o carregamento do módulo é executado, porque `routes.test.js` o importa indiretamente sem a simulação. Os interceptadores que anexam o token e tratam o 401 não rodam.
- `index.js` (0%) é o ponto de entrada que monta a aplicação no navegador.
- `services/erros.js` (55%): só parte dos códigos HTTP traduzidos em mensagens aparece nos cenários.
- `components/vagas/ListaVagas.jsx` (78% de linhas): faltam cenários para erro ao carregar vagas, para o botão "Tentar novamente" e para a volta automática de página quando a página atual fica vazia.

## 6. O que ficou fora do escopo

- **Testes de ponta a ponta no navegador** com frontend e backend reais juntos (Cypress ou Playwright). A integração entre as duas camadas é garantida por duas pontas: o backend testa o contrato HTTP real, e o frontend testa o consumo desse contrato com respostas simuladas no mesmo formato. A combinação foi verificada manualmente, rodando a aplicação localmente com dados de exemplo para estudante e licenciando.
- **Chamadas reais ao IBGE.** Os testes automatizados usam respostas simuladas para não depender da rede nem da disponibilidade do serviço externo.
- **Terminal interativo da CLI.** A entrada de senha é simulada.
- **Desempenho, carga e segurança ofensiva** (testes de invasão). Não fazem parte do escopo da disciplina.
- **Layout responsivo e auditoria completa de acessibilidade.** O jsdom não calcula layout. Os testes verificam apenas nomes acessíveis e papéis ARIA dos controles usados.
- **Integração contínua.** Não há pipeline automático no repositório; as suítes são executadas manualmente com os comandos da seção 3.
- **Ambiente publicado.** As suítes automatizadas rodam localmente e não acessam a aplicação publicada no Render. A conferência dela é manual: em uma janela anônima, abrir a URL do frontend e conferir o catálogo de cursos, o acesso direto a `/login`, o cadastro, o login e o fluxo de solicitação entre estudante e licenciando.

## 7. Observações da execução

- Com os limites padrão da Testing Library (1 s por espera) e do Jest (5 s por teste), testes diferentes falhavam por tempo esgotado a cada execução. As consultas por papel são lentas no jsdom com o Material UI, e um diálogo que está fechando mantém o resto da página oculto para elas até o fim da transição. Em `frontend/src/setupTests.js`, as esperas passaram a 3 s e cada teste a 20 s. As esperas continuam terminando assim que a condição é atendida, então só o teto aumenta. Com o limite de 5 s, uma das execuções desta versão ainda falhou em 2 de 128 testes (paginação de cursos e um redirecionamento após cadastro). Com o limite de 20 s, a suíte passou em três execuções seguidas.
- O Jest emitiu 314 avisos `act(...)`. Desses, 190 vêm de `AuthProvider`, 118 da animação de clique (`TouchRipple`) dos botões do Material UI e 6 de `MeuPerfilPage`. Indicam atualizações de estado assíncronas depois do fim de uma interação. Não fazem nenhum teste falhar, mas são candidatos a ajuste para reduzir o ruído e o risco de testes instáveis.
- O Starlette emite um aviso de depreciação do uso de `httpx` pelo `TestClient`. A suíte passa; a migração fica para uma atualização das ferramentas de teste.
- O frontend foi testado com Node 22. As imagens Docker do projeto usam Node 24.

## 8. Evidências

### Capturas de tela

As imagens abaixo mostram a saída real dos comandos desta execução, com as cores do terminal. A saída foi capturada em arquivo e renderizada em uma página de terminal, e as páginas HTML de cobertura geradas pelo coverage.py e pelo Istanbul foram fotografadas com o Chrome em modo headless. Na captura do Jest, a opção `--silent` oculta os avisos do console para deixar visíveis a lista de cenários e a tabela de cobertura. A senha do banco descartável aparece mascarada (`***`) na linha de comando.

**Backend: 74 testes no PostgreSQL 17, com cobertura no terminal**

![Execução do pytest no PostgreSQL com 74 testes aprovados e 99% de cobertura](evidencias/backend-pytest.png)

**Backend: relatório HTML de cobertura (coverage.py)**

![Relatório HTML de cobertura do backend com total de 99%](evidencias/backend-cobertura.png)

**Frontend: 128 testes do Jest, com cobertura no terminal**

![Execução do Jest com 128 testes aprovados em 2 suítes e a tabela de cobertura](evidencias/frontend-jest.png)

**Frontend: relatório HTML de cobertura (Istanbul)**

![Relatório HTML de cobertura do frontend com 91% das instruções](evidencias/frontend-cobertura.png)

**Ruff e build de produção do frontend**

![Ruff sem apontamentos e build de produção compilado com sucesso](evidencias/ruff-e-build.png)

### Logs

A saída completa de cada comando, em texto:

- [Backend no SQLite](evidencias/backend-sqlite.log)
- [Backend no PostgreSQL](evidencias/backend-postgresql.log)
- [Ruff](evidencias/ruff.log)
- [Frontend (Jest), com os avisos do console](evidencias/frontend-jest.log)
- [Build de produção do frontend](evidencias/frontend-build.log)
