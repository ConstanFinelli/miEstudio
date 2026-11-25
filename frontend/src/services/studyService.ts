import { apiClient } from './apiClient';

export interface StudySessionDTO {
  id: string;
  materia_id?: string;
  materia_nombre: string;
  duracion_minutos: number;
  tipo: string;
  completada: boolean;
  created_at: string;
}

export interface MateriaStudyStat {
  materia_id: string;
  materia_nombre: string;
  minutos: number;
  sesiones: number;
}

export interface DailyStudyStat {
  fecha: string;
  minutos: number;
  sesiones: number;
}

export interface StudyStatsResponse {
  total_minutos: number;
  total_sesiones: number;
  por_materia: MateriaStudyStat[];
  por_dia: DailyStudyStat[];
}

export const studyService = {
  async createSession(data: {
    materia_id?: string;
    materia_nombre?: string;
    duracion_minutos: number;
    tipo?: string;
    completada?: boolean;
  }): Promise<StudySessionDTO> {
    return apiClient.post<StudySessionDTO>('/study-sessions', data);
  },

  async getStats(days = 30): Promise<StudyStatsResponse> {
    return apiClient.get<StudyStatsResponse>(`/study-sessions/stats?days=${days}`);
  },
};
