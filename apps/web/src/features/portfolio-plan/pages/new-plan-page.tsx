import { useNavigate } from 'react-router';

import { PlanForm } from '../components/plan-form';

/** RF-CAR-01: `/carteira/novo-plano`; criado o plano, volta para `/carteira`. */
export function NewPlanPage() {
  const navigate = useNavigate();
  return (
    <section data-testid="new-plan-page" className="flex min-w-0 flex-col gap-6 p-4 md:p-8">
      <h1 className="text-title-lg font-normal">Novo plano</h1>
      <PlanForm
        onCreated={() => {
          void navigate('/carteira');
        }}
      />
    </section>
  );
}
