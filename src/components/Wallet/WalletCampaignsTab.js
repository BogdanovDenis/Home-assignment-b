import React from 'react';
import SingleCampaign from './SingleCampaign';
import { XIconLight } from '../../assets/icons';
import SearchIcon from '../../assets/img/SEARCH.png';

const WalletCampaignsTab = ({
  campaigns,
  searched,
  searchInput,
  activeSearch,
  setActiveSearch,
  setSearchInput,
  onResetSearch,
  onSearch,
  nfts,
  currentETHPrice,
}) => (
  <div className={'wallet-campaigns campaigns-tab'}>
    <div className={'campaigns-search'}>
      <div className={'campaign-number'}>
        <p>
          You have <span>{campaigns.length}</span> campaign(s) in your <span>{searched ? 'search' : 'whitelist'}</span>
        </p>
      </div>
      <div className={'search-bar'}>
        <span>{searched ? searchInput : 'Search other great campaigns'}</span>
        <button onClick={() => setActiveSearch((prev) => !prev)} type={'button'}>
          <img src={SearchIcon} alt={'search'} />
        </button>
      </div>
    </div>
    <div className={`campaign-main-search ${activeSearch ? 'active' : ''}`}>
      <div className={'input-wrapper'}>
        <div className={'clear-input'}>
          <input
            onChange={(e) => setSearchInput(e.target.value)}
            value={searchInput}
            type={'text'}
            placeholder={`Press enter key using 'Press Key' keyword`}
          />
          {searchInput !== '' && (
            <button onClick={onResetSearch}>
              <XIconLight />
            </button>
          )}
        </div>
        <button
          onClick={onSearch}
          className={'action-button'}
        >
          Search
        </button>
      </div>
      <div onClick={() => setActiveSearch((prev) => !prev)} className={'close-icon'}>
        <XIconLight />
      </div>
    </div>
    {campaigns.length > 0 &&
      campaigns.map((item) => (
        <SingleCampaign nfts={nfts} currentETHPrice={currentETHPrice} key={item._id} campaign={item} />
      ))}
    {campaigns.length === 0 && <div className={'no-content-notice'}>You currently do not have any campaigns listed.</div>}
  </div>
);

export default WalletCampaignsTab;
