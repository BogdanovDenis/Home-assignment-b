import React, { useCallback } from 'react';
import YooTribeIcon from '../../assets/img/yootribe-wallet-figure.png';
import MetaMaskLogo from '../../assets/img/metamask-logo.png';
import { WalletConnectIcon } from '../../assets/icons';

const WalletSelector = ({
  walletState,
  isConnecting,
  connectMetaMask,
  disconnectMetaMask,
  dismissWalletNotification,
}) => {
  const handleMetaMaskConnectClick = useCallback(
    (event) => {
      event.preventDefault();
      event.stopPropagation();
      connectMetaMask();
    },
    [connectMetaMask]
  );

  const handleMetaMaskDisconnectClick = useCallback(
    (event) => {
      event.preventDefault();
      event.stopPropagation();
      disconnectMetaMask();
    },
    [disconnectMetaMask]
  );

  return (
    <div className="wallet-select-wrapper">
      <div className={'wallet-select-inner'}>
        <h2>Select a wallet</h2>
        <p>Select a wallet in order to acquire your NFT</p>
        <div className={'selector-wrapper'}>
          <div className={'single-select'} onClick={dismissWalletNotification} role="presentation">
            <div className={'select-content'}>
              <img src={YooTribeIcon} alt={'yootribe-figure'} />
              <h3>Welcome to Yootribe wallet</h3>
              <p>Enter a collaborative journey with access to all upcoming perks and privileges!</p>
              <button>Click here</button>
            </div>
          </div>
          <div className={'single-select'} onClick={dismissWalletNotification} role="presentation">
            <div className={'select-content'}>
              <WalletConnectIcon />
            </div>
          </div>
          <div className={'single-select metamask-select-slot'}>
            <div className={'select-content'}>
              <button
                type="button"
                className={'metamask-connect-trigger'}
                onClick={handleMetaMaskConnectClick}
                disabled={isConnecting}
                aria-label={
                  walletState.connected
                    ? 'MetaMask is connected. Click to open the connection prompt again.'
                    : 'Connect with MetaMask'
                }
              >
                <span className={'metamask-connect-logo-wrap'}>
                  <img src={MetaMaskLogo} alt="" className="metamask-connect-logo" aria-hidden />
                </span>
              </button>
              <div className="metamask-tile-action-row">
                <button
                  type="button"
                  className="metamask-disconnect-inline"
                  onClick={walletState.connected ? handleMetaMaskDisconnectClick : handleMetaMaskConnectClick}
                  disabled={isConnecting}
                >
                  {walletState.connected ? 'Disconnect' : 'Connect'}
                </button>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default WalletSelector;
