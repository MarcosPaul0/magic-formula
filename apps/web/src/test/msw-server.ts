import { setupServer } from 'msw/node';

/** Cada teste declara as respostas que usa; requisição sem handler reprova o teste. */
export const server = setupServer();
