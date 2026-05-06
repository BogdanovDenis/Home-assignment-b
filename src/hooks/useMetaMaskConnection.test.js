import React from 'react';
import { render, screen, waitFor, fireEvent, cleanup, act } from '@testing-library/react';
import { useMetaMaskConnection, NEUTRAL_WALLET_HINT, getMetaMaskProvider } from './useMetaMaskConnection';

class MockEthereumProvider {
  constructor() {
    this.isMetaMask = true;
    this.listeners = {};
    this.accounts = [];
    this.chainId = '0x1';
    this.shouldRejectRequest = false;
    this.rejectionError = { code: 4001, message: 'User rejected request' };
  }

  request = jest.fn(async ({ method }) => {
    if (this.shouldRejectRequest && method === 'eth_requestAccounts') {
      throw this.rejectionError;
    }

    if (method === 'eth_accounts' || method === 'eth_requestAccounts') {
      return this.accounts;
    }
    if (method === 'eth_chainId') {
      return this.chainId;
    }

    return null;
  });

  on = jest.fn((eventName, handler) => {
    this.listeners[eventName] = handler;
  });

  removeListener = jest.fn((eventName, handler) => {
    if (this.listeners[eventName] === handler) {
      delete this.listeners[eventName];
    }
  });

  emit(eventName, payload) {
    if (this.listeners[eventName]) {
      this.listeners[eventName](payload);
    }
  }
}

const getStatusMessage = (walletState) => {
  if (!walletState.hasProvider) {
    return walletState.error || NEUTRAL_WALLET_HINT;
  }
  if (walletState.connected && walletState.account) {
    return `Connected wallet: ${walletState.account.substring(0, 9)}...${walletState.account.slice(-5)}`;
  }
  if (walletState.error) {
    return walletState.error;
  }
  return NEUTRAL_WALLET_HINT;
};

const TestHarness = () => {
  const { walletState, isConnecting, connectMetaMask, disconnectMetaMask } = useMetaMaskConnection();

  return (
    <div>
      <div data-testid="hasProvider">{String(walletState.hasProvider)}</div>
      <div data-testid="connected">{String(walletState.connected)}</div>
      <div data-testid="account">{walletState.account}</div>
      <div data-testid="chainId">{walletState.chainId}</div>
      <div data-testid="error">{walletState.error}</div>
      <div data-testid="isConnecting">{String(isConnecting)}</div>
      <div data-testid="statusMessage">{getStatusMessage(walletState)}</div>
      <button onClick={connectMetaMask}>connect</button>
      <button onClick={disconnectMetaMask}>disconnect</button>
    </div>
  );
};

const CONNECTED_WALLET_KEY = 'connected-wallet-state';
const USER_DISCONNECTED_WALLET_KEY = 'user-disconnected-wallet';

