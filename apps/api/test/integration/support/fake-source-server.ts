import {
  createServer,
  type IncomingHttpHeaders,
  type Server,
  type ServerResponse,
} from 'node:http';
import type { AddressInfo } from 'node:net';

export interface ReceivedRequest {
  readonly path: string;
  readonly headers: IncomingHttpHeaders;
}

export type SourceRoute = (response: ServerResponse, request: ReceivedRequest) => void;

/** Servidor HTTP local no lugar das fontes oficiais: nenhum teste usa a rede (END-01). */
export class FakeSourceServer {
  readonly requests: ReceivedRequest[] = [];
  readonly routes = new Map<string, SourceRoute>();
  private server: Server | undefined;
  private port = 0;

  async start(): Promise<void> {
    this.server = createServer((incoming, response) => {
      const request = { path: incoming.url ?? '', headers: incoming.headers };
      this.requests.push(request);
      const route = this.routes.get(request.path);
      if (route) route(response, request);
      else response.writeHead(404).end();
    });
    await new Promise<void>((resolve) => this.server?.listen(0, '127.0.0.1', resolve));
    const address: AddressInfo | string | null | undefined = this.server.address();
    if (!address || typeof address === 'string') throw new Error('sem porta local');
    this.port = address.port;
  }

  get baseUrl(): string {
    return `http://127.0.0.1:${String(this.port)}`;
  }

  async stop(): Promise<void> {
    const { server } = this;
    if (!server) return;
    server.closeAllConnections();
    await new Promise((resolve) => server.close(resolve));
  }
}

/** Responde o corpo com ETag e devolve 304 a quem já mandou o mesmo ETag. */
export function fileWithEtag(body: Buffer | string, etag: string): SourceRoute {
  return (response, request) => {
    if (request.headers['if-none-match'] === etag) {
      response.writeHead(304).end();
      return;
    }
    response.writeHead(200, { etag }).end(body);
  };
}
