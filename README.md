# Plataforma EJA

Projeto da disciplina MAC0413/TAPOO que conecta estudantes da Educação de Jovens e Adultos a cursos externos, vagas de trabalho e licenciandos que oferecem orientação individual por e-mail.

## Requisitos funcionais

- Consultar cursos por título e filtrar vagas por UF, município, área e escolaridade, sem login.
- Cadastrar-se, entrar e, como licenciando, editar disciplinas e disponibilidade.
- Solicitar, aceitar, recusar ou cancelar apoio conforme o papel. Liberar os e-mails dos participantes após o aceite.
- Cadastrar, editar e encerrar vagas como administrador.

## Requisitos não funcionais

- Interface web responsiva em React.
- API FastAPI com controle de acesso por papel e senhas protegidas com Argon2.
- Dados persistidos em PostgreSQL e execução local via Docker Compose.

## Rodar com Docker Compose

Na raiz, copie `.env.example` para `.env` com `cp .env.example .env`, defina `POSTGRES_PASSWORD` e execute:

```sh
docker compose up --build -d
```

[Frontend](http://localhost:3000) · [Backend](http://localhost:8000) · [Swagger](http://localhost:8000/docs)

[Importar os catálogos e criar um administrador](docs/backend.md#executar-com-docker)
