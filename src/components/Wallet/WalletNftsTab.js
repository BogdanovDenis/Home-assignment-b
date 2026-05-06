import React from 'react';
import SingleNFT from './SingleNFT';

const WalletNftsTab = ({ nfts, campaigns, firstLogin }) => (
  <div className={'wallet-campaigns'}>
    <div className={'campaigns-search'}>
      <div className={'campaign-number'}>
        <p>
          You have <span>{nfts.length}</span> nft(s) in your <span>wallet</span>
        </p>
      </div>
    </div>
    {nfts.length > 0 &&
      nfts.map((item) => (
        <SingleNFT
          campaigns={campaigns}
          key={item._id}
          nft={item}
        />
      ))}
    {firstLogin ? (
      <div className={'no-content-notice'}>Thank you for creating your Yootribe wallet!</div>
    ) : (
      nfts.length === 0 && <div className={'no-content-notice'}>You currently do not have any NFTs listed.</div>
    )}
  </div>
);

export default WalletNftsTab;
