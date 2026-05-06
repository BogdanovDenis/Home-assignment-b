import React, { createContext, useContext } from 'react';
import { useMetaMaskConnection } from '../hooks/useMetaMaskConnection';

const MetaMaskWalletContext = createContext(null);

export function MetaMaskWalletProvider({ children }) {
  const value = useMetaMaskConnection();
  return <MetaMaskWalletContext.Provider value={value}>{children}</MetaMaskWalletContext.Provider>;
}

export function useMetaMaskWallet() {
  const ctx = useContext(MetaMaskWalletContext);
  if (ctx == null) {
    throw new Error('useMetaMaskWallet must be used within MetaMaskWalletProvider');
  }
  return ctx;
}
