const { Token } = require("../models");
const { fetchNftAnalytics } = require("../services/nftAnalyticsService");

module.exports = {
  list(req, res) {
    Token.findAll({})
      .then((tokens) =>
        res.status(201).json({
          error: false,
          data: tokens,
        })
      )
      .catch((error) =>
        res.json({
          error: true,
          message: error,
        })
      );
  },

  add(req, res) {
    const { name, symbol, address } = req.body;

    Token.create({
      name: name,
      symbol: symbol,
      address: address,
    });
  },

  delete(req, res) {
      
    const { address } = req.body;

    console.log(req.body)

    Token.destroy({
      where: {
        address: address,
      },
    })
      .then((status) =>
        res.status(201).json({
          error: false,
          message: "token has been deleted",
        })
      )
      .catch((error) =>
        res.json({
          error: true,
          error: error,
        })
      );
  },

  async nftAnalytics(req, res) {
    try {
      const analytics = await fetchNftAnalytics();

      return res.status(200).json({
        error: false,
        data: analytics,
      });
    } catch (error) {
      return res.status(500).json({
        error: true,
        message: error?.message || "Failed to fetch NFT analytics.",
      });
    }
  },
};
