import { ethers } from "ethers";

export const provider = new ethers.JsonRpcProvider(process.env.REACT_APP_RPC_URL || "http://localhost:8545");

export const policyAddress = process.env.REACT_APP_POLICY_ADDRESS || "";
export const reactiveAddress = process.env.REACT_APP_REACTIVE_ADDRESS || "";
export const mockAddress = process.env.REACT_APP_MOCK_ADDRESS || "";

// Add validation
if (!policyAddress) {
    console.error("REACT_APP_POLICY_ADDRESS not found in environment variables");
}
