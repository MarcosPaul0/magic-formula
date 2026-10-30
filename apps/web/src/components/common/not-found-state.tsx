import { Link } from 'react-router';

export function NotFoundState() {
  return (
    <section className="flex flex-col items-start gap-2 p-4 md:p-8">
      <h1 className="text-title-lg font-normal">Página não encontrada</h1>
      <Link
        to="/"
        className="text-body-md font-semibold text-primary underline-offset-4 hover:underline"
      >
        Voltar ao início
      </Link>
    </section>
  );
}
