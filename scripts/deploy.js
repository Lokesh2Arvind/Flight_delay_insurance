import { network} from "hardhat";
import fs from "fs";
import path from "path";
import { fileURLToPath } from "url";
import "./copyAbi.js";
const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
async function main() {
    const {ethers} = await network.connect();
    const [deployer] = await ethers.getSigners();
    console.log("Deploying with account:", deployer.address);

    // 1. Deploy Policy_contract
    const PolicyFactory = await ethers.getContractFactory("Policy_contract");
    const policy = await PolicyFactory.deploy();
    await policy.waitForDeployment();
    const policyAddress = await policy.getAddress();
    console.log("Policy contract deployed to:", policyAddress);

    // 2. Deploy ReactiveFlightContract
    const ReactiveFactory = await ethers.getContractFactory("ReactiveFlightContract");
    const reactive = await ReactiveFactory.deploy(policyAddress);
    await reactive.waitForDeployment();
    const reactiveAddress = await reactive.getAddress();
    console.log("Reactive Flight contract deployed to:", reactiveAddress);
    await policy.setReactiveContract(reactiveAddress);
    // 3. Deploy MockSubscriptionService
    const MockFactory = await ethers.getContractFactory("MockSubscriptionService");
    const mock = await MockFactory.deploy(reactiveAddress);
    await mock.waitForDeployment();
    const mockAddress = await mock.getAddress();
    console.log("Mock service deployed to:", mockAddress);

    await reactive.setSubscriptionService(mockAddress);

    // 4. Write addresses.json into frontend src
    const frontendSrc = path.join(__dirname, "../flight-delay-dapp/src");
    const addresses = {
        policy: policyAddress,
        reactive: reactiveAddress,
        mock: mockAddress,
        network: network.name,
        timestamp: new Date().toISOString()
    };
    fs.writeFileSync(
        path.join(frontendSrc, "addresses.json"),
        JSON.stringify(addresses, null, 2)
    );

    // 5. Write .env for React app
    const reactRoot = path.join(__dirname, "../flight-delay-dapp");
    const env = `REACT_APP_RPC_URL=http://localhost:8545
REACT_APP_POLICY_ADDRESS=${policyAddress}
REACT_APP_REACTIVE_ADDRESS=${reactiveAddress}
REACT_APP_MOCK_ADDRESS=${mockAddress}`;
    fs.writeFileSync(path.join(reactRoot, ".env"), env);

    console.log("Deployed and frontend config updated.");
}

main()
  .catch(err => {
    console.error(err);
    process.exit(1);
  });