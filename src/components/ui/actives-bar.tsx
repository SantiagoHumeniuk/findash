// src/components/actives-bar.tsx

import { useEffect, useState, memo } from 'react';
import { ArrowDown, ArrowUp } from 'lucide-react';
import { fetchIndexLeaders } from '../../features/market-movers/services/market-movers-service';
import type { MarketMover } from '../../features/market-movers/types';
import { AssetLogo } from './asset-logo';
import { useAssetLogos } from '../../hooks/use-asset-logos';

// Componente para un solo item del ticker.
const TickerItem = memo(({ asset, logo }: { asset: MarketMover; logo: string | null | undefined }) => {
    const isPositive = asset.changesPercentage >= 0;
    const colorClass = isPositive ? "text-green-500" : "text-red-500";
    const Icon = isPositive ? ArrowUp : ArrowDown;

    return (
        <div className="flex flex-shrink-0 items-center px-3 text-xs whitespace-nowrap sm:px-6 sm:text-sm">
            <AssetLogo symbol={asset.symbol} src={logo} lookup={false} className="mr-2 size-4 text-[0.5rem] sm:size-5" />
            <span className="font-bold text-foreground">{asset.symbol}</span>
            <div className={`flex items-center ml-2 font-medium ${colorClass}`}>
                <Icon className="w-4 h-4 mr-1" />
                <span>{Math.abs(asset.changesPercentage).toFixed(2)}%</span>
            </div>
        </div>
    );
});
TickerItem.displayName = 'TickerItem';

/**
 * Barra superior con el rendimiento diario de los 20 principales componentes del SPY.
 */
export default function ActivesBar() {
    const [activeAssets, setActiveAssets] = useState<MarketMover[]>([]);
    const [loading, setLoading] = useState(true);
    const logos = useAssetLogos(activeAssets.map((asset) => asset.symbol));

    useEffect(() => {
        let isActive = true;
        const loadAssets = async () => {
            try {
                const leaders = await fetchIndexLeaders();
                if (isActive) setActiveAssets(leaders);
            } catch (error) {
                console.error("Error loading market actives:", error);
            } finally {
                if (isActive) setLoading(false);
            }
        };
        void loadAssets();
        const interval = window.setInterval(() => void loadAssets(), 5 * 60 * 1000);
        return () => {
            isActive = false;
            window.clearInterval(interval);
        };
    }, []);

    const containerClass = "relative h-9 w-full overflow-hidden border-b border-border/40 bg-background/90 sm:h-10";

    // Renderiza un placeholder si está cargando
    if (loading) {
        return <div className={containerClass} aria-hidden="true" />;
    }

    // Si no hay activos de mercado disponibles, mostrar una cinta inicial sin datos inventados.
    if (activeAssets.length === 0) {
        const fallbackSymbols = ['SPY', 'QQQ', 'NVDA', 'AAPL', 'MELI', 'GGAL', 'YPFD'];
        const fallbackItems = [...fallbackSymbols, ...fallbackSymbols];

        return (
            <div className={containerClass}>
                <div className="absolute top-0 left-0 flex h-full items-center animate-scroll-infinite">
                    {fallbackItems.map((symbol, index) => (
                        <div key={`${symbol}-${index}`} className="flex flex-shrink-0 items-center px-3 text-xs whitespace-nowrap sm:px-6 sm:text-sm">
                            <AssetLogo symbol={symbol} lookup={false} className="mr-2 size-4 text-[0.5rem] sm:size-5" />
                            <span className="font-bold text-foreground">{symbol}</span>
                        </div>
                    ))}
                </div>
            </div>
        );
    }

    // Para un bucle perfecto, duplicamos los items si son pocos
    const items = activeAssets.length > 15 ? activeAssets : [...activeAssets, ...activeAssets];

    return (
        <div className={containerClass}>
            <div className="absolute top-0 left-0 flex items-center h-full animate-scroll-infinite hover:pause-animation">
                {/* Renderizamos el contenido duplicado para el efecto de bucle infinito */}
                {items.map((asset, index) => (
                    <TickerItem key={`${asset.symbol}-${index}`} asset={asset} logo={logos[asset.symbol]} />
                ))}
                {items.map((asset, index) => (
                    <TickerItem key={`${asset.symbol}-duplicate-${index}`} asset={asset} logo={logos[asset.symbol]} />
                ))}
            </div>
            {/* Degradado en los bordes para un efecto de desvanecimiento suave */}
            <div className="absolute inset-0 z-10 pointer-events-none bg-gradient-to-r from-background via-transparent to-background" />
        </div>
    );
}