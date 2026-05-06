import { useCallback, useEffect, useState } from 'react';
import { isAddress } from 'ethers/lib/utils';

const CONNECTED_WALLET_KEY = 'connected-wallet-state';
const USER_DISCONNECTED_WALLET_KEY = 'user-disconnected-wallet';

/** Shown before connect attempt when UI prefers no redundant hint near logo/buttons */
export const NEUTRAL_WALLET_HINT = 'Connect your wallet to test connection scenarios.';

export const META_MASK_CHAIN_LABELS = {
  '0x1': 'Ethereum',
  '0x38': 'BNB Smart Chain',
  '0xa4b1': 'Arbitrum One',
  '0xa': 'Optimism',
  '0x2105': 'Base',
  '0xaa36a7': 'Sepolia',
  '0x89': 'Polygon',
  '0x13881': 'Polygon Mumbai',
};

export const getMetaMaskChainLabel = (chainId) => {
  if (!chainId) {
    return '';
  }
  return META_MASK_CHAIN_LABELS[chainId] || 'Unknown network';
};

/** Prefer MetaMask when several wallets share `window.ethereum` (EIP-5749-style multi-provider). */
export const getMetaMaskProvider = () => {
  if (typeof window === 'undefined') {
    return null;
  }
  const { ethereum } = window;
  if (!ethereum) {
    return null;
  }
  if (ethereum.isMetaMask) {
    return ethereum;
  }
  if (Array.isArray(ethereum.providers)) {
    return ethereum.providers.find((p) => p?.isMetaMask) ?? null;
  }
  return null;
};

const hasMetaMaskProvider = () => Boolean(getMetaMaskProvider());

