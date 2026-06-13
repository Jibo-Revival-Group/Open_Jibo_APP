import {createContext, useContext} from 'react';
import {AccountInfo} from '../api/jiboApi';

export type AppContextValue = {
  account: AccountInfo;
  serverUrl: string;
  onSignOut: () => void;
  onAddJibo: () => void;
};

export const AppContext = createContext<AppContextValue | null>(null);

export function useApp(): AppContextValue {
  const ctx = useContext(AppContext);
  if (!ctx) throw new Error('useApp must be used inside AppContext.Provider');
  return ctx;
}
