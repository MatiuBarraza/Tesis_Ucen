/**
 * Marca e identidad del proyecto (EcoVista / tesis) — edita aquí para informes y panel.
 */
export const BRANDING = {
  productName: 'EcoVista',
  organization: 'Universidad Central de Chile (UCEN)',
  thesisLine: 'Plataforma IoT de monitoreo de consumo y sostenibilidad',
  reportSubtitle: 'Inteligencia de consumo eléctrico y de aguas grises',
};

export function reportHeaderLines() {
  return [BRANDING.productName, BRANDING.organization, BRANDING.thesisLine].filter(Boolean);
}
