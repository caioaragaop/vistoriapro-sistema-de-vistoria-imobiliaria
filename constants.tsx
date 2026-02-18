
import React from 'react';

export const DEFAULT_ROOMS = [
  'Sala', 'Cozinha', 'Suíte Master', 'Quarto 1', 'Quarto 2', 'Quarto 3', 'Banheiro Social', 'Área de Serviço', 'Varanda', 'Garagem', 'Área Externa'
];

const BASE_ITEMS = [
  'Paredes', 'Teto', 'Piso', 'Rodapés', 'Porta', 'Janelas', 'Interruptores', 'Tomadas', 'Luminárias', 'Outros'
];

const KITCHEN_SPECIFIC = [
  'Bancada / Pia', 'Torneira', 'Armários Planejados', 'Revestimento de Parede (Azulejos)'
];

const BATHROOM_SPECIFIC = [
  'Vaso Sanitário', 'Box de Vidro/Acrílico', 'Chuveiro / Ducha', 'Pia / Lavatório', 'Torneira', 'Espelho', 'Acessórios (Porta-toalha/Papel)'
];

const OUTDOOR_SPECIFIC = [
  'Portão', 
  'Poço Artesiano / Amazonas', 
  'Sistema de Água (CSA)', 
  'Bomba d\'água', 
  'Interfone', 
  'Jardim / Quintal', 
  'Cerca Elétrica / Concertina'
];

/**
 * Retorna a lista de itens padrão para um ambiente específico
 */
export const getItemsForRoom = (roomName: string): string[] => {
  const normalized = roomName.toLowerCase();
  
  if (normalized.includes('cozinha')) {
    return [...BASE_ITEMS, ...KITCHEN_SPECIFIC];
  }
  
  if (normalized.includes('banheiro') || normalized.includes('suíte') || normalized.includes('lavabo')) {
    return [...BASE_ITEMS, ...BATHROOM_SPECIFIC];
  }

  if (normalized.includes('garagem')) {
    // Para garagem, mantemos apenas o básico estrutural e elétrico conforme solicitado
    return [
      'Paredes', 
      'Teto', 
      'Piso', 
      'Rodapés', 
      'Porta', 
      'Interruptores', 
      'Tomadas', 
      'Luminárias', 
      'Outros'
    ];
  }

  if (normalized.includes('externa') || normalized.includes('quintal') || normalized.includes('frente')) {
    return [...BASE_ITEMS, ...OUTDOOR_SPECIFIC];
  }

  return BASE_ITEMS;
};

export const APP_COLORS = {
  primary: '#1e3a8a', // blue-900
  secondary: '#64748b', // slate-500
  accent: '#3b82f6', // blue-500
  background: '#f8fafc' // slate-50
};