describe('useMetaMaskConnection', () => {
  afterEach(() => {
    cleanup();
    localStorage.clear();
    delete window.ethereum;
    jest.clearAllMocks();
  });

  it('shows install message only after connect attempt when provider is missing', async () => {
    render(<TestHarness />);

    await waitFor(() => {
      expect(screen.getByTestId('hasProvider').textContent).toBe('false');
    });
    expect(screen.getByTestId('statusMessage').textContent).toBe(NEUTRAL_WALLET_HINT);
    expect(screen.getByTestId('error').textContent).toBe('');

    fireEvent.click(screen.getByText('connect'));

    await waitFor(() => {
      expect(screen.getByTestId('statusMessage').textContent).toBe('MetaMask extension is not installed.');
    });
    expect(screen.getByTestId('error').textContent).toBe('MetaMask extension is not installed.');
  });

  it('connects successfully and persists account state', async () => {
    const provider = new MockEthereumProvider();
    provider.accounts = ['0x742d35Cc6634C0532925a3b844Bc454e4438f44e'];
    provider.chainId = '0x89';
    window.ethereum = provider;

    render(<TestHarness />);

    fireEvent.click(screen.getByText('connect'));

    await waitFor(() => {
      expect(screen.getByTestId('connected').textContent).toBe('true');
    });
    expect(screen.getByTestId('account').textContent).toBe('0x742d35Cc6634C0532925a3b844Bc454e4438f44e');
    expect(screen.getByTestId('chainId').textContent).toBe('0x89');

    const savedState = JSON.parse(localStorage.getItem(CONNECTED_WALLET_KEY));
    expect(savedState).toEqual({
      connected: true,
      account: '0x742d35Cc6634C0532925a3b844Bc454e4438f44e',
      chainId: '0x89',
    });
  });

  it('handles rejected connection request', async () => {
    const provider = new MockEthereumProvider();
    provider.shouldRejectRequest = true;
    window.ethereum = provider;

    render(<TestHarness />);

    await waitFor(() => {
      expect(screen.getByTestId('hasProvider').textContent).toBe('true');
    });

    fireEvent.click(screen.getByText('connect'));

    await waitFor(() => {
      expect(screen.getByTestId('error').textContent).toBe('Wallet connection request was rejected.');
    });
    expect(screen.getByTestId('connected').textContent).toBe('false');
  });

  it('shows actionable message when connection request is already pending', async () => {
    const provider = new MockEthereumProvider();
    provider.shouldRejectRequest = true;
    provider.rejectionError = { code: -32002, message: 'Request already pending' };
    window.ethereum = provider;

    render(<TestHarness />);

    await waitFor(() => {
      expect(screen.getByTestId('hasProvider').textContent).toBe('true');
    });

    fireEvent.click(screen.getByText('connect'));

    await waitFor(() => {
      expect(screen.getByTestId('error').textContent).toBe(
        'A MetaMask connection request is already open. Please complete it in MetaMask first.'
      );
    });
    expect(screen.getByTestId('connected').textContent).toBe('false');
  });

  it('rejects invalid wallet address returned by provider', async () => {
    const provider = new MockEthereumProvider();
    provider.accounts = ['not-an-eth-address'];
    window.ethereum = provider;

    render(<TestHarness />);
    fireEvent.click(screen.getByText('connect'));

    await waitFor(() => {
      expect(screen.getByTestId('error').textContent).toBe('MetaMask returned invalid wallet address.');
    });
    expect(screen.getByTestId('connected').textContent).toBe('false');
  });

  it('updates state on account and network changes', async () => {
    const provider = new MockEthereumProvider();
    provider.accounts = ['0x742d35Cc6634C0532925a3b844Bc454e4438f44e'];
    window.ethereum = provider;

    render(<TestHarness />);

    await waitFor(() => {
      expect(provider.on).toHaveBeenCalledWith('accountsChanged', expect.any(Function));
      expect(provider.on).toHaveBeenCalledWith('chainChanged', expect.any(Function));
    });

    act(() => {
      provider.emit('accountsChanged', ['0x8ba1f109551bD432803012645Ac136ddd64DBA72']);
    });
    await waitFor(() => {
      expect(screen.getByTestId('account').textContent).toBe('0x8ba1f109551bD432803012645Ac136ddd64DBA72');
    });

    act(() => {
      provider.emit('chainChanged', '0xa4b1');
    });
    await waitFor(() => {
      expect(screen.getByTestId('chainId').textContent).toBe('0xa4b1');
    });
  });

  it('disconnects and clears persisted state', async () => {
    const provider = new MockEthereumProvider();
    provider.accounts = ['0x742d35Cc6634C0532925a3b844Bc454e4438f44e'];
    window.ethereum = provider;

    render(<TestHarness />);
    fireEvent.click(screen.getByText('connect'));

    await waitFor(() => {
      expect(screen.getByTestId('connected').textContent).toBe('true');
    });

    fireEvent.click(screen.getByText('disconnect'));

    await waitFor(() => {
      expect(screen.getByTestId('connected').textContent).toBe('false');
    });
    expect(screen.getByTestId('error').textContent).toBe('');
    expect(localStorage.getItem(CONNECTED_WALLET_KEY)).toBeNull();
    expect(localStorage.getItem(USER_DISCONNECTED_WALLET_KEY)).toBe('true');
  });

  it('restores connection state across remounts', async () => {
    const provider = new MockEthereumProvider();
    provider.accounts = ['0x742d35Cc6634C0532925a3b844Bc454e4438f44e'];
    provider.chainId = '0x89';
    window.ethereum = provider;

    const initialRender = render(<TestHarness />);
    fireEvent.click(screen.getByText('connect'));

    await waitFor(() => {
      expect(screen.getByTestId('connected').textContent).toBe('true');
    });
    initialRender.unmount();

    render(<TestHarness />);
    await waitFor(() => {
      expect(screen.getByTestId('connected').textContent).toBe('true');
    });
    expect(screen.getByTestId('account').textContent).toBe('0x742d35Cc6634C0532925a3b844Bc454e4438f44e');
    expect(screen.getByTestId('chainId').textContent).toBe('0x89');
  });

  it('clears connection when accountsChanged emits empty accounts', async () => {
    const provider = new MockEthereumProvider();
    provider.accounts = ['0x742d35Cc6634C0532925a3b844Bc454e4438f44e'];
    window.ethereum = provider;

    render(<TestHarness />);
    fireEvent.click(screen.getByText('connect'));

    await waitFor(() => {
      expect(screen.getByTestId('connected').textContent).toBe('true');
    });

    act(() => {
      provider.emit('accountsChanged', []);
    });

    await waitFor(() => {
      expect(screen.getByTestId('connected').textContent).toBe('false');
    });
    expect(screen.getByTestId('account').textContent).toBe('');

    const savedState = JSON.parse(localStorage.getItem(CONNECTED_WALLET_KEY));
    expect(savedState.connected).toBe(false);
    expect(savedState.account).toBe('');
  });

  it('removes malformed persisted state during initialization', async () => {
    localStorage.setItem(CONNECTED_WALLET_KEY, '{bad-json');
    render(<TestHarness />);

    await waitFor(() => {
      expect(localStorage.getItem(CONNECTED_WALLET_KEY)).toBeNull();
    });
  });

  it('connects successfully when provider appears after initial mount', async () => {
    render(<TestHarness />);

    await waitFor(() => {
      expect(screen.getByTestId('hasProvider').textContent).toBe('false');
    });

    const provider = new MockEthereumProvider();
    provider.accounts = ['0x742d35Cc6634C0532925a3b844Bc454e4438f44e'];
    window.ethereum = provider;

    fireEvent.click(screen.getByText('connect'));

    await waitFor(() => {
      expect(screen.getByTestId('connected').textContent).toBe('true');
    });
    expect(screen.getByTestId('hasProvider').textContent).toBe('true');
  });

  it('handles rapid connect clicks without sending duplicate requests', async () => {
    const provider = new MockEthereumProvider();
    window.ethereum = provider;

    let resolveRequestAccounts;
    provider.request = jest.fn(({ method }) => {
      if (method === 'eth_requestAccounts') {
        return new Promise((resolve) => {
          resolveRequestAccounts = resolve;
        });
      }
      if (method === 'eth_accounts') {
        return Promise.resolve([]);
      }
      if (method === 'eth_chainId') {
        return Promise.resolve(provider.chainId);
      }
      return Promise.resolve(null);
    });

    render(<TestHarness />);
    const connectButton = screen.getByText('connect');

    fireEvent.click(connectButton);
    fireEvent.click(connectButton);

    const requestAccountCallsBeforeResolve = provider.request.mock.calls.filter(
      ([arg]) => arg?.method === 'eth_requestAccounts'
    );
    expect(requestAccountCallsBeforeResolve).toHaveLength(1);

    await act(async () => {
      resolveRequestAccounts(['0x742d35Cc6634C0532925a3b844Bc454e4438f44e']);
    });

    await waitFor(() => {
      expect(screen.getByTestId('connected').textContent).toBe('true');
    });
  });
});

describe('getMetaMaskProvider', () => {
  afterEach(() => {
    delete window.ethereum;
  });

  it('prefers provider marked as MetaMask when multiple providers exist', () => {
    const nonMetaMask = { isMetaMask: false };
    const metaMaskProvider = { isMetaMask: true };

    window.ethereum = {
      providers: [nonMetaMask, metaMaskProvider],
    };

    expect(getMetaMaskProvider()).toBe(metaMaskProvider);
  });

  it('returns null when ethereum exists but no MetaMask provider is present', () => {
    window.ethereum = { providers: [{ isMetaMask: false }] };
    expect(getMetaMaskProvider()).toBeNull();
  });
});