export const useMetaMaskConnection = () => {
  const [walletState, setWalletState] = useState({
    hasProvider: hasMetaMaskProvider(),
    connected: false,
    account: '',
    chainId: '',
    error: '',
  });
  const [isConnecting, setIsConnecting] = useState(false);

  const persistWalletState = useCallback((nextState) => {
    const stateToPersist = {
      connected: nextState.connected,
      account: nextState.account,
      chainId: nextState.chainId,
    };
    localStorage.setItem(CONNECTED_WALLET_KEY, JSON.stringify(stateToPersist));
  }, []);

  const loadConnectedAccount = useCallback(async () => {
    const mm = getMetaMaskProvider();
    if (!mm) {
      setWalletState({
        hasProvider: false,
        connected: false,
        account: '',
        chainId: '',
        error: '',
      });
      return;
    }

    const userDisconnected = localStorage.getItem(USER_DISCONNECTED_WALLET_KEY) === 'true';
    if (userDisconnected) {
      setWalletState({
        hasProvider: true,
        connected: false,
        account: '',
        chainId: '',
        error: '',
      });
      return;
    }

    try {
      const [accounts, chainId] = await Promise.all([
        mm.request({ method: 'eth_accounts' }),
        mm.request({ method: 'eth_chainId' }),
      ]);
      const account = Array.isArray(accounts) && accounts.length > 0 ? accounts[0] : '';
      const isValid = account ? isAddress(account) : false;

      const nextState = {
        hasProvider: true,
        connected: isValid,
        account: isValid ? account : '',
        chainId: chainId || '',
        error: isValid || !account ? '' : 'Connected wallet address is invalid.',
      };

      setWalletState(nextState);
      persistWalletState(nextState);
    } catch (error) {
      setWalletState({
        hasProvider: true,
        connected: false,
        account: '',
        chainId: '',
        error: error?.message || 'Failed to restore wallet connection.',
      });
    }
  }, [persistWalletState]);

  const connectMetaMask = useCallback(async () => {
    if (isConnecting) {
      return;
    }

    const mm = getMetaMaskProvider();
    if (!mm) {
      setWalletState({
        hasProvider: false,
        connected: false,
        account: '',
        chainId: '',
        error: 'MetaMask extension is not installed.',
      });
      return;
    }

    try {
      setIsConnecting(true);
      setWalletState((prev) => ({ ...prev, error: '', hasProvider: true }));
      const accounts = await mm.request({ method: 'eth_requestAccounts' });
      const chainId = await mm.request({ method: 'eth_chainId' });
      const account = Array.isArray(accounts) && accounts.length > 0 ? accounts[0] : '';

      if (!account) {
        throw new Error('No wallet account returned by provider.');
      }
      if (!isAddress(account)) {
        throw new Error('MetaMask returned invalid wallet address.');
      }

      const nextState = {
        hasProvider: true,
        connected: true,
        account,
        chainId: chainId || '',
        error: '',
      };
      localStorage.removeItem(USER_DISCONNECTED_WALLET_KEY);
      setWalletState(nextState);
      persistWalletState(nextState);
    } catch (error) {
      const isRejected = error?.code === 4001;
      const isAlreadyPending = error?.code === -32002;
      setWalletState((prev) => ({
        ...prev,
        hasProvider: hasMetaMaskProvider(),
        connected: false,
        account: '',
        error: isRejected
          ? 'Wallet connection request was rejected.'
          : isAlreadyPending
            ? 'A MetaMask connection request is already open. Please complete it in MetaMask first.'
            : error?.message || 'Wallet connection failed.',
      }));
    } finally {
      setIsConnecting(false);
    }
  }, [isConnecting, persistWalletState]);

  const disconnectMetaMask = useCallback(() => {
    localStorage.removeItem(CONNECTED_WALLET_KEY);
    localStorage.setItem(USER_DISCONNECTED_WALLET_KEY, 'true');
    setWalletState({
      hasProvider: hasMetaMaskProvider(),
      connected: false,
      account: '',
      chainId: '',
      error: '',
    });
  }, []);

  /** Clears transient errors/warnings so the MetaMask banner hides until the next action. */
  const dismissWalletNotification = useCallback(() => {
    setWalletState((prev) => ({ ...prev, error: '' }));
  }, []);

  useEffect(() => {
    const savedStateRaw = localStorage.getItem(CONNECTED_WALLET_KEY);
    if (savedStateRaw) {
      try {
        const savedState = JSON.parse(savedStateRaw);
        setWalletState((prev) => ({
          ...prev,
          connected: Boolean(savedState.connected),
          account: typeof savedState.account === 'string' ? savedState.account : '',
          chainId: typeof savedState.chainId === 'string' ? savedState.chainId : '',
        }));
      } catch (error) {
        localStorage.removeItem(CONNECTED_WALLET_KEY);
      }
    }

    loadConnectedAccount();
  }, [loadConnectedAccount]);

  useEffect(() => {
    const mm = getMetaMaskProvider();
    if (!mm || !mm.on) {
      return undefined;
    }

    const handleAccountsChanged = (accounts) => {
      const account = Array.isArray(accounts) && accounts.length > 0 ? accounts[0] : '';
      const isValid = account ? isAddress(account) : false;

      setWalletState((prev) => {
        const nextState = {
          ...prev,
          hasProvider: true,
          connected: isValid,
          account: isValid ? account : '',
          error: isValid || !account ? '' : 'Connected wallet address is invalid.',
        };
        persistWalletState(nextState);
        return nextState;
      });
    };

    const handleChainChanged = (chainId) => {
      setWalletState((prev) => {
        const nextState = {
          ...prev,
          chainId: chainId || '',
        };
        persistWalletState(nextState);
        return nextState;
      });
    };

    mm.on('accountsChanged', handleAccountsChanged);
    mm.on('chainChanged', handleChainChanged);

    return () => {
      if (mm.removeListener) {
        mm.removeListener('accountsChanged', handleAccountsChanged);
        mm.removeListener('chainChanged', handleChainChanged);
      }
    };
  }, [persistWalletState]);

  return {
    walletState,
    isConnecting,
    connectMetaMask,
    disconnectMetaMask,
    dismissWalletNotification,
  };
};
