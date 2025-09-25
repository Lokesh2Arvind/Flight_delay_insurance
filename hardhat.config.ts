import type { HardhatUserConfig } from "hardhat/config";

import hardhatToolboxMochaEthersPlugin from "@nomicfoundation/hardhat-toolbox-mocha-ethers";
import { configVariable } from "hardhat/config";

const config: HardhatUserConfig = {
  plugins: [hardhatToolboxMochaEthersPlugin],
  solidity: {
    profiles: {
      default: {
        version: "0.8.28",
      },
      production: {
        version: "0.8.28",
        settings: {
          optimizer: {
            enabled: true,
            runs: 200,
          },
        },
      },
    },
  },
  networks: {
    hardhatMainnet: {
      type: "edr-simulated",
      chainType: "l1",
    },
    hardhatOp: {
      type: "edr-simulated",
      chainType: "op",
    },
    localhost: {
      type: "http",                          // conforming with accepted types
      chainType: "l1",
      url: "http://127.0.0.1:8545",
      chainId: 31337,
    },
    hardhat: {
      type: "edr-simulated",                 // simulate an EDR chain if suitable
      chainType: "l1",
      chainId: 31337,
    },
    // Sepolia testnet for main contracts
    sepolia: {
      type: "http",
      url: `https://eth-sepolia.g.alchemy.com/v2/${process.env.ALCHEMY_API_KEY}`,
      accounts: [process.env.PRIVATE_KEY ?? ""],
      chainId: 11155111
    },
    // Reactive Lasna testnet for reactive contracts
    reactive: {
      type: "http",
      url: "https://lasna-rpc.rnk.dev/",
      accounts: [process.env.PRIVATE_KEY ?? ""] ,
      chainId: 5318007
    }
  },
};

export default config;
