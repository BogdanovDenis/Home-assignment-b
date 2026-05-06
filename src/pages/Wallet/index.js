import React, { useEffect, useCallback, useContext, useState } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { getInitialNft } from '../../store/nftSlice';
import { getInitialCampaigns } from '../../store/campaignSlice';
import { ToastContext } from '../../context/ToastContext';

// Compionents
import WalletSidebar from '../../components/Wallet/Sidebar';
import UserAccount from '../../components/Wallet/UserAccount';
import UserPassword from '../../components/Wallet/Password';
import WalletNftsTab from '../../components/Wallet/WalletNftsTab';
import WalletCampaignsTab from '../../components/Wallet/WalletCampaignsTab';
import WalletFriendsTab from '../../components/Wallet/WalletFriendsTab';
// HELPER
import { useCurrentEthPrice } from '../../hooks/GetEthPrice';

import ExportWallet from '../../components/Wallet/ExportWallet';
import { Loading } from '../../components/Wallet/Loading';
import { useLocation } from 'react-router-dom';
import { MetaMaskWalletProvider, useMetaMaskWallet } from '../../context/MetaMaskWalletContext';
import WalletSelector from '../../components/Wallet/WalletSelector';

const WalletPageContent = () => {
  const dispatch = useDispatch();
  const { handleToast } = useContext(ToastContext);
  const { state } = useLocation();

  // Reducers
  const userData = useSelector((state) => state.auth.value.user);
  const nfts = useSelector((state) => state.nft.nfts);
  const campaigns = useSelector((state) => state.campaigns.draft);

  const currentETHPrice = useCurrentEthPrice()?.MATIC?.USD;

  // State
  const [currentTab, setCurrentTab] = useState('nfts');
  const [isNavigation, setIsNavigation] = useState('');
  const [activeSearch, setActiveSearch] = useState(false);
  const [searchInput, setSearchInput] = useState('');
  const [searched, setSearched] = useState(false);
  const [loading, setLoading] = React.useState(0.7);
  const { walletState, isConnecting, connectMetaMask, disconnectMetaMask, dismissWalletNotification } =
    useMetaMaskWallet();

  useEffect(() => {
    if (currentTab !== 'create' || isNavigation !== '') {
      dismissWalletNotification();
    }
  }, [currentTab, isNavigation, dismissWalletNotification]);

  useEffect(() => {
    if (walletState.error) {
      handleToast(walletState.error, 'error');
    }
  }, [walletState, handleToast]);

  React.useEffect(() => {
    const loadingInterval = setInterval(() => {
      if (loading * 1 > 0) {
        setLoading(parseFloat(loading - 0.2).toFixed(1));
      }
    }, 300);

    return () => {
      clearInterval(loadingInterval);
    };
  }, [loading]);

  useEffect(() => {
    dispatch(getInitialNft({}));
  }, [dispatch]);

  const handleSearchEnter = useCallback(
    (event) => {
      const { key } = event;
      if (key === 'Enter' && activeSearch && searchInput !== '') {
        dispatch(getInitialCampaigns({ name: searchInput }));
        setSearched(true);
      }
    },
    [activeSearch, searchInput, dispatch]
  );

  const handleSearchReset = useCallback(() => {
    dispatch(getInitialCampaigns({}));
    setSearchInput('');
    setSearched(false);
  }, [dispatch]);

  const handleSearchSubmit = useCallback(() => {
    dispatch(getInitialCampaigns({ name: searchInput }));
    setSearched(true);
  }, [dispatch, searchInput]);

  useEffect(() => {
    window.addEventListener('keydown', handleSearchEnter);
    return () => {
      window.removeEventListener('keydown', handleSearchEnter);
    };
  }, [handleSearchEnter]);

  return (
    <main className="main">
      <div className="main-wapr">
                <div className={'wallet-dash-wrapper'}>
          <div className="wallet-tabs-content">
            <Loading loading={loading} token={userData?.wallet_address} />

            {loading * 1 <= 0 && (
              <>
                {currentTab === 'create' && isNavigation === '' && (
                  <WalletSelector
                    walletState={walletState}
                    isConnecting={isConnecting}
                    connectMetaMask={connectMetaMask}
                    disconnectMetaMask={disconnectMetaMask}
                    dismissWalletNotification={dismissWalletNotification}
                  />
                )}
                {currentTab === 'nfts' && isNavigation === '' && (
                  <WalletNftsTab nfts={nfts} campaigns={campaigns} firstLogin={state?.firstLogin} />
                )}
                {currentTab === 'campaigns' && isNavigation === '' && (
                  <WalletCampaignsTab
                    campaigns={campaigns}
                    searched={searched}
                    searchInput={searchInput}
                    activeSearch={activeSearch}
                    setActiveSearch={setActiveSearch}
                    setSearchInput={setSearchInput}
                    onResetSearch={handleSearchReset}
                    onSearch={handleSearchSubmit}
                    nfts={nfts}
                    currentETHPrice={currentETHPrice}
                  />
                )}
                {currentTab === 'friends' && isNavigation === '' && (
                  <WalletFriendsTab />
                )}
                {isNavigation === 'account' && <UserAccount />}
                {isNavigation === 'password' && <UserPassword />}
                {isNavigation === 'export-wallet' && <ExportWallet />}
              </>
            )}
          </div>

          <WalletSidebar
            setIsNavigation={setIsNavigation}
            isNavigation={isNavigation}
            setCurrentTab={setCurrentTab}
            currentTab={currentTab}
          />
        </div>
      </div>
    </main>
  );
};

const WalletPage = () => (
  <MetaMaskWalletProvider>
    <WalletPageContent />
  </MetaMaskWalletProvider>
);

export default WalletPage;
