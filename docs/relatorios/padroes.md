# Catálogo de Padrões de Projeto e Trade-offs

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

No desenvolvimento do backend da Plataforma EJA, a aplicação de padrões de projeto foi restrita aos pontos em que havia variação real de comportamento ou necessidade clara de isolamento entre camadas. Em vez de espalhar abstrações preventivas pelo código, o grupo concentrou o uso de padrões comportamentais do catálogo GoF em dois fluxos específicos — o ciclo de vida das solicitações de apoio (*State*) e a rotina de carga inicial de dados (*Template Method*) — combinados ao padrão arquitetural *Data Transfer Object* (DTO) na fronteira da API HTTP. Padrões mais pesados de persistência e criação, como *Repository*, *Unit of Work* e *Factory* próprios, foram avaliados e descartados de forma consciente.

## 1. State (`SolicitacaoApoio` e hierarquia `EstadoApoio`)

| Padrão | Problema no projeto | Alternativa considerada | Trade-off da escolha |
| :--- | :--- | :--- | :--- |
| State (GoF — Comportamental) | Controlar o ciclo de vida de `SolicitacaoApoio` (`pendente`, `aceita`, `recusada`, `cancelada`), garantindo que transições só ocorram a partir de `pendente` e que os e-mails de contato só sejam liberados em `aceita`, inclusive após a entidade ser recarregada do PostgreSQL pelo ORM. | Verificações condicionais (`if`/`elif`) sobre o enum `EstadoSolicitacao` diretamente em `aceitar`, `recusar`, `cancelar` e `autorizar_contatos`, ou controle dessas regras espalhado nos endpoints da API. | Separa as regras que dependem do estado em classes pequenas e preserva a persistência simples via enum; por outro lado, acrescenta cinco classes (`EstadoApoio` e quatro subclasses) e uma tabela de despacho (`ESTADOS_APOIO`) para um autômato pequeno, com apenas quatro estados e duas operações variáveis. |

A implementação está concentrada em `backend/domain.py`, sem qualquer dependência de FastAPI ou SQLAlchemy. O modelo separa duas responsabilidades distintas: verificar **quem** pode acionar uma operação e verificar **se o estado atual** permite aquela operação. A checagem de ator permanece em `SolicitacaoApoio` (garantindo que apenas o licenciando destinatário aceite ou recuse, apenas o estudante cancele e apenas os dois participantes consultem contatos), enquanto as regras dependentes do estado são delegadas para a hierarquia `EstadoApoio`:

```python
class EstadoApoio:
    def transicionar(self, solicitacao, destino: EstadoSolicitacao):
        raise ValueError("Somente solicitações pendentes podem ser alteradas.")

    def autorizar_contatos(self):
        raise ValueError("Os contatos são liberados somente após o aceite.")


class Pendente(EstadoApoio):
    def transicionar(self, solicitacao, destino: EstadoSolicitacao):
        solicitacao._estado = destino


class Aceita(EstadoApoio):
    def autorizar_contatos(self):
        return None


class Recusada(EstadoApoio):
    pass


class Cancelada(EstadoApoio):
    pass
```

A classe base `EstadoApoio` adota uma política restritiva por padrão, lançando `ValueError` tanto para transições quanto para liberação de contatos. Cada subclasse sobrescreve apenas o que passa a ser permitido naquele ponto do ciclo de vida: `Pendente` habilita `transicionar`, `Aceita` libera `autorizar_contatos` e os estados finais `Recusada` e `Cancelada` herdam ambos os bloqueios sem repetir código.

Um detalhe prático da integração com o ORM motivou uma adaptação em relação à forma clássica do padrão. Como `SolicitacaoApoio` é mapeada diretamente para o banco de dados, armazenar apenas uma referência em memória ao objeto de estado quebraria quando a entidade fosse reconstituída a partir do PostgreSQL. Por isso, o atributo persistido continua sendo `_estado: str` (exposto como `EstadoSolicitacao` pela propriedade `estado`), e o despacho para o comportamento ocorre a cada chamada por meio do dicionário `ESTADOS_APOIO`, que reutiliza instâncias sem estado próprio:

