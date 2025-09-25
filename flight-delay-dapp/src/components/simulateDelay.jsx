import React, { useState } from "react";
import { ethers } from "ethers";
import mockAbi from "../abi/MockSubscriptionService.json";
import { mockAddress } from "../config";
const abii = mockAbi.abi;

export default function SimulateDelay({ signer }) {
    const [flight, setFlight] = useState("");
    const [isLoading, setIsLoading] = useState(false);
    const [success, setSuccess] = useState(false);
    const [txHash, setTxHash] = useState("");

    async function simulate() {
        if (!flight) {
            alert("Please enter a flight number");
            return;
        }

        setIsLoading(true);
        setSuccess(false);

        try {
            const contract = new ethers.Contract(mockAddress, abii , signer);
            
            console.log("Triggering delay simulation for flight:", flight);
            
            const tx = await contract.triggerFlightDelay(flight);
            setTxHash(tx.hash);
            
            console.log("Transaction sent:", tx.hash);
            
            const receipt = await tx.wait();
            console.log("Transaction confirmed:", receipt);
            
            setSuccess(true);
            setIsLoading(false);
            
            // Clear success message after 5 seconds
            setTimeout(() => {
                setSuccess(false);
                setTxHash("");
                setFlight("");
            }, 10000);
            
        } catch (err) {
            console.error("Simulation failed:", err);
            setIsLoading(false);
            
            let errorMessage = "Simulation failed: ";
            
            if (err.code === 'USER_REJECTED') {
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

    if (success) {
        return (
            <div className="simulate-delay-container">
                <div className="simulate-success-card">
                    <div className="success-animation">
                        <div className="success-icon">⚡</div>
                        <div className="ripple-effect"></div>
                    </div>
                    <h3>Delay Simulation Triggered!</h3>
                    <p>Flight delay has been simulated in the system</p>
                    
                    <div className="simulation-details">
                        <div className="detail-item">
                            <span>Flight Number:</span>
                            <span>{flight}</span>
                        </div>
                        <div className="detail-item">
                            <span>Status:</span>
                            <span className="delayed-status">🔴 DELAYED</span>
                        </div>
                        <div className="detail-item">
                            <span>Transaction:</span>
                            <span className="tx-hash-small">{txHash.slice(0, 10)}...{txHash.slice(-6)}</span>
                        </div>
                    </div>

                    <div className="automation-notice">
                        <span className="notice-icon">🤖</span>
                        <span>Automatic payout processing initiated</span>
                    </div>
                </div>
            </div>
        );
    }

    return (
        <div className="simulate-delay-container">
            <div className="simulate-delay-card">
                <div className="card-header">
                    <div className="header-icon">⚡</div>
                    <div className="header-content">
                        <h2>Simulate Flight Delay</h2>
                        <p>Test the automatic payout system</p>
                    </div>
                </div>

                <div className="form-container">
                    <div className="warning-banner">
                        <span className="warning-icon">⚠️</span>
                        <div className="warning-content">
                            <strong>Testing Environment</strong>
                            <span>This will trigger a simulated flight delay for testing purposes</span>
                        </div>
                    </div>

                    <div className="input-group">
                        <label className="input-label">
                            <span className="label-icon">🛫</span>
                            Flight Number to Delay
                        </label>
                        <input
                            type="text"
                            className="modern-input"
                            placeholder="e.g., AA123, BA456"
                            value={flight}
                            onChange={(e) => setFlight(e.target.value.toUpperCase())}
                            disabled={isLoading}
                        />
                        <span className="input-helper">
                            Enter the flight number you want to simulate a delay for
                        </span>
                    </div>

                    <div className="simulation-info">
                        <div className="info-card">
                            <span className="info-icon">🔧</span>
                            <div className="info-content">
                                <strong>What This Does:</strong>
                                <ul>
                                    <li>Triggers delay status in the system</li>
                                    <li>Initiates automatic payout process</li>
                                    <li>Updates policy status to processed</li>
                                </ul>
                            </div>
                        </div>
                    </div>

                    <button 
                        className={`simulate-button ${isLoading ? 'loading' : ''}`}
                        onClick={simulate}
                        disabled={isLoading || !flight}
                    >
                        {isLoading ? (
                            <>
                                <div className="loading-spinner"></div>
                                Simulating Delay...
                            </>
                        ) : (
                            <>
                                <span className="button-icon">⚡</span>
                                Trigger Flight Delay
                            </>
                        )}
                    </button>

                    <div className="disclaimer">
                        <span className="disclaimer-icon">ℹ️</span>
                        <span>This action is for testing purposes only and will process any active policies for this flight</span>
                    </div>
                </div>
            </div>
        </div>
    );
}
