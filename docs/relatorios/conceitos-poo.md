# Relatório de Conceitos de POO Aplicados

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

Este relatório mostra onde a Plataforma EJA usa abstração, encapsulamento, herança e polimorfismo, com trechos do próprio código, e explica o motivo de cada uso. A seção 5 trata dos pontos em que o grupo decidiu **não** aplicar esses conceitos.

A maior parte da orientação a objetos está no backend, em `backend/domain.py`. Esse módulo não depende de FastAPI nem de SQLAlchemy, e o diagrama de classes (`docs/uml/classes.svg`) e o de padrões (`docs/uml/padroes.svg`) representam as mesmas classes. O teste `test_abstracao_polimorfismo_e_encapsulamento` (`backend/tests/test_backend.py:74`) verifica os três conceitos centrais de uma vez.

## 1. Abstração

### `Usuario`: classe abstrata com operação abstrata

A plataforma tem três tipos de pessoa (estudante da EJA, licenciando e administrador). Todas fazem login e têm nome, e-mail e senha, mas ninguém é "só um usuário". `Usuario` representa o que elas têm em comum e declara a pergunta que toda conta precisa responder, sem respondê-la:

```python
@dataclass(kw_only=True)
class Usuario(ABC):
    nome_exibicao: str
    email: str
    senha_hash: str = field(repr=False)
    id: int = field(init=False)

    @abstractmethod
    def permissoes(self) -> frozenset[str]:
        raise NotImplementedError
```
(`backend/domain.py:58-67`)

Como `permissoes()` é abstrato, o Python impede a criação de um `Usuario` genérico. O teste confere isso:

```python
with pytest.raises(TypeError):
    Usuario(nome_exibicao="A", email="a@example.com", senha_hash="hash")
```

A abstração continua no banco: o mapeamento usa `polymorphic_abstract=True` (`backend/database.py:46-51`). Assim o SQLAlchemy também nunca grava uma linha de usuário sem papel definido, e a restrição `CHECK (tipo IN (...))` reforça a regra.

### `Importador`: o "como importar" separado do "o que importar"

`Importador(ABC)` (`backend/importacao.py:14-35`) descreve o processo de carga sem saber de onde vêm os dados. Ele declara dois métodos abstratos: `registros(arquivo)`, que lê o arquivo, e `converter(linha)`, que transforma uma linha numa entidade. `cli.importar` (`backend/cli.py:18-24`) usa os importadores só pelo método `importar(db, pasta)`, sem saber se o arquivo é CSV ou JSON.

### O domínio como abstração do mundo real

As classes de domínio guardam só o que a plataforma precisa saber. `CursoExterno` (`backend/domain.py:123-130`) representa um curso que acontece fora da plataforma: título, carga horária, prazo e link oficial. Não há módulos, aulas nem progresso do aluno. A orientação entre licenciando e estudante também acontece fora, por e-mail, e por isso `SolicitacaoApoio` modela apenas o pedido e o aceite, sem mensagens.

## 2. Encapsulamento

### O estado do pedido só muda pelos métodos do domínio

O estado de uma `SolicitacaoApoio` é a informação mais sensível do sistema, porque decide quando os e-mails são liberados. Ele fica num atributo protegido, `_estado`, e é exposto só para leitura pela propriedade `estado`:

```python
@dataclass(kw_only=True)
class SolicitacaoApoio:
    estudante_id: int
    licenciando_id: int
    id: int = field(init=False)
    _estado: str = field(default_factory=lambda: EstadoSolicitacao.PENDENTE, init=False)
    criada_em: datetime = field(default_factory=lambda: datetime.now(UTC))

    @property
    def estado(self) -> EstadoSolicitacao:
        return EstadoSolicitacao(self._estado)

    def aceitar(self, ator_id: int):
        self._transicionar(ator_id, self.licenciando_id, EstadoSolicitacao.ACEITA)
```
(`backend/domain.py:91-109`)

Algumas consequências:

- `_estado` tem `init=False`. Ninguém cria um pedido já aceito: todo pedido nasce `pendente`.
- A propriedade não tem *setter*. Assim, `pedido.estado = "aceita"` lança `AttributeError`, como verifica o teste (`test_backend.py:89-90`).
- O único caminho para mudar o estado é `aceitar`, `recusar` ou `cancelar`. Cada um verifica quem está agindo e delega ao estado atual a decisão de permitir ou não. A rota (`backend/main.py:225-239`) só chama o método e não consegue pular essas verificações.

No banco, `_estado` é mapeado para a coluna `estado` (`backend/database.py:78-82`). O encapsulamento vale também para objetos recarregados do PostgreSQL.

### Dados sensíveis ficam dentro do objeto

