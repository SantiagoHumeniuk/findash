import { render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { describe, expect, it, vi } from 'vitest';
import InfoPage from './info-page';

vi.mock('../../../hooks/use-auth', () => ({
  useAuth: () => ({ user: null }),
}));

vi.mock('../../../hooks/use-config', () => ({
  useConfig: () => ({
    infoPage: {
      hero: {
        title: 'Inicio',
        subtitle: 'Descripción',
        cta: { loggedIn: 'Dashboard', loggedOut: 'Crear cuenta' },
      },
      features: { title: 'Funciones', subtitle: 'Descripción', items: [] },
      testimonial: {
        title: 'Lo que dicen nuestros usuarios',
        subtitle: 'Experiencias de la comunidad',
        opinions: [{
          name: 'Inversor de prueba',
          role: 'Usuario',
          avatar: '',
          comment: 'Comentario de prueba',
        }],
      },
      finalCta: {
        title: 'Empezá hoy',
        subtitle: 'Descripción',
        cta: { loggedIn: 'Ir al dashboard', loggedOut: 'Registrarme' },
      },
    },
  }),
}));

describe('InfoPage', () => {
  it('renders the configured testimonials section', () => {
    render(
      <MemoryRouter>
        <InfoPage />
      </MemoryRouter>,
    );

    expect(screen.getByRole('heading', { name: 'Lo que dicen nuestros usuarios' })).toBeInTheDocument();
    expect(screen.getByText(/Comentario de prueba/)).toBeInTheDocument();
  });
});
