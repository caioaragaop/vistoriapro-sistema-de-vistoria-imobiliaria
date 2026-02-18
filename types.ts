
export enum PropertyType {
  APARTMENT = 'Apartamento',
  HOUSE = 'Casa',
  COMMERCIAL = 'Sala Comercial',
  LAND = 'Terreno',
  SHED = 'Galpão',
  COMMERCIAL_POINT = 'Ponto Comercial'
}

export enum InspectionType {
  ENTRY = 'Entrada',
  EXIT = 'Saída',
  PERIODIC = 'Periódica'
}

export enum ConservationState {
  NEW = 'Novo',
  GOOD = 'Bom',
  REGULAR = 'Regular',
  BAD = 'Ruim'
}

export interface Photo {
  id: string;
  url: string; // base64 for simplicity in this demo
  timestamp: number;
}

export interface InspectionItem {
  id: string;
  name: string;
  description: string;
  conservation: ConservationState;
  technicalNotes: string;
  photos: Photo[];
}

export interface Room {
  id: string;
  name: string;
  items: InspectionItem[];
}

export interface Inspection {
  id: string;
  propertyType: PropertyType;
  address: string;
  street: string;
  number: string;
  neighborhood: string;
  city: string;
  ownerName: string;
  ownerCpfCnpj?: string;
  tenantName?: string;
  tenantCpfCnpj?: string;
  date: string;
  type: InspectionType;
  generalNotes: string;
  rooms: Room[];
  createdAt: number;
  status: 'draft' | 'completed';
}
