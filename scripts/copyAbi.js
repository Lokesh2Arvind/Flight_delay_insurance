// scripts/copyAbi.js
import fs from "fs";
import path from "path";
import { fileURLToPath } from "url";
const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
// 1. Define where Hardhat emits artifacts
const artifactsDir = path.join(__dirname, "../artifacts/contracts");

// 2. Define your React app’s ABI destination
const abiDestDir = path.join(__dirname, "../flight-delay-dapp/src/abi");

// 3. Ensure the destination folder exists
if (!fs.existsSync(abiDestDir)) {
  fs.mkdirSync(abiDestDir, { recursive: true });
}

// 4. List all contract ABIs you want to copy
const contracts = [
  "Policy_contract.sol/Policy_contract.json",
  "ReactiveFlightContract.sol/ReactiveFlightContract.json",
  "MockSubscriptionService.sol/MockSubscriptionService.json",
];

// 5. Copy each ABI file
for (const c of contracts) {
  const src = path.join(artifactsDir, c);
  const dest = path.join(abiDestDir, path.basename(c));
  fs.copyFileSync(src, dest);
  console.log(`ABI copied: ${path.basename(c)}`);
}
