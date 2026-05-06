const assert = require("assert");
const tokenController = require("../controllers/tokenController");
const { Nft, sequelize } = require("../models");

const callNftAnalytics = async () => {
  const req = {};

  return new Promise((resolve, reject) => {
    const res = {
      status(statusCode) {
        this.statusCode = statusCode;
        return this;
      },
      json(payload) {
        resolve({ statusCode: this.statusCode, payload });
      },
    };

    tokenController.nftAnalytics(req, res).catch(reject);
  });
};

const testCases = [
  {
    name: "returns zero counts for an empty NFT table",
    run: async () => {
      await Nft.sync({ force: true });
      const emptyResult = await callNftAnalytics();
      assert.strictEqual(emptyResult.statusCode, 200);
      assert.strictEqual(emptyResult.payload.error, false);
      assert.strictEqual(emptyResult.payload.data.totalNFTs, 0);
      assert.deepStrictEqual(emptyResult.payload.data.walletAddresses, []);
    },
  },
  {
    name: "filters invalid wallets and deduplicates normalized addresses",
    run: async () => {
      await Nft.sync({ force: true });
      await Nft.bulkCreate([
        { name: "NFT-1", wallet_address: "0x742d35Cc6634C0532925a3b844Bc454e4438f44e" },
        { name: "NFT-2", wallet_address: " 0x742d35cc6634c0532925a3b844bc454e4438f44e " },
        { name: "NFT-3", wallet_address: "invalid-address" },
        { name: "NFT-4", wallet_address: "" },
        { name: "NFT-4b", wallet_address: "   " },
        { name: "NFT-5", wallet_address: null },
        { name: "NFT-6", wallet_address: "0x8ba1f109551bD432803012645Ac136ddd64DBA72" },
      ]);

      const mixedResult = await callNftAnalytics();
      assert.strictEqual(mixedResult.statusCode, 200);
      assert.strictEqual(mixedResult.payload.error, false);
      assert.strictEqual(mixedResult.payload.data.totalNFTs, 7);
      assert.deepStrictEqual(mixedResult.payload.data.walletAddresses, [
        "0x742d35cc6634c0532925a3b844bc454e4438f44e",
        "0x8ba1f109551bd432803012645ac136ddd64dba72",
      ]);
    },
  },
  {
    name: "returns 500 with error payload when analytics query fails",
    run: async () => {
      await Nft.sync({ force: true });
      const originalFindAll = Nft.findAll;

      Nft.findAll = async () => {
        throw new Error("Simulated analytics failure");
      };

      try {
        const failedResult = await callNftAnalytics();
        assert.strictEqual(failedResult.statusCode, 500);
        assert.strictEqual(failedResult.payload.error, true);
        assert.strictEqual(failedResult.payload.message, "Simulated analytics failure");
      } finally {
        Nft.findAll = originalFindAll;
      }
    },
  },
];

const run = async () => {
  const originalLogging = sequelize.options.logging;
  sequelize.options.logging = false;
  let passed = 0;
  const failed = [];

  try {
    for (const testCase of testCases) {
      try {
        await testCase.run();
        passed += 1;
        console.log(`PASS: ${testCase.name}`);
      } catch (error) {
        failed.push({ name: testCase.name, error });
        console.error(`FAIL: ${testCase.name}`);
        console.error(error);
      }
    }

    const total = testCases.length;
    const failedCount = failed.length;
    console.log(`\nSummary: ${passed}/${total} passed, ${failedCount} failed`);

    if (failedCount > 0) {
      process.exit(1);
    }
  } finally {
    sequelize.options.logging = originalLogging;
    await sequelize.close();
  }
};

run().catch((error) => {
  console.error("nftAnalytics test runner failed unexpectedly");
  console.error(error);
  process.exit(1);
});