```python
def _transicionar(
    self, ator_id: int, responsavel_id: int, estado: EstadoSolicitacao
):
    if ator_id != responsavel_id:
        raise PermissionError(
            "Esta operação pertence ao participante responsável."
        )
    ESTADOS_APOIO[self.estado].transicionar(self, estado)


def autorizar_contatos(self, ator_id: int):
    if ator_id not in (self.estudante_id, self.licenciando_id):
        raise PermissionError("Acesso restrito aos participantes.")
    ESTADOS_APOIO[self.estado].autorizar_contatos()
```

Esse comportamento pós-persistência é verificado diretamente em `backend/tests/test_padroes.py` pelo teste parametrizado `test_state_reconstituido_do_banco`. O teste executa uma transição (`aceitar`, `recusar` ou `cancelar`), faz `db.commit()`, limpa o cache de sessão com `db.expunge_all()` e recarrega o registro com `db.get(SolicitacaoApoio, id)`, confirmando que um pedido reconstituído continua rejeitando novas transições e restringindo contatos conforme o estado salvo.

O custo dessa modelagem aparece na leitura e na proporção de código auxiliar. `Recusada` e `Cancelada` são classes vazias (`pass`) que existem apenas para tornar o conjunto de estados explícito na hierarquia e no diagrama `docs/uml/padroes.puml`. Para uma máquina de estados com apenas duas operações sensíveis ao estado, dois `if` simples em `SolicitacaoApoio` teriam menos indireção e menos linhas. A abstração se justifica mais pela clareza estrutural e pela facilidade de acrescentar novos estados (como uma eventual expiração automática ou encerramento de mentoria) sem multiplicar ramificações dentro da entidade.

## 2. Template Method (`Importador`, `ImportadorCursos` e `ImportadorVagas`)

| Padrão | Problema no projeto | Alternativa considerada | Trade-off da escolha |
| :--- | :--- | :--- | :--- |
| Template Method (GoF — Comportamental) | Importar duas bases iniciais em formatos diferentes (`catalogo_evg.csv` delimitado por `\|` e `vagas_eja.json`), garantindo consulta prévia de chaves no banco, deduplicação dentro do arquivo e idempotência em reexecuções dentro da mesma transação. | Escrever duas funções procedurais independentes em `importacao.py` repetindo o laço de carga e deduplicação, ou usar *Strategy* injetando objetos de leitura e conversão em um importador único. | Centraliza e bloqueia o fluxo idempotente com `@final`, restringindo as subclasses à leitura e conversão de cada formato; em contrapartida, depende de herança com atributos de classe implícitos (`arquivo`, `entidade`, `chave`) e torna rígida qualquer mudança futura que exija atualizar registros existentes em vez de apenas ignorar duplicatas. |

A rotina de carga inicial está em `backend/importacao.py`. A classe abstrata `Importador(ABC)` fixa o esqueleto da importação no método `importar`, marcado com `@final` para impedir que subclasses alterem a ordem das etapas de consulta ao banco, leitura do arquivo e deduplicação:

```python
class Importador(ABC):
    @final
    def importar(self, db: Session, pasta: Path) -> int:
        existentes = set(
            db.scalars(select(getattr(self.entidade, self.chave)))
        )
        total = 0
        with (pasta / self.arquivo).open(
            encoding="utf-8", newline=""
        ) as arquivo:
            for linha in self.registros(arquivo):
                entidade = self.converter(linha)
                chave = getattr(entidade, self.chave)
                if chave not in existentes:
                    db.add(entidade)
                    existentes.add(chave)
                    total += 1
        return total
```

