import { createContext, type ReactNode } from 'react';
/** Presentation only; the active career route decides when this surface is mounted. */
export const NoirDevelopment = createContext(false);

/** Only an actually available point exposes the existing allocation sheet here. */
export const NoirPointEntry = createContext<ReactNode>(undefined);
