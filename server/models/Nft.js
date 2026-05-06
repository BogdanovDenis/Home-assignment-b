module.exports = function (sequelize, Sequalize) {
  const Nft = sequelize.define(
    "Nft",
    {
      name: Sequalize.STRING,
      wallet_address: Sequalize.STRING,
      token_address: Sequalize.STRING,
    },
    {
      timestamps: false,
    }
  );

  Nft.associate = function () {
    // associations can be defined here
  };

  return Nft;
};
