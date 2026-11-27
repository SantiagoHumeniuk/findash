import { render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { calculateResults, generateChartData } from '../lib/retirement.utils';
import RetirementCalculatorPage from './retirement-calculator-page';

vi.mock('../components/chart/retirement-chart', () => ({
  RetirementChart: () => null,
}));

describe('RetirementCalculatorPage', () => {
  it('displays the percentage calculated from the projected totals', () => {
    const params = {
      initialInvestment: 1000,
      monthlyContribution: 300,
      years: 30,
      annualReturn: 8,
    };
    const expectedPercentage = calculateResults(generateChartData(params)).porcentajeMejor;

    render(<RetirementCalculatorPage />);

    expect(screen.getByText(`+${expectedPercentage.toFixed(0)}%`)).toBeInTheDocument();
  });
});
