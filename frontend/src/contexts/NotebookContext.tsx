import React, { createContext, useContext, useState, useCallback } from 'react';
import api from '../services/api';

export interface SavedWordDTO {
  _id?: string;
  word: string;
  phonetic?: string;
  audioUrl?: string;
  meanings: Array<{
    partOfSpeech: string;
    definition: string;
    example?: string;
    vi?: { definition: string; example?: string };
  }>;
  source?: 'topic' | 'dictionary' | 'analysis' | 'news' | 'other';
  difficulty?: 'easy' | 'medium' | 'hard';
  cefrLevel?: 'A1' | 'A2' | 'B1' | 'B2' | 'C1' | 'C2';
  notes?: string;
  tags?: string[];
  createdAt?: string;
}

interface NotebookContextState {
  isOpen: boolean;
  open: () => void;
  close: () => void;
  saving: boolean;
  items: SavedWordDTO[];
  fetch: (q?: string) => Promise<void>;
  save: (payload: SavedWordDTO) => Promise<boolean>;
  remove: (id: string) => Promise<void>;
  addFromWord: (word: string) => Promise<boolean>;
}

const NotebookContext = createContext<NotebookContextState | undefined>(undefined);

export const NotebookProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [isOpen, setIsOpen] = useState(false);
  const [saving, setSaving] = useState(false);
  const [items, setItems] = useState<SavedWordDTO[]>([]);

  const open = () => setIsOpen(true);
  const close = () => setIsOpen(false);

  const fetch = useCallback(async (q?: string) => {
    const res = await api.get('/notebook', { params: { q, limit: 100 } });
    if (res.data?.success) setItems(res.data.data.items);
  }, []);

  const save = useCallback(async (payload: SavedWordDTO) => {
    setSaving(true);
    try {
      const res = await api.post('/notebook', payload);
      if (res.data?.success) {
        await fetch();
        return true;
      }
      return false;
    } catch {
      return false;
    } finally {
      setSaving(false);
    }
  }, [fetch]);

  const remove = useCallback(async (id: string) => {
    await api.delete(`/notebook/${id}`);
    await fetch();
  }, [fetch]);

  const addFromWord = useCallback(async (word: string) => {
    if (!word) return false;
    try {
      const res = await api.get('/dictionary/lookup', { params: { word } });
      if (res.data?.success) {
        const d = res.data.data;
        const payload: SavedWordDTO = {
          word: d.dictionary?.word || word,
          phonetic: d.dictionary?.pronunciation || '',
          audioUrl: d.audio?.url || '',
          meanings: [
            {
              partOfSpeech: d.dictionary?.partOfSpeech || 'noun',
              definition: d.dictionary?.definition || '',
              example: d.dictionary?.examples?.[0] || '',
              vi: { definition: d.input?.translation || '', example: '' }
            }
          ],
          source: 'dictionary',
          cefrLevel: d.dictionary?.cefrLevel || 'A1'
        };
        return await save(payload);
      }
      return false;
    } catch {
      return false;
    }
  }, [save]);

  return (
    <NotebookContext.Provider value={{ isOpen, open, close, saving, items, fetch, save, remove, addFromWord }}>
      {children}
    </NotebookContext.Provider>
  );
};

export const useNotebook = () => {
  const ctx = useContext(NotebookContext);
  if (!ctx) throw new Error('useNotebook must be used within NotebookProvider');
  return ctx;
};


