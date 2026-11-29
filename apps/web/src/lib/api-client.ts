import { type ProblemDetails, ProblemDetailsSchema } from '@mf/contracts';

const UNEXPECTED_ERROR_DETAIL = 'A API não respondeu como esperado. Tente novamente.';

/** frontend-react.md: o `detail` do Problem Details é o que o usuário vê. */
export class ApiError extends Error {
  constructor(
    readonly status: number,
    readonly problem: ProblemDetails | undefined,
  ) {
    super(problem?.detail ?? UNEXPECTED_ERROR_DETAIL);
    this.name = 'ApiError';
  }
}

async function problemOf(response: Response): Promise<ProblemDetails | undefined> {
  try {
    const body: unknown = await response.json();
    const problem = ProblemDetailsSchema.safeParse(body);
    return problem.success ? problem.data : undefined;
  } catch {
    // Corpo que não é JSON (proxy fora do ar, por exemplo): vale a mensagem genérica.
    return undefined;
  }
}

/** Absoluta porque o `fetch` dos testes (Node) não aceita URL relativa; no navegador dá no mesmo. */
async function send(path: string, init?: RequestInit): Promise<Response> {
  const response = await fetch(new URL(path, window.location.origin), init);
  if (!response.ok) throw new ApiError(response.status, await problemOf(response));
  return response;
}

/** Fetch tipado: em desenvolvimento, a resposta passa pelo schema de `@mf/contracts`. */
export async function apiRequest<T>(
  path: string,
  schema: { parse(body: unknown): T },
  init?: RequestInit,
): Promise<T> {
  const response = await send(path, init);
  const body = (await response.json()) as T;
  return import.meta.env.DEV ? schema.parse(body) : body;
}

/** Como `apiRequest`, mais o status: 200 e 201 querem dizer coisas diferentes (SNP-05, SNP-06). */
export async function apiRequestWithStatus<T>(
  path: string,
  schema: { parse(body: unknown): T },
  init?: RequestInit,
): Promise<{ readonly status: number; readonly body: T }> {
  const response = await send(path, init);
  const body = (await response.json()) as T;
  return { status: response.status, body: import.meta.env.DEV ? schema.parse(body) : body };
}

/** Para respostas sem corpo (204). */
export async function apiSend(path: string, init?: RequestInit): Promise<void> {
  await send(path, init);
}
