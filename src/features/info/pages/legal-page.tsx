import React from 'react';

/**
 * Props de la página legal.
 * @property title - Título visible del documento
 * @property document - Tipo de documento legal
 */
interface LegalPageProps {
  title: string;
  document: 'terms' | 'privacy';
}

const LEGAL_CONTENT = {
  terms: {
    intro: 'Los términos de uso de FinDash rigen el acceso a las herramientas de visualización y análisis disponibles en la plataforma.',
    text: 'La información mostrada tiene fines exclusivamente informativos y educativos. No constituye asesoramiento financiero personalizado, oferta ni recomendación de compra o venta de valores negociables.',
  },
  privacy: {
    intro: 'La política de privacidad describe cómo FinDash trata los datos necesarios para prestar el servicio y proteger las cuentas de usuario.',
    text: 'La plataforma aplica controles de acceso y utiliza proveedores técnicos. Podés solicitar información sobre tus datos o su eliminación mediante los canales de contacto disponibles.',
  },
} as const;

/**
 * Página básica reutilizable para términos y privacidad.
 */
const LegalPage: React.FC<LegalPageProps> = ({ title, document }) => {
  const content = LEGAL_CONTENT[document];

  return (
    <article className="mx-auto max-w-3xl px-5 py-16 sm:px-6 sm:py-20">
      <h1 className="mb-6 text-4xl font-bold">{title}</h1>
      <div className="space-y-5 text-base leading-7 text-muted-foreground">
        <p>{content.intro}</p>
        <p>{content.text}</p>
      </div>
    </article>
  );
};

export default LegalPage;
