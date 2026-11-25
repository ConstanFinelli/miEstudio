import { apiClient } from './apiClient';

export interface FlashcardSRS {
  id: string;
  usuario_id: string;
  materia_id: string;
  materia_nombre?: string;
  material_id?: string;
  frente: string;
  dorso: string;
  dificultad: 'FACIL' | 'MEDIA' | 'DIFICIL' | string;
  categoria?: string;
  ease_factor: number;
  interval_days: number;
  repetitions: number;
  next_review_at: string;
  last_reviewed_at?: string;
  created_at: string;
}

export interface FlashcardStats {
  total: number;
  due_today: number;
  mastered: number;
}

export interface CreateFlashcardInput {
  materia_id: string;
  material_id?: string;
  frente: string;
  dorso: string;
  dificultad?: string;
  categoria?: string;
}

export const flashcardsService = {
  async getAll(materiaId?: string): Promise<FlashcardSRS[]> {
    const q = materiaId ? `?materia_id=${encodeURIComponent(materiaId)}` : '';
    return apiClient.get<FlashcardSRS[]>(`/flashcards${q}`);
  },

  async getDue(materiaId?: string): Promise<FlashcardSRS[]> {
    const q = materiaId ? `?materia_id=${encodeURIComponent(materiaId)}` : '';
    return apiClient.get<FlashcardSRS[]>(`/flashcards/due${q}`);
  },

  async getStats(): Promise<FlashcardStats> {
    return apiClient.get<FlashcardStats>('/flashcards/stats');
  },

  async create(data: CreateFlashcardInput): Promise<FlashcardSRS> {
    return apiClient.post<FlashcardSRS>('/flashcards', data);
  },

  async createBatch(payload: {
    materia_id: string;
    material_id?: string;
    cards: Omit<CreateFlashcardInput, 'materia_id' | 'material_id'>[];
  }): Promise<FlashcardSRS[]> {
    return apiClient.post<FlashcardSRS[]>('/flashcards/batch', payload);
  },

  async review(id: string, quality: 0 | 1 | 2 | 3): Promise<FlashcardSRS> {
    return apiClient.post<FlashcardSRS>(`/flashcards/${id}/review`, { quality });
  },

  async delete(id: string): Promise<void> {
    await apiClient.delete(`/flashcards/${id}`);
  },
};
