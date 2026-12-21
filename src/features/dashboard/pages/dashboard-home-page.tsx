import { Home } from 'lucide-react';
import { PageHeader } from '../../../components/ui/page-header';
import { DashboardWidgetsBoard } from '../components/home/dashboard-widgets-board';

/**
 * Personalized app start page for signed-in users.
 */
export default function DashboardHomePage() {
  return (
    <div className="container-wide stack-6">
      <PageHeader
        icon={<Home className="size-8 text-primary" />}
        title="Inicio"
        description="Tu watchlist, cartera, alertas y mercados en un solo lugar."
      />
      <DashboardWidgetsBoard />
    </div>
  );
}
