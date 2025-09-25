import React, { useState } from "react";
import { ethers } from "ethers";
import policyAbi from "../abi/Policy_contract.json";
import { policyAddress } from "../config";

const abii = policyAbi.abi;

export default function PolicyStatus({ signer }) {
    const [flight, setFlight] = useState("");
    const [status, setStatus] = useState(null);
    const [isLoading, setIsLoading] = useState(false);
    const [policyDetails, setPolicyDetails] = useState(null);

    async function check() {
        if (!flight) {
            alert("Please enter a flight number");
            return;
        }

        setIsLoading(true);
        setStatus(null);
        setPolicyDetails(null);

        try {
            const contract = new ethers.Contract(policyAddress, abii, signer);
            const user = await signer.getAddress();
            
            const exists = await contract.policyExists(flight, user);
            const active = exists && await contract.isPolicyActive(flight, user);
            
            let statusText;
            let statusType;
            
            if (!exists) {
                statusText = "Not Purchased";
                statusType = "not-purchased";
            } else if (active) {
                statusText = "Active";
                statusType = "active";
            } else {
                statusText = "Inactive";
                statusType = "inactive";
            }
            
            setStatus({ text: statusText, type: statusType });
            
            // If policy exists, try to get more details
            if (exists) {
                setPolicyDetails({
                    flight: flight,
                    holder: user,
                    isActive: active
                });
            }
            
        } catch (err) {
            console.error("Status check failed:", err);
            alert("Failed to check policy status");
        } finally {
            setIsLoading(false);
        }
    }

    const getStatusIcon = (type) => {
        switch (type) {
            case 'active': return '🟢';
            case 'inactive': return '🔴';
            case 'not-purchased': return '⚪';
            default: return '❓';
        }
    };

    const getStatusColor = (type) => {
        switch (type) {
            case 'active': return 'status-active';
            case 'inactive': return 'status-inactive';
            case 'not-purchased': return 'status-not-purchased';
            default: return '';
        }
    };

    return (
        <div className="policy-status-container">
            <div className="policy-status-card">
                <div className="card-header">
                    <div className="header-icon">📊</div>
                    <div className="header-content">
                        <h2>Check Policy Status</h2>
                        <p>Verify your flight insurance policy details</p>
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

                    <button 
                        className={`check-button ${isLoading ? 'loading' : ''}`}
                        onClick={check}
                        disabled={isLoading || !flight}
                    >
                        {isLoading ? (
                            <>
                                <div className="loading-spinner"></div>
                                Checking Status...
                            </>
                        ) : (
                            <>
                                <span className="button-icon">🔍</span>
                                Check Policy Status
                            </>
                        )}
                    </button>

                    {status && (
                        <div className={`status-result ${getStatusColor(status.type)}`}>
                            <div className="status-header">
                                <span className="status-icon">{getStatusIcon(status.type)}</span>
                                <span className="status-text">{status.text}</span>
                            </div>
                            
                            {policyDetails && (
                                <div className="policy-details">
                                    <div className="detail-item">
                                        <span className="detail-label">Flight Number:</span>
                                        <span className="detail-value">{policyDetails.flight}</span>
                                    </div>
                                    <div className="detail-item">
                                        <span className="detail-label">Policy Holder:</span>
                                        <span className="detail-value">
                                            {policyDetails.holder.slice(0,6)}...{policyDetails.holder.slice(-4)}
                                        </span>
                                    </div>
                                    <div className="detail-item">
                                        <span className="detail-label">Coverage:</span>
                                        <span className="detail-value">
                                            {status.type === 'active' ? 'Protected ✅' : 'Not Protected ❌'}
                                        </span>
                                    </div>
                                </div>
                            )}

                            {status.type === 'not-purchased' && (
                                <div className="status-suggestion">
                                    <span className="suggestion-icon">💡</span>
                                    <span>Consider purchasing a policy to protect this flight</span>
                                </div>
                            )}

                            {status.type === 'inactive' && (
                                <div className="status-suggestion">
                                    <span className="suggestion-icon">ℹ️</span>
                                    <span>This policy has been processed or expired</span>
                                </div>
                            )}

                            {status.type === 'active' && (
                                <div className="status-suggestion">
                                    <span className="suggestion-icon">🛡️</span>
                                    <span>Your flight is covered for automatic delay compensation</span>
                                </div>
                            )}
                        </div>
                    )}
                </div>
            </div>
        </div>
    );
}
