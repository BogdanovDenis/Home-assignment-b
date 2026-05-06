const { isAddress } = require("ethers/lib/utils");
const { Sequelize, Op } = require("sequelize");
const { Nft } = require("../models");

const NORMALIZED_WALLET_EXPRESSION = Sequelize.fn(
  "LOWER",
  Sequelize.fn("TRIM", Sequelize.col("wallet_address"))
);

const getWalletAddresses = (rows) =>
  rows
    .map((row) => (row && typeof row.wallet_address === "string" ? row.wallet_address : ""))
    .filter((wallet) => wallet && isAddress(wallet));

const fetchNftAnalytics = async () => {
  const [walletRows, totalNFTs] = await Promise.all([
    Nft.findAll({
      attributes: [[NORMALIZED_WALLET_EXPRESSION, "wallet_address"]],
      where: {
        [Op.and]: [
          { wallet_address: { [Op.ne]: null } },
          Sequelize.where(Sequelize.fn("TRIM", Sequelize.col("wallet_address")), {
            [Op.ne]: "",
          }),
        ],
      },
      group: [NORMALIZED_WALLET_EXPRESSION],
      raw: true,
    }),
    Nft.count(),
  ]);

  return {
    totalNFTs,
    walletAddresses: getWalletAddresses(walletRows),
  };
};

module.exports = {
  fetchNftAnalytics,
};
