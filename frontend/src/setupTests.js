// jest-dom adds custom jest matchers for asserting on DOM nodes.
// allows you to do things like:
// expect(element).toHaveTextContent(/react/i)
// learn more: https://github.com/testing-library/jest-dom
import '@testing-library/jest-dom';

// O React Router usa TextEncoder, ausente no jsdom do Jest.
import { TextEncoder, TextDecoder } from 'util';
Object.assign(global, { TextEncoder, TextDecoder });

// O jsdom não implementa rolagem; a paginação rola para o topo ao trocar de página.
window.scrollTo = () => {};

// Em containers e máquinas mais lentas, diálogos e requisições simuladas podem
// levar mais de 1 s (o padrão) para refletir na tela.
import { configure } from '@testing-library/react';
configure({ asyncUtilTimeout: 3000 });

// Pelo mesmo motivo, testes com muitas consultas por papel (paginação, redirecionamentos) passam
// às vezes dos 5 s padrão do Jest por teste. O limite vale para todos, não só para os mais lentos.
jest.setTimeout(20000);
