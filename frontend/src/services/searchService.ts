import { apiClient } from './apiClient';

export interface GlobalSearchResponse {
  materias: Array<{
    id: string;
    nombre: string;
    codigo?: string;
    estado?: string;
    anio?: number;
  }>;
  apuntes: Array<{
    id: string;
    materia_id: string;
    materia_nombre?: string;
    titulo: string;
    carpeta?: string;
  }>;
  materiales: Array<{
    id: string;
    materia_id: string;
    titulo: string;
    categoria?: string;
    archivo_nombre_original?: string;
  }>;
  evaluaciones: Array<{
    id: string;
    materia_id: string;
    titulo: string;
    tipo?: string;
    fecha?: string | null;
  }>;
}

export const searchService = {
  async search(query: string): Promise<GlobalSearchResponse> {
    return apiClient.get<GlobalSearchResponse>(`/search?q=${encodeURIComponent(query)}`);
  },
};
