export interface Clinic {
  _id: string;
  name: string;
  address?: string;
  city: string;
  phone?: string;
  imageUrl?: string;
  diagnosticServices: string[];
  isPartner: boolean;
}

export interface Department {
  _id: string;
  name: string;
  description?: string;
  icon?: string;
  isActive?: boolean;
}
