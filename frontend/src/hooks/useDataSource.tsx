import { create } from 'zustand';
import { persist } from 'zustand/middleware';

interface DataSourceStore {
  useMockData: boolean;
  toggleDataSource: () => void;
  setUseMockData: (value: boolean) => void;
}

export const useDataSource = create<DataSourceStore>()(
  persist(
    (set) => ({
      useMockData: true,
      toggleDataSource: () => set((state) => ({ useMockData: !state.useMockData })),
      setUseMockData: (value) => set({ useMockData: value }),
    }),
    {
      name: 'data-source-storage',
    }
  )
);
