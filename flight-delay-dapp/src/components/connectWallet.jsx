import React, { useState, useEffect } from "react";
import { ethers } from "ethers";

export default function ConnectWallet({ setSigner }) {
    const [account, setAccount] = useState(null);
    const [error, setError] = useState("");
    const [networkName, setNetworkName] = useState("");

    async function connect() {
        try {
            if (!window.ethereum) {
                throw new Error("MetaMask not installed");
            }

            const provider = new ethers.BrowserProvider(window.ethereum);
            
            // Check network
            const network = await provider.getNetwork();
            const expectedChainId = 31337; // Hardhat default
            
            if (Number(network.chainId) !== expectedChainId) {
                throw new Error(`Wrong network. Expected Hardhat (31337), got ${network.chainId}`);
            }

            await provider.send("eth_requestAccounts", []);
            const signer = await provider.getSigner();
            const address = await signer.getAddress();
            
            setSigner(signer);
            setAccount(address);
            setNetworkName("Hardhat Local");
            setError("");
            
        } catch (err) {
            console.error("Connection failed:", err);
            setError(err.message);
            
            // Auto-switch network if wrong network
            if (err.message.includes("Wrong network")) {
                await switchToHardhat();
            }
        }
    }

    async function switchToHardhat() {
        try {
            await window.ethereum.request({
                method: 'wallet_switchEthereumChain',
                params: [{ chainId: '0x7a69' }], // 31337 in hex
            });
            // Retry connection after network switch
            setTimeout(connect, 1000);
        } catch (switchError) {
            console.error("Failed to switch network:", switchError);
        }
    }

    useEffect(() => {
        connect();
        
        // Listen for account changes
        if (window.ethereum) {
            window.ethereum.on('accountsChanged', connect);
            window.ethereum.on('chainChanged', connect);
        }
        
        return () => {
            if (window.ethereum) {
                window.ethereum.removeListener('accountsChanged', connect);
                window.ethereum.removeListener('chainChanged', connect);
            }
        };
    }, []);

    // REPLACE YOUR EXISTING RETURN WITH THIS:
    return (
        <div className="wallet-container">
            {error ? (
                <div className="wallet-error">
                    <div className="error-icon">⚠️</div>
                    <div className="error-content">
                        <span className="error-title">Connection Error</span>
                        <span className="error-message">{error}</span>
                    </div>
                    <button className="retry-button" onClick={connect}>
                        🔄 Retry
                    </button>
                </div>
            ) : account ? (
                <div className="wallet-connected">
                    <div className="wallet-icon">🔗</div>
                    <div className="wallet-info">
                        <span className="wallet-label">Connected</span>
                        <span className="wallet-address">{account.slice(0,6)}...{account.slice(-4)}</span>
                        <span className="wallet-network">Hardhat Local</span>
                    </div>
                    <div className="wallet-status">✅</div>
                </div>
            ) : (
                <button className="connect-button" onClick={connect}>
                    <span>🦄</span> Connect MetaMask
                </button>
            )}
        </div>
    );
}
