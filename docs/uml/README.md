# UML da plataforma EJA

Classes de domínio implementadas em `backend/domain.py` e casos de uso principais. Os modelos de entrada e saída HTTP e os detalhes do mapeamento SQLAlchemy ficam fora desta visão do domínio.

- [Classes — visualização](classes.svg) · [fonte PlantUML](classes.puml).
- [Casos de uso — visualização](casos-de-uso.svg) · [fonte PlantUML](casos-de-uso.puml).
- [State e Template Method — visualização](padroes.svg) · [fonte PlantUML](padroes.puml): delegação dos estados de apoio e fluxo dos importadores.

## Diagrama de classes

<p align="center"><img src="classes.svg" alt="Diagrama de classes da plataforma EJA"></p>

- [Classes — visualização](classes.svg) · [fonte PlantUML](classes.puml).

## Diagrama de casos de uso

<p align="center"><img src="casos-de-uso.svg" alt="Diagrama de casos de uso da plataforma EJA"></p>

- [Casos de uso — visualização](casos-de-uso.svg) · [fonte PlantUML](casos-de-uso.puml).

## Padrões de projeto: State e Template Method

<p align="center"><img src="padroes.svg" alt="State e Template Method no backend EJA"></p>

- [State e Template Method — visualização](padroes.svg) · [fonte PlantUML](padroes.puml): delegação dos estados de apoio e fluxo dos importadores.

`Usuario` é uma classe abstrata que reúne os dados comuns de identidade. `EstudanteEJA`, `Licenciando` e `Administrador` herdam dela e implementam `permissoes()`, definindo os comportamentos permitidos a cada tipo de usuário por polimorfismo. Disciplinas e disponibilidade pertencem ao licenciando. Cada solicitação relaciona um estudante a um licenciando; cursos e vagas são os dois catálogos consultados publicamente.

No diagrama de classes, o triângulo vazio aponta para a superclasse; as setas simples indicam associações; os números mostram as multiplicidades. `-` indica um atributo interno e `+` um membro público. `[0..1]` indica um dado opcional. A escolaridade ausente nas vagas fornecidas é desconhecida. As associações de solicitação são persistidas por `estudante_id` e `licenciando_id`, com relações ORM para recuperar os nomes dos participantes; o estado é exposto por propriedade sem setter. A escolaridade é validada pelo enum nos schemas HTTP e persistida como texto opcional; por isso não há dependência direta de `OportunidadeTrabalho` para esse enum.

Revisão em 30/11/2026, com a implementação final: os três diagramas foram comparados a `backend/domain.py`, `backend/importacao.py` e às páginas do frontend, sem divergências. Classes, atributos, métodos, estados e importadores correspondem ao código, e cada caso de uso tem uma página que o realiza. O frontend é formado por componentes funcionais do React e por módulos de serviço, sem classes de domínio próprias; por isso não aparece no diagrama de classes.

Para gerar os SVGs com PlantUML instalado:

```sh
plantuml -charset UTF-8 -tsvg docs/uml/classes.puml docs/uml/casos-de-uso.puml docs/uml/padroes.puml
```

Os diagramas de classes e padrões usam o motor ELK para linhas ortogonais. Os casos de uso usam Smetana, com atores à esquerda e casos de uso à direita. Ambos dispensam Graphviz; use PlantUML 1.2024.6 ou mais recente.

## Estrutura de pastas

- `backend.md` — execução (Docker / sem Docker), regras, decisões, testes; comando de regeneração do OpenAPI
- `openapi.json` — contrato versionado; teste do backend verifica igualdade com `app.openapi()`
- `uml/` — `classes.puml/svg`, `casos-de-uso.puml/svg`, `padroes.puml/svg`, `README.md`
- `README.md` — visão geral