- `senha_hash` é declarado com `repr=False` (`backend/domain.py:62`). Imprimir um usuário num log não mostra o hash.
- Nenhum DTO de saída tem `senha_hash`. Os e-mails dos outros usuários só saem por `ContatosSaida`, e a rota chama `solicitacao.autorizar_contatos(usuario.id)` antes (`backend/main.py:242-249`). A regra de quem pode ver contatos está na classe `SolicitacaoApoio` (`domain.py:117-120`), não espalhada pelas rotas.
- O token de sessão é encapsulado em `security.py`: o resto do sistema só conhece `emitir_token`, `token_hash` e a dependência `Atual`.

### Comportamento junto dos dados

`OportunidadeTrabalho.encerrar()` (`backend/domain.py:147-148`) fica na própria vaga. Hoje o método só muda `ativa` para `False`, mas a rota (`main.py:336-340`) não precisa saber disso. Se encerrar uma vaga um dia exigir outra regra, por exemplo registrar a data, a mudança fica num só lugar. O nome do método também deixa claro que encerrar não apaga, e o histórico é preservado.

### No frontend

O frontend não usa classes (ver seção 5), mas aplica a mesma ideia com módulos e contextos:

- `AuthContext.jsx` esconde o token e o `localStorage`. As telas recebem só `usuario`, `autenticado`, `login`, `logout` e `possuiPapel(papeis)`, sem ler o armazenamento diretamente.
- `services/api.js` esconde a configuração do Axios e o cabeçalho `Authorization`. As páginas chamam funções como `listarSolicitacoes()` e não sabem qual URL ou cabeçalho é usado.

## 3. Herança

### Papéis de usuário

```text
Usuario (abstrata)
├── EstudanteEJA
├── Licenciando      (+ disciplinas, disponibilidade)
└── Administrador
```

As três subclasses herdam nome, e-mail, senha e identificador. `Licenciando` acrescenta `disciplinas` e `disponibilidade` (`backend/domain.py:76-82`), que só fazem sentido para quem orienta. A herança evita repetir os campos comuns e permite que login, sessão e listagem tratem todos como `Usuario`.

No banco, a hierarquia usa **herança de tabela única**: uma tabela `usuarios` com a coluna discriminadora `tipo` (`backend/database.py:34-57`). Com apenas uma subclasse adicionando dois campos, essa opção sai mais simples do que uma tabela por classe, que exigiria *joins* em todo login.

### Estados do pedido

`Pendente`, `Aceita`, `Recusada` e `Cancelada` herdam de `EstadoApoio` (`backend/domain.py:14-37`). A classe base proíbe tudo por padrão, e cada subclasse sobrescreve só o que libera. `Recusada` e `Cancelada` não sobrescrevem nada: herdam os dois bloqueios. Os detalhes estão no catálogo de padrões (`docs/relatorios/padroes.md`, seção 1).

### Importadores

`ImportadorCursos` e `ImportadorVagas` herdam de `Importador` o método `importar`, que é `@final` e por isso não pode ser sobrescrito (`backend/importacao.py:15`). Herda-se o algoritmo inteiro, e as subclasses só preenchem as etapas variáveis.

### DTOs

Nos schemas, a herança carrega configuração e campos comuns:

- `Entrada` e `Saida` (`backend/schemas.py:30-31,66-67`) existem só para fixar a configuração do Pydantic: rejeitar campos extras na entrada e ler atributos de objetos na saída. Todo DTO herda de uma das duas.
- `Cadastro(Login)` (`schemas.py:44`): o cadastro tem tudo do login (e-mail, senha e a normalização do e-mail em minúsculas) e acrescenta nome, tipo e campos de licenciando.
- `MeuPerfilSaida(UsuarioSaida)` e `UFSaida(LocalidadeSaida)` (`schemas.py:77,119`) estendem uma saída que já existe.

### No frontend

O único caso é `ContaCriadaSemLoginError extends Error` (`frontend/src/context/AuthContext.jsx:7-13`). O cadastro pode dar certo e o login automático em seguida falhar. A subclasse permite que `CadastroPage.jsx:75` identifique esse caso com `instanceof` e mostre "conta criada, faça login" em vez de um erro genérico.

## 4. Polimorfismo

### Autorização por papel sem `if` de tipo

Esse é o principal uso de polimorfismo no projeto. Toda rota protegida chama `exigir`:

```python
def exigir(usuario: Usuario, permissao: str):
    if permissao not in usuario.permissoes():
        raise HTTPException(403, "Seu papel não permite esta operação.")
```
(`backend/security.py:59-61`)

`exigir` não pergunta se o usuário é estudante ou administrador; chama `permissoes()`, e cada subclasse responde com o seu conjunto:

| Classe | `permissoes()` |
| :--- | :--- |
| `EstudanteEJA` | `solicitar_apoio`, `cancelar_apoio`, `consultar_apoio` |
| `Licenciando` | `responder_apoio`, `consultar_apoio`, `editar_perfil` |
| `Administrador` | `gerir_vagas` |

