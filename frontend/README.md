# Frontend da Plataforma EJA

Interface em React (Create React App) com Material UI e React Router. Consome a API descrita em [`docs/openapi.json`](../docs/openapi.json).

## Executar

Pelo Docker Compose, na raiz do repositório (veja [`docs/backend.md`](../docs/backend.md)), o frontend fica em `http://localhost:3000`.

Fora do Docker, com a API rodando em `http://localhost:8000`:

```bash
npm ci
npm start
```

Para apontar para outra API, defina `REACT_APP_API_URL` antes de `npm start` ou `npm run build`. O valor é fixado no build.

## Testar

```bash
npm test
```

Os testes em `src/App.test.js` substituem o cliente HTTP (`src/services/api.js`) por funções simuladas e cobrem navegação, login, cadastro, sessão, o catálogo de cursos (busca e paginação), as vagas (filtros, paginação e gestão pelo administrador, incluindo o bloqueio de acesso sem permissão), a busca de orientadores (pedido de apoio, estados dos pedidos e paginação), as solicitações dos dois papéis (aceite, recusa, cancelamento, contatos e conflitos) e o perfil do licenciando (edição de disciplinas e disponibilidade).

## Organização

- `src/routes.jsx`: tabela única de rotas, papéis permitidos e itens do menu.
- `src/context/AuthContext.jsx`: sessão, login, cadastro e logout.
- `src/services/api.js`: cliente Axios com token `Bearer`; `src/services/erros.js` traduz erros da API; `src/services/cursos.js` consulta o catálogo e lê o total de `X-Total-Count`; `src/services/licenciandos.js` lista orientadores e atualiza o perfil do licenciando; `src/services/solicitacoes.js` lista solicitações, envia, aceita, recusa e cancela pedidos e busca os contatos liberados após o aceite; `src/services/vagas.js` lista vagas públicas e administrativas, salva e encerra vagas.
- `src/components/`: layout, proteção de rotas, paginação em grupos de cinco páginas (`common/Paginacao.jsx`), diálogo de confirmação (`common/DialogoConfirmacao.jsx`), cartão público do licenciando, usado na busca e na prévia do perfil (`licenciandos/CartaoLicenciando.jsx`), e as peças de vagas compartilhadas pela página pública e pela gestão (`vagas/`: lista, formulário, campos de UF e município do IBGE e escolaridade).
- `src/pages/`: uma página por rota. Uma rota sem `componente` na tabela exibiria uma página provisória; hoje todas têm página.
- `src/theme/theme.js`: tema acessível.
