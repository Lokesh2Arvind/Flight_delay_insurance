import React, { useState } from "react";
import { ethers } from "ethers";
import policyAbi from "../abi/Policy_contract.json";
import { policyAddress } from "../config";

const abii = policyAbi.abi;

export default function BuyPolicy({ signer }) {
    const [flight, setFlight] = useState("");
    const [departure, setDeparture] = useState("");
    const [payout, setPayout] = useState("");
    const [isLoading, setIsLoading] = useState(false);
    const [success, setSuccess] = useState(false);
    const [txHash, setTxHash] = useState("");

    console.log("Using signer address:", signer.getAddress());

    async function buy() {
        console.log("Payout is:", payout);
        console.log("Departure is:", departure);
        
        if (!flight || !departure || !payout) {
            alert("Please fill in all fields");
            return;
        }
        const coverageAmount = parseFloat(payout);
        const premium = 0.01;
        const totalRequired = coverageAmount + premium;
        setIsLoading(true);
        setSuccess(false);
        
        try {
            const contract = new ethers.Contract(policyAddress, abii, signer);
            
            // Check signer balance
            const balance = await signer.provider.getBalance(await signer.getAddress());
            console.log("Account balance:", ethers.formatEther(balance), "ETH");
            const requiredAmount = ethers.parseEther(totalRequired.toString());
            if (balance < requiredAmount) {
                throw new Error("Insufficient balance");
            }
            
            // Estimate gas first
            const gasEstimate = await contract.purchasePolicy.estimateGas(
                flight,
                Math.floor(new Date(departure).getTime() / 1000),
                ethers.parseEther(payout),
                { value: requiredAmount }
            );
            
            console.log("Estimated gas:", gasEstimate.toString());
            console.log("Total payment:", totalRequired, "ETH");
            
            const tx = await contract.purchasePolicy(
                flight,
                Math.floor(new Date(departure).getTime() / 1000),
                ethers.parseEther(payout),
                { 
                    value: requiredAmount,
                    gasLimit: gasEstimate + (gasEstimate / 5n)
                }
            );
            
            console.log("Transaction sent:", tx.hash);
            setTxHash(tx.hash);
            
            const receipt = await tx.wait();
            console.log("Transaction confirmed:", receipt);
            
            setSuccess(true);
            setIsLoading(false);
            
            // Clear form after successful purchase
            setTimeout(() => {
                setFlight("");
                setDeparture("");
                setPayout("");
                setSuccess(false);
                setTxHash("");
            }, 10000);
            
        } catch (err) {
            console.error("Full error:", err);
            setIsLoading(false);
            
            let errorMessage = "Purchase failed: ";
            
            if (err.code === 'INSUFFICIENT_FUNDS') {
                errorMessage += "Insufficient funds for transaction + gas";
            } else if (err.code === 'USER_REJECTED') {
                errorMessage += "Transaction rejected by user";
            } else if (err.message.includes("revert")) {
                errorMessage += "Smart contract rejected transaction: " + err.reason;
            } else if (err.message.includes("network")) {
                errorMessage += "Network error - check your connection";
            } else {
                errorMessage += err.message;
            }
            
            alert(errorMessage);
        }
    }

    // Get current date for minimum departure time
    const getCurrentDateTime = () => {
        const now = new Date();
        now.setHours(now.getHours() + 1); // Minimum 1 hour from now
        return now.toISOString().slice(0, 16);
    };

    if (success) {
        return (
            <div className="buy-policy-container">
                <div className="success-card">
                    <div className="success-icon">🎉</div>
                    <h3>Policy Purchased Successfully!</h3>
                    <p>Your flight insurance is now active</p>
                    <div className="transaction-info">
                        <span className="tx-label">Transaction:</span>
                        <span className="tx-hash">{txHash.slice(0, 10)}...{txHash.slice(-6)}</span>
                    </div>
                    <div className="policy-summary">
                        <div className="summary-item">
                            <span>Flight:</span>
                            <span>{flight}</span>
                        </div>
                        <div className="summary-item">
                            <span>Coverage:</span>
                            <span>{payout} ETH</span>
                        </div>
                        <div className="summary-item">
                            <span>Premium:</span>
                            <span>0.01 ETH</span>
                        </div>
                    </div>
                </div>
            </div>
        );
    }

    return (
        <div className="buy-policy-container">
            <div className="buy-policy-card">
                <div className="card-header">
                    <div className="header-icon">✈️</div>
                    <div className="header-content">
                        <h2>Purchase Flight Insurance</h2>
                        <p>Protect your flight with automatic delay compensation</p>
                    </div>
                </div>

                <div className="form-container">
                    <div className="input-group">
                        <label className="input-label">
                            <span className="label-icon">🛫</span>
                            Flight Number
                        </label>
                        <input
                            type="text"
                            className="modern-input"
                            placeholder="e.g., AA123, BA456"
                            value={flight}
                            onChange={(e) => setFlight(e.target.value.toUpperCase())}
                            disabled={isLoading}
                        />
                    </div>

                    <div className="input-group">
                        <label className="input-label">
                            <span className="label-icon">📅</span>
                            Departure Date & Time
                        </label>
                        <input
                            type="datetime-local"
                            className="modern-input"
                            value={departure}
                            min={getCurrentDateTime()}
                            onChange={(e) => setDeparture(e.target.value)}
                            disabled={isLoading}
                        />
                    </div>

                    <div className="input-group">
                        <label className="input-label">
                            <span className="label-icon">💰</span>
                            Payout Amount (ETH)
                        </label>
                        <input
                            type="number"
                            className="modern-input"
                            placeholder="e.g., 0.1"
                            step="0.01"
                            min="0.01"
                            max="10"
                            value={payout}
                            onChange={(e) => setPayout(e.target.value)}
                            disabled={isLoading}
                        />
                        <span className="input-helper">Amount you'll receive if flight is delayed</span>
                    </div>

                    // In your BuyPolicy.jsx, update the premium display
                    <div className="premium-info">
                        <div className="premium-card">
                            <span className="premium-label">Coverage Amount</span>
                            <span className="premium-amount">{payout || '0'} ETH</span>
                        </div>
                        <div className="premium-card">
                            <span className="premium-label">Premium Cost</span>
                            <span className="premium-amount">0.01 ETH</span>
                        </div>
                        <div className="premium-card">
                            <span className="premium-label">Total Payment</span>
                            <span className="premium-amount">{payout ? (parseFloat(payout) + 0.01).toFixed(2) : '0.01'} ETH</span>
                        </div>
                        <div className="coverage-explanation">
                            <span>📋 You pay coverage + premium upfront. Get full coverage back if flight is delayed.</span>
                        </div>
                    </div>


                    <button 
                        className={`buy-button ${isLoading ? 'loading' : ''}`}
                        onClick={buy}
                        disabled={isLoading || !flight || !departure || !payout}
                    >
                        {isLoading ? (
                            <>
                                <div className="loading-spinner"></div>
                                Processing Transaction...
                            </>
                        ) : (
                            <>
                                <span className="button-icon">🛡️</span>
                                Buy Insurance Policy
                            </>
                        )}
                    </button>

                    <div className="form-footer">
                        <div className="security-badge">
                            <span className="badge-icon">🔒</span>
                            Secured by Smart Contract
                        </div>
                    </div>
                </div>
            </div>
        </div>
    );
}
