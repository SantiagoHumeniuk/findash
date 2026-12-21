import React from 'react';
import { Link } from 'react-router-dom';

/** Footer público completo con enlaces legales y disclaimer financiero. */
export const LandingFooter: React.FC = () => (
  <footer className="border-t border-border/70 bg-background">
    <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
      <div className="grid gap-8 md:grid-cols-3">
        <div>
          <div className="mb-3 flex items-center gap-2 font-semibold"><img src="/logo-128.png" alt="" className="size-8" />FinDash</div>
          <p className="max-w-xs text-sm leading-6 text-muted-foreground">Cotizaciones y datos fundamentales con carácter referencial. End-of-Day o diferidos según proveedor.</p>
        </div>
        <div>
          <p className="mb-3 font-semibold">Enlaces</p>
          <div className="flex flex-col gap-2 text-sm text-muted-foreground">
            <Link to="/terminos" className="hover:text-foreground">Términos y condiciones</Link>
            <Link to="/privacidad" className="hover:text-foreground">Privacidad</Link>
            <Link to="/contact" className="hover:text-foreground">Contacto</Link>
          </div>
        </div>
        <div>
          <p className="mb-3 font-semibold">Estado de datos</p>
          <p className="text-sm text-muted-foreground">La disponibilidad puede variar según el activo y el proveedor.</p>
        </div>
      </div>
      <div className="mt-10 border-t border-border/60 pt-6">
        <p className="text-xs leading-5 text-muted-foreground">
          Aviso Legal: FinDash es una plataforma tecnológica de visualización y procesamiento de datos financieros con fines exclusivamente informativos y educativos. Ningún contenido, indicador estadístico ni síntesis generada mediante inteligencia artificial constituye asesoramiento financiero personalizado, oferta ni recomendación de compra o venta de valores negociables en los términos de la normativa vigente (CNV / SEC). Los rendimientos pasados no garantizan resultados futuros.
        </p>
      </div>
    </div>
  </footer>
);