Cada catálogo varia exatamente nos dois pontos deixados como métodos abstratos (`registros` e `converter`) e nos três metadados de classe (`arquivo`, `entidade` e `chave`). `ImportadorCursos` lê `catalogo_evg.csv` com `csv.DictReader(arquivo, delimiter="|")`, valida manualmente que `id_curso` (mapeado para `CursoExterno.id`) e `disponibilidade_dias` sejam positivos, `carga_horaria` não seja negativa e `nome_curso` não esteja vazio, deduplicando pelo campo `id` de `CursoExterno`. Já `ImportadorVagas` lê a lista `"vagas"` de `vagas_eja.json`, deduplica por `url_candidatura` e reaproveita o schema `VagaEntrada` — carregado sob demanda com `lazy from backend.schemas import VagaEntrada` do Python 3.15 — para aplicar exatamente as mesmas validações da API antes de instanciar `OportunidadeTrabalho`:

```python
class ImportadorVagas(Importador):
    arquivo = "vagas_eja.json"
    entidade = OportunidadeTrabalho
    chave = "url_candidatura"

    def registros(self, arquivo):
        return json.load(arquivo)["vagas"]

    def converter(self, linha):
        dados = VagaEntrada(
            titulo=linha["titulo"],
            empresa=linha["empresa"],
            cidade=linha["cidade"],
            uf=linha["uf"],
            area_trabalho=linha["categoria"],
            url_candidatura=linha["url"],
            inscricoes_ate=linha["inscricoes_ate"],
        )
        atributos = dados.model_dump(
            mode="json", exclude={"inscricoes_ate"}
        )
        return OportunidadeTrabalho(
            **atributos, inscricoes_ate=dados.inscricoes_ate
        )
```

Outro ponto importante da arquitetura é que `Importador.importar` nunca executa `commit`. Ele apenas adiciona as novas instâncias à `Session` recebida, deixando a atomicidade sob controle da transação de quem chama `cli.importar` (o comando `importar` da CLI ou o teste). Em `backend/tests/test_padroes.py`, `test_template_method_ignora_repeticoes_no_arquivo` valida tanto a deduplicação dentro do próprio arquivo quanto a idempotência na segunda execução, enquanto `test_falha_no_segundo_importador_desfaz_cursos` comprova que uma exceção (`KeyError`) ao importar vagas desfaz os cursos inseridos na mesma transação.

As limitações do padrão também ficam evidentes nesse arquivo. Os atributos `arquivo`, `entidade` e `chave` são acessados dinamicamente via `self` e `getattr`, sem serem declarados como propriedades abstratas na classe base; se uma nova subclasse esquecer um deles, o erro só surge em tempo de execução. Além disso, a consulta `select(getattr(self.entidade, self.chave))` pressupõe deduplicação por uma única coluna escalar e política estrita de "ignorar se já existir". Caso um terceiro importador precisasse de chave composta ou de atualização incremental de registros modificados, o método `@final` deixaria de servir sem refatoração. Com apenas duas fontes de dados hoje, o ganho em linhas economizadas é modesto, mas evita divergência silenciosa na lógica de idempotência entre cursos e vagas.

## 3. Data Transfer Object — DTO (`backend/schemas.py`)

| Padrão | Problema no projeto | Alternativa considerada | Trade-off da escolha |
| :--- | :--- | :--- | :--- |
| Data Transfer Object (DTO) | Validar payloads de entrada com regras específicas por perfil e restringir quais campos das entidades de domínio são expostos em cada resposta HTTP (ocultando sempre `senha_hash` e garantindo que e-mails de outros usuários só saiam pelo endpoint de contatos pós-aceite). | Expor diretamente as dataclasses de `domain.py` nas rotas do FastAPI e validar dicionários manualmente na camada HTTP. | Mantém `domain.py` livre de metadados HTTP/Pydantic e impede vazamento acidental de atributos sensíveis; em troca, exige manter classes paralelas com campos repetidos entre `domain.py` e `schemas.py`, aumentando o custo de manutenção a cada alteração de atributo. |

