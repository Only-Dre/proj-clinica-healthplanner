// Endereço da clínica usado na tela de Localização e no mapa.
// Coordenadas fictícias (centro de São Carlos - SP) até a clínica ter endereço real.
export const CLINICA = {
  nome: 'HealthPlanner - Clínica',
  latitude: -22.0175,
  longitude: -47.8909,
  endereco: 'Centro de São Carlos - SP (referência temporária fictícia)',
};

// Rota no Google Maps: abre o app de mapas no celular ou o site no navegador.
export const urlRotaClinica = () =>
  `https://www.google.com/maps/dir/?api=1&destination=${CLINICA.latitude},${CLINICA.longitude}`;
