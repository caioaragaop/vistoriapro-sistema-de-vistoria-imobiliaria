
import { Inspection } from '../types';

const STORAGE_KEY = 'visto_pro_data';

export const saveInspection = (inspection: Inspection) => {
  const existing = getAllInspections();
  const index = existing.findIndex(i => i.id === inspection.id);
  
  if (index >= 0) {
    existing[index] = inspection;
  } else {
    existing.push(inspection);
  }
  
  localStorage.setItem(STORAGE_KEY, JSON.stringify(existing));
};

export const getAllInspections = (): Inspection[] => {
  const data = localStorage.getItem(STORAGE_KEY);
  if (!data) return [];
  try {
    const parsed = JSON.parse(data);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
};

export const deleteInspection = (id: string) => {
  try {
    const existing = getAllInspections();
    const filtered = existing.filter(i => i.id !== id);
    // Removemos completamente a chave antes de setar para garantir limpeza em alguns navegadores
    localStorage.removeItem(STORAGE_KEY);
    localStorage.setItem(STORAGE_KEY, JSON.stringify(filtered));
  } catch (error) {
    console.error("Erro crítico ao excluir do localStorage:", error);
  }
};

export const getInspectionById = (id: string): Inspection | undefined => {
  return getAllInspections().find(i => i.id === id);
};
