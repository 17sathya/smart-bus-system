import { createContext, useContext } from 'react';

export const BusContext = createContext({
  buses: [],
  notifications: [],
  connected: false,
});

export const useBus = () => useContext(BusContext);