A alternativa seria uma cadeia de `if usuario.tipo == "administrador"` em cada rota, que precisaria ser revisada a cada papel novo.

O polimorfismo também funciona na leitura do banco. `select(Usuario)` em `login` e em `usuario_atual` (`backend/main.py:128`, `backend/security.py:41-53`) devolve uma instância da subclasse certa, escolhida pela coluna `tipo`. Por isso `usuario.permissoes()` já chega com o comportamento do papel.

### Estados do pedido

`SolicitacaoApoio` chama `ESTADOS_APOIO[self.estado].transicionar(...)` e `...autorizar_contatos()` (`backend/domain.py:106,120`). O mesmo método se comporta de forma diferente conforme o objeto: em `Pendente` muda o estado, nos demais lança `ValueError`. Em `Aceita`, `autorizar_contatos` libera os e-mails, e nos outros estados bloqueia.

### Importadores

`cli.importar` chama `importar` nos dois importadores, e cada um executa a sua versão de `registros` e `converter`: `csv.DictReader` com `|` num caso, `json.load` no outro.

### Ação escolhida pelo nome

A rota `POST /solicitacoes/{id}/{acao}` aceita só `aceitar`, `recusar` ou `cancelar` (tipo `Literal`) e chama o método de mesmo nome com `getattr(solicitacao, acao)(usuario.id)` (`backend/main.py:237`). Uma única rota atende as três ações, e cada método aplica a regra de quem pode agir.

## 5. Onde os conceitos não foram aplicados, e por quê

| Ponto | O que foi feito | Motivo |
| :--- | :--- | :--- |
| Papéis entre si | `Administrador` **não** herda de `Licenciando` nem de `EstudanteEJA`, e não há "superusuário" | Os papéis não são especializações uns dos outros. Um administrador gerencia vagas, mas não pede nem dá orientação. Herdar faria o administrador ganhar permissões que não deve ter. |
| Cursos e vagas | `CursoExterno` e `OportunidadeTrabalho` não têm classe base comum (como `Recurso` ou `Oferta`) | Os dois têm `titulo`, mas por coincidência: nenhum código trata cursos e vagas da mesma forma. Uma base comum seria herança só para reaproveitar um campo. |
| Domínio e DTOs | `VagaEntrada` e `VagaSaida` não herdam de `OportunidadeTrabalho` e repetem os campos | Os DTOs dependem do protocolo HTTP e do Pydantic, e o domínio não deve depender deles. A repetição é o custo aceito, e o trade-off está em `padroes.md`, seção 3. |
| `VagaEntrada` × `VagaSaida` | Sem base comum entre as duas | Uma valida o que chega (com `extra="forbid"` e regras entre campos), a outra projeta o que sai (com `id` e leitura de atributos). As configurações são opostas. |
| `EstadoApoio` | Classe base comum, **não** `ABC` | A base tem comportamento padrão útil (bloquear). Com métodos abstratos, `Recusada` e `Cancelada` teriam de repetir os mesmos `raise`. |
| Enums | `EstadoSolicitacao` e `Escolaridade` são `StrEnum`, não hierarquias de classes | São valores sem comportamento próprio. O comportamento que depende do estado fica em `EstadoApoio`; o enum é o que vai para o banco. |
| Perfil do licenciando | A rota atribui `disciplinas` e `disponibilidade` diretamente (`main.py:175-176`), sem método no domínio | Não há regra de negócio além do formato, que o DTO `PerfilLicenciando` já valida. Um *setter* que só repassa valores esconderia a falta de regra. |
| Vagas na edição | `atualizar_vaga` copia os campos do DTO com `setattr` (`main.py:329-331`) | Mesmo motivo: a vaga não tem invariante própria além das já validadas por `VagaEntrada` e pelas restrições do banco. O único comportamento real, encerrar, está em `encerrar()`. |
| Privacidade em Python | `_estado` é protegido só por convenção, e `Pendente.transicionar` escreve nele | Python não tem `private`. O estado `Pendente` precisa alterar o pedido, e as duas classes formam uma unidade no mesmo módulo. Código de fora usa só a propriedade e os métodos públicos. |
| Frontend | Componentes funcionais com *hooks*, sem classes (exceto a subclasse de `Error`) | É a forma recomendada pelo React atual. O reaproveitamento vem de composição: componentes comuns, `AuthContext` e a tabela de rotas, que associa caminho, componente e papéis sem herança. |
| Camadas extras | Sem `Repository`, `Unit of Work` ou `Factory` próprios | A `Session` do SQLAlchemy já cumpre esses papéis, e as entidades são simples de construir. Ver `padroes.md`, seção 4. |
