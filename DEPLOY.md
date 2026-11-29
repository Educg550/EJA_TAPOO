# Publicar a Plataforma EJA

Use o repositório no GitHub como fonte do código, um Static Site gratuito no Render para o React, um Web Service gratuito no Render para a API e um PostgreSQL gratuito no Neon. O GitHub Pages é uma opção para o frontend estático. A API FastAPI e o PostgreSQL precisam de hospedagem própria. [GitHub Pages](https://docs.github.com/en/pages/getting-started-with-github-pages/creating-a-github-pages-site) · [Planos gratuitos do Render](https://render.com/docs/free) · [Plano gratuito do Neon](https://neon.com/blog/neon-free-plan-1-gb-per-project)

## 1. Preparar o banco no Neon

Crie um projeto no plano Free e copie a URL em **Connect**. Troque o prefixo `postgresql://` por `postgresql+psycopg://` e preserve os parâmetros da URL, incluindo `sslmode=require`. Guarde a URL no painel da API e mantenha as credenciais fora do Git. [Conectar ao Neon](https://neon.com/docs/connect/connect-from-any-app)

Na raiz do repo, com `uv` 0.13.6 ou mais recente, rode o bloco abaixo em Bash ou Zsh. Quando o terminal aguardar entrada, cole a URL ajustada e pressione Enter. Ela fica oculta. O último comando da CLI pede a senha do administrador no terminal.

```sh
(
    set -e
    uv sync --project backend --locked
    read -r -s DATABASE_URL
    export DATABASE_URL
    uv run --no-sync --project backend python -m backend.cli init-db
    uv run --no-sync --project backend python -m backend.cli importar
    uv run --no-sync --project backend python -m backend.cli criar-admin --nome Administrador --email admin@example.com
)
```

Use um e-mail do grupo no lugar de `admin@example.com`. Em banco novo, execute `init-db` antes de importar os catálogos e criar o administrador.

## 2. Publicar a API no Render

Crie um **Web Service** no plano **Free**, conecte o repositório à branch `main` e selecione **Docker**.

- Mantenha a raiz do repositório como contexto de build e use `backend/Dockerfile` no campo **Dockerfile Path**.
- Defina `PORT=8000` e `DATABASE_URL` com a URL ajustada do Neon.
- Depois do primeiro deploy, abra `/docs` na URL HTTPS da API e guarde o endereço base para configurar o frontend.

[Docker no Render](https://render.com/docs/docker)

## 3. Publicar o frontend no Render

Crie um **Static Site** ligado ao mesmo repositório e à branch `main`.

- Use `frontend` como **Root Directory**, `npm ci && npm run build` como **Build Command** e `build` como **Publish Directory**.
- Defina `NODE_VERSION=24` e `REACT_APP_API_URL` com a URL HTTPS base da API, sem `/docs`. Essa variável é usada durante o build.
- Em **Redirects/Rewrites**, crie uma regra **Rewrite** de `/*` para `/index.html` para que links diretos como `/login` abram no React Router.
- No Web Service da API, defina `CORS_ORIGINS` com a origem HTTPS do frontend, sem barra final, e aplique a alteração com um novo deploy da API.

[React no Render](https://render.com/docs/deploy-create-react-app) · [Versão do Node no Render](https://render.com/docs/node-version)

## 4. Validar a URL da entrega

Abra a URL do frontend em uma janela anônima e confira o catálogo de cursos, o acesso direto a `/login`, o cadastro, o login e o fluxo de solicitação entre estudante e licenciando. Inclua a URL pública do frontend no pacote da entrega.

A API gratuita do Render adormece após 15 minutos sem tráfego e pode demorar cerca de um minuto para voltar. Abra a URL da API antes da apresentação e espere a resposta antes de testar pelo frontend. [Limites do Render](https://render.com/docs/free)
