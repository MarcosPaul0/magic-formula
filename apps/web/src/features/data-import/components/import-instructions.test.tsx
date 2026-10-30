import { render, screen, within } from '@testing-library/react';
import { describe, expect, it } from 'vitest';

import { ImportInstructions } from './import-instructions';

describe('ImportInstructions', () => {
  describe('UPL-01 step by step', () => {
    it('shows the 6 steps of 02 §7 in order', () => {
      render(<ImportInstructions />);

      const steps = within(screen.getByRole('list')).getAllByRole('listitem');

      expect(steps).toHaveLength(6);
      expect(steps[0]).toHaveTextContent('Demonstrações (obrigatório)');
      expect(steps[1]).toHaveTextContent('Cadastro (obrigatório)');
      expect(steps[2]).toHaveTextContent('Tickers (obrigatório)');
      expect(steps[3]).toHaveTextContent('Cotações (obrigatório)');
      expect(steps[4]).toHaveTextContent('Setores (recomendado)');
      expect(steps[5]).toHaveTextContent('Arraste os arquivos');
    });

    it.each([
      ['ITR da CVM', 'https://dados.cvm.gov.br/dados/CIA_ABERTA/DOC/ITR/DADOS/'],
      ['DFP da CVM', 'https://dados.cvm.gov.br/dados/CIA_ABERTA/DOC/DFP/DADOS/'],
      [
        'cad_cia_aberta.csv',
        'https://dados.cvm.gov.br/dados/CIA_ABERTA/CAD/DADOS/cad_cia_aberta.csv',
      ],
      ['FCA da CVM', 'https://dados.cvm.gov.br/dados/CIA_ABERTA/DOC/FCA/DADOS/'],
      [
        'séries históricas da B3',
        'https://www.b3.com.br/pt_br/market-data-e-indices/servicos-de-dados/market-data/historico/mercado-a-vista/series-historicas/',
      ],
      [
        'classificação setorial da B3',
        'https://www.b3.com.br/pt_br/produtos-e-servicos/negociacao/renda-variavel/acoes/consultas/classificacao-setorial/',
      ],
    ])('links %s in a new tab', (name, href) => {
      render(<ImportInstructions />);

      const link = screen.getByRole('link', { name });

      expect(link).toHaveAttribute('href', href);
      expect(link).toHaveAttribute('target', '_blank');
      expect(link).toHaveAttribute('rel', 'noreferrer');
    });
  });
});
