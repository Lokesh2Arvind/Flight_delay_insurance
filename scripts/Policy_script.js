import { network } from "hardhat";
import fs from "fs";
import path from "path";

async function main() {
  // 1. Load addresses from JSON
  const {ethers} = await network.connect();
  const addrPath = path.join(__dirname, "../flight-delay-dapp/src/addresses.json");
  const { policy: policyAddress, reactive: reactiveAddress } = JSON.parse(fs.readFileSync(addrPath, "utf8"));

  // 2. Connect to contracts
  const [signer] = await ethers.getSigners();
  console.log("Using account:", signer.address);

  const policyABI = JSON.parse(fs.readFileSync(path.join(__dirname, "../flight-delay-dapp/src/abi/Policy_contract.json"), "utf8"));
  const reactiveABI = JSON.parse(fs.readFileSync(path.join(__dirname, "../flight-delay-dapp/src/abi/ReactiveFlightContract.json"), "utf8"));

  const policyContract = new ethers.Contract(policyAddress, policyABI, signer);
  const reactiveContract = new ethers.Contract(reactiveAddress, reactiveABI, signer);

  // 3. Helper: buyPolicy
  async function buyPolicy(flightNumber, departureTime, payoutAmount) {
    console.log(`Buying policy for ${flightNumber}...`);
    const tx = await policyContract.purchasePolicy(
      flightNumber,
      departureTime,
      payoutAmount,
      { value: ethers.parseEther("0.01") }
    );
    await tx.wait();
    console.log("Policy purchased; tx:", tx.hash);
  }

  // 4. Helper: checkPolicyStatus
  async function checkPolicyStatus(flightNumber, user) {
    const exists = await policyContract.policyExists(flightNumber, user);
    const active = await policyContract.isPolicyActive(flightNumber, user);
    console.log(`Exists: ${exists}, Active: ${active}`);
  }

  // 5. Helper: listenForEvents
  function listenForEvents() {
    reactiveContract.on("Callback", (chainId, target, gasLimit, payload, event) => {
      console.log("Callback:", { chainId, target, gasLimit, payload, tx: event.transactionHash });
    });
    policyContract.on("PolicyPurchased", (user, policyId, event) => {
      console.log("PolicyPurchased:", { user, policyId: policyId.toString(), tx: event.transactionHash });
    });
  }

  // 6. Demo usage
  await buyPolicy("AI202", Math.floor(Date.now()/1000) + 86400, ethers.parseEther("1.0"));
  await checkPolicyStatus("AI202", signer.address);
  listenForEvents();

  console.log(" Policy script setup complete; listening for events.");
  process.stdin.resume();
}

main()
  .catch(err => {
    console.error(err);
    process.exit(1);
  });