Embora não seja um padrão GoF (vem do catálogo de Fowler) e não apareça em `padroes.puml`, o padrão DTO estrutura toda a borda de entrada e saída do sistema em `backend/schemas.py`. Os modelos se dividem em duas bases de configuração do Pydantic: `Entrada`, que usa `ConfigDict(extra="forbid")` para rejeitar campos não previstos no contrato da API, e `Saida`, que usa `ConfigDict(from_attributes=True)` para ler atributos diretamente dos objetos de domínio carregados pelo ORM.

A separação em DTOs resolve dois problemas recorrentes do projeto: validação de entrada e projeção controlada de dados sensíveis. Na entrada, `Login` normaliza o e-mail para minúsculas no `field_validator` e impõe o tamanho de senha entre 12 e 128 caracteres, enquanto `Cadastro` herda de `Login` e acrescenta o `model_validator` `validar_perfil` para exigir `disciplinas` e `disponibilidade` quando `tipo == "licenciando"` e proibi-los quando `tipo == "estudante"`. Em `VagaEntrada`, `validar_candidatura` assegura que toda vaga tenha ao menos `url_candidatura` ou `contato_candidatura` — invariante reaproveitada tanto nos endpoints administrativos quanto pelo `ImportadorVagas`.

Na saída, diferentes DTOs projetam visões distintas sobre as mesmas entidades de `domain.py`. `UsuarioSaida` nunca inclui `senha_hash`; `MeuPerfilSaida` estende `UsuarioSaida` para incluir `disciplinas` e `disponibilidade` apenas no próprio `GET /usuarios/me`; `LicenciandoSaida` omite o e-mail na listagem pública de orientadores; e `SolicitacaoSaida` extrai apenas os nomes dos participantes por meio de `AliasPath`, mantendo os endereços de e-mail de terceiros isolados em `ContatosSaida`:

```python
class SolicitacaoSaida(Saida):
    id: int
    estudante_id: int
    licenciando_id: int
    estudante_nome: str = Field(
        validation_alias=AliasPath("estudante", "nome_exibicao")
    )
    licenciando_nome: str = Field(
        validation_alias=AliasPath("licenciando", "nome_exibicao")
    )
    estado: EstadoSolicitacao
    criada_em: datetime


class ContatosSaida(BaseModel):
    estudante_email: str
    licenciando_email: str
```

A desvantagem direta dessa abordagem é a duplicação estrutural de atributos. Campos de `CursoExterno` e `OportunidadeTrabalho` definidos em `backend/domain.py` reaparecem quase idênticos em `CursoSaida`, `VagaEntrada` e `VagaSaida` em `backend/schemas.py`. Qualquer renomeação ou acréscimo de coluna exige atualização sincronizada nos dois módulos e na exportação do `openapi.json`. Ainda assim, acoplar regras de serialização HTTP diretamente nas dataclasses de domínio misturaria preocupações de protocolo com regras de negócio e aumentaria o risco de expor dados privados em alguma rota.

## 4. Padrões considerados e descartados (Repository, Unit of Work e Factory)

A documentação técnica em `docs/backend.md` registra explicitamente que não foram criadas implementações próprias de *Repository*, *Unit of Work* ou *Factory*.

O descarte de *Repository* e *Unit of Work* decorre do papel já cumprido pelo SQLAlchemy na arquitetura. Como `database.py` mapeia diretamente as dataclasses de `domain.py` sem duplicá-las em modelos separados de banco, a `Session` do ORM já fornece controle transacional (*Unit of Work*) e mapa de identidade. Envolver consultas diretas (`select(...)`) em classes de repositório manuais acrescentaria uma camada inteira de métodos de repasse sem benefício prático de desacoplamento, uma vez que o projeto assume PostgreSQL em produção e utiliza SQLite em memória apenas na suíte rápida de testes.

No caso de *Factory*, a instanciação das entidades de domínio é simples o bastante para ser feita diretamente nos construtores das dataclasses com argumentos nomeados (`kw_only=True`). O único cenário com lógica de conversão e montagem mais elaborada — transformar linhas de CSV e objetos JSON em `CursoExterno` e `OportunidadeTrabalho` — já é resolvido pelos métodos `converter()` das subclasses de `Importador`, dispensando fábricas adicionais.