import React, { useState } from "react";
import ConnectWallet from "./components/connectWallet";
import BuyPolicy from "./components/buyPolicy";
import SimulateDelay from "./components/simulateDelay";
import PolicyStatus from "./components/policyStatus";
import './App.css';

function App() {
  const [signer, setSigner] = useState(null);
  const [activeTab, setActiveTab] = useState('buy');

  const tabs = [
    { id: 'buy', label: '✈️ Buy Policy', icon: '🛡️' },
    { id: 'status', label: '📊 Policy Status', icon: '📈' },
    { id: 'simulate', label: '⏰ Simulate Delay', icon: '🔧' }
  ];

  return (
    <div className="app-container">
      {/* Hero Section */}
      <div className="hero-section">
        <div className="hero-content">
          <div className="hero-icon">✈️</div>
          <h1 className="hero-title">
            Flight Delay Insurance
            <span className="hero-subtitle">Decentralized Protection</span>
          </h1>
          <p className="hero-description">
            Secure your flights with blockchain-powered automatic insurance payouts
          </p>
        </div>
        <div className="hero-background"></div>
      </div>

      {/* Connection Status */}
      <div className="connection-section">
        <ConnectWallet setSigner={setSigner} />
      </div>

      {/* Main Content */}
      {signer && (
        <div className="main-content">
          {/* Navigation Tabs */}
          <div className="tab-navigation">
            {tabs.map(tab => (
              <button
                key={tab.id}
                className={`tab-button ${activeTab === tab.id ? 'active' : ''}`}
                onClick={() => setActiveTab(tab.id)}
              >
                <span className="tab-icon">{tab.icon}</span>
                {tab.label}
              </button>
            ))}
          </div>

          {/* Tab Content */}
          <div className="tab-content">
            <div className={`tab-panel ${activeTab === 'buy' ? 'active' : ''}`}>
              <BuyPolicy signer={signer} />
            </div>
            <div className={`tab-panel ${activeTab === 'status' ? 'active' : ''}`}>
              <PolicyStatus signer={signer} />
            </div>
            <div className={`tab-panel ${activeTab === 'simulate' ? 'active' : ''}`}>
              <SimulateDelay signer={signer} />
            </div>
          </div>
        </div>
      )}

      {/* Features Section */}
      <div className="features-section">
        <div className="features-grid">
          <div className="feature-card">
            <div className="feature-icon">🚀</div>
            <h3>Instant Payouts</h3>
            <p>Automatic blockchain-based compensation for flight delays</p>
          </div>
          <div className="feature-card">
            <div className="feature-icon">🔒</div>
            <h3>Secure & Transparent</h3>
            <p>Smart contract technology ensures trustless transactions</p>
          </div>
          <div className="feature-card">
            <div className="feature-icon">⚡</div>
            <h3>Low Fees</h3>
            <p>Minimal gas fees on decentralized infrastructure</p>
          </div>
        </div>
      </div>
    </div>
  );
}

export default App;
