import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { RiskPremiumFilters } from './risk-premium-filters';

describe('RiskPremiumFilters', () => {
  it('labels its controls and invokes the clear action', () => {
    const onClearFilters = vi.fn();

    render(
      <RiskPremiumFilters
        countryFilter=""
        continentFilter=""
        viewMode="percentage"
        continents={['South America']}
        onCountryFilterChange={vi.fn()}
        onContinentFilterChange={vi.fn()}
        onViewModeChange={vi.fn()}
        onClearFilters={onClearFilters}
      />,
    );

    expect(screen.getByRole('textbox', { name: 'Buscar país' })).toBeInTheDocument();
    expect(screen.getByRole('combobox', { name: 'Filtrar por continente' })).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: 'Limpiar filtros' }));

    expect(onClearFilters).toHaveBeenCalledOnce();
  });
});
