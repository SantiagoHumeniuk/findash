import React from 'react';
import { Badge } from '../../../components/ui/badge';

/**
 * Vista previa oscura del comparador radar para la portada.
 *
 * Es una representación visual preconfigurada de NVDA, AMD y AVGO. No utiliza
 * datos inventados como cotizaciones: solo muestra categorías y la interfaz.
 */
export const LandingPreview: React.FC = () => {
  const rings = [35, 70, 105];
  const axes = [
    { label: 'Valuación', x: 150, y: 18 },
    { label: 'Rentabilidad', x: 248, y: 102 },
    { label: 'Crecimiento', x: 220, y: 248 },
    { label: 'Solvencia', x: 80, y: 248 },
    { label: 'Sentimiento', x: 52, y: 102 },
  ];

  return (
    <div id="demo-en-vivo" className="relative overflow-hidden rounded-2xl border border-border/70 bg-slate-950/95 p-4 shadow-2xl sm:p-5">
      <div className="mb-4 flex items-center justify-between">
        <div>
          <p className="text-xs text-slate-400">Comparador Radar</p>
          <p className="font-semibold text-white">NVDA vs AMD vs AVGO</p>
        </div>
        <Badge variant="secondary" className="border-emerald-400/20 bg-emerald-400/10 text-emerald-300">Vista demo</Badge>
      </div>

      <svg viewBox="0 0 300 270" role="img" aria-label="Vista previa comparativa radar de NVDA, AMD y AVGO" className="mx-auto h-auto w-full max-w-md">
        {rings.map((radius) => (
          <polygon
            key={radius}
            points={`150,${150 - radius} ${150 + radius * 0.951},${150 - radius * 0.309} ${150 + radius * 0.588},${150 + radius * 0.809} ${150 - radius * 0.588},${150 + radius * 0.809} ${150 - radius * 0.951},${150 - radius * 0.309}`}
            fill="none"
            stroke="#334155"
            strokeWidth="1"
          />
        ))}
        {axes.map((axis) => (
          <g key={axis.label}>
            <line x1="150" y1="150" x2={axis.x} y2={axis.y} stroke="#475569" strokeWidth="1" />
            <text x={axis.x} y={axis.y + (axis.y > 180 ? 14 : -7)} textAnchor="middle" fill="#94a3b8" fontSize="8">{axis.label}</text>
          </g>
        ))}
        <polygon points="150,50 236,111 216,222 93,232 71,121" fill="#6366f1" fillOpacity="0.22" stroke="#818cf8" strokeWidth="2" />
        <polygon points="150,67 224,119 205,215 119,221 64,132" fill="#22d3ee" fillOpacity="0.16" stroke="#22d3ee" strokeWidth="2" />
        <polygon points="150,82 210,124 191,204 108,210 82,135" fill="#f59e0b" fillOpacity="0.14" stroke="#f59e0b" strokeWidth="2" />
      </svg>

      <div className="mt-3 grid grid-cols-3 gap-2 text-center">
        <div className="rounded-lg border border-indigo-400/20 bg-indigo-400/10 p-2"><p className="text-xs text-indigo-300">NVDA</p><p className="text-sm font-bold text-white">Comparar</p></div>
        <div className="rounded-lg border border-cyan-400/20 bg-cyan-400/10 p-2"><p className="text-xs text-cyan-300">AMD</p><p className="text-sm font-bold text-white">Comparar</p></div>
        <div className="rounded-lg border border-amber-400/20 bg-amber-400/10 p-2"><p className="text-xs text-amber-300">AVGO</p><p className="text-sm font-bold text-white">Comparar</p></div>
      </div>
    </div>
  );
};
