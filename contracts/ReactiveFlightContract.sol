// SPDX-License-Identifier: MIT
pragma solidity ^0.8.19;

import "../lib/reactive-lib/src/abstract-base/AbstractReactive.sol";
import "../lib/reactive-lib/src/interfaces/IPayer.sol";
import "../lib/reactive-lib/src/interfaces/ISubscriptionService.sol";  // Add this import
import "hardhat/console.sol";

contract ReactiveFlightContract is AbstractReactive {
    Policy_contract public policyContract;
    ISubscriptionService public services;
    uint256 private constant DELAYED_STATUS = 10; 
    uint32 private constant SEPOLIA_CHAIN_ID = 11155111;
    // Hyperlane integration
    address public hyperlaneMailbox;
    mapping(string => bool) public monitoredFlights;
    mapping(string => PolicyInfo[]) public flightPolicies;
    struct PolicyInfo {
        uint256 policyId;
        address policyHolder;
        uint256 payoutAmount;
    }

    event FlightMonitoringStarted(string indexed flightNumber, uint256 policyId);
    event DelayDetected(string indexed flightNumber, uint256 status);
    event ClaimInitiated(string indexed flightNumber, address indexed holder);

    constructor(address _hyperlaneMailbox) AbstractReactive() {  
        hyperlaneMailbox = _hyperlaneMailbox;
    }
    function setPolicyContract(address _policyContract) external {
        policyContract = _policyContract;
    }
    function setSubscriptionService(address _subscription) external {
        services = ISubscriptionService(payable(_subscription));
        // Fixed: Use correct parameter order and types
        services.subscribe(
            SEPOLIA_CHAIN_ID,                
            address(0),          // _contract (0 = all contracts) 
            uint256(keccak256("FlightStatusUpdate(string,uint256,string)")), // topic_0
            0, 0, 0                       
        );
    }

    // Handle cross-chain messages from Sepolia
    function handle(
        uint32 origin,
        bytes32 sender,
        bytes calldata message
    ) external {
        require(msg.sender == hyperlaneMailbox, "Only Hyperlane mailbox");
        require(origin == SEPOLIA_CHAIN_ID, "Only from Sepolia");
        require(bytes32ToAddress(sender) == policyContract, "Only from policy contract");
        
        (string memory flightNumber, uint256 policyId, address holder) = 
            abi.decode(message, (string, uint256, address));
        
        _startFlightMonitoring(flightNumber, policyId, holder);
    }

    function addFlightMonitoring(string calldata flightNumber) external {
        require(msg.sender == address(policyContract), "Only policy contract");
        monitoredFlights[flightNumber] = true;
    }
    
    function _startFlightMonitoring(
        string memory flightNumber, 
        uint256 policyId, 
        address holder
    ) internal {
        monitoredFlights[flightNumber] = true;
        
        // For now, store basic policy info
        // In production, you'd get coverage amount from cross-chain call
        flightPolicies[flightNumber].push(PolicyInfo({
            policyId: policyId,
            policyholder: holder,
            payoutAmount: 0 // Would be populated from actual policy data
        }));
        
        emit FlightMonitoringStarted(flightNumber, policyId);
    }

    
    // Fixed: Use IReactive.LogRecord instead of custom LogRecord
    function react(IReactive.LogRecord calldata log) external override {
        console.log("=== REACTIVE CONTRACT REACT CALLED ===");
        console.log("Caller:", msg.sender);
        
        require(msg.sender == address(services), "Only subscription service");
        
        (string memory flightNumber, uint256 status, string memory reason) = 
            abi.decode(log.data, (string, uint256, string));
        
        console.log("Flight:", flightNumber);
        console.log("Status:", status);
        console.log("Monitored:", monitoredFlights[flightNumber]);
        
        if (!monitoredFlights[flightNumber]) {
            console.log("Flight not monitored, ignoring");
            return;
        }

        if (status >= DELAYED_STATUS) {
            console.log("FLIGHT DELAYED! Processing claim...");
            
            _processDelayedFlight(flightNumber);
        }
    }

    function _processDelayedFlight(string memory flightNumber) internal {
        PolicyInfo[] memory policies = flightPolicies[flightNumber];
        
        for(uint256 i = 0; i < policies.length; i++) {
            _sendClaimToSepolia(flightNumber, policies[i].holder);
        }
    }

    function _sendClaimToSepolia(string memory flightNumber, address holder) internal {
        bytes memory message = abi.encode(flightNumber, holder);
        
        // Send claim processing message back to Sepolia
        IMailbox(hyperlaneMailbox).dispatch(
            SEPOLIA_CHAIN_ID,
            addressToBytes32(policyContract),
            message
        );
        
        emit ClaimInitiated(flightNumber, holder);
    }

     // Manual trigger for testing
    function manualTriggerDelay(string calldata flightNumber) external {
        require(monitoredFlights[flightNumber], "Flight not monitored");
        _processDelayedFlight(flightNumber);
    }

    // Helper functions
    function addressToBytes32(address addr) internal pure returns (bytes32) {
        return bytes32(uint256(uint160(addr)));
    }
    
    function bytes32ToAddress(bytes32 addr) internal pure returns (address) {
        return address(uint160(uint256(addr)));
    }
}
