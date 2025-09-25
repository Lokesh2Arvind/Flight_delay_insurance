// SPDX-License-Identifier: MIT
pragma solidity ^0.8.19;

// Import the correct LogRecord from reactive library
import "../lib/reactive-lib/src/interfaces/IReactive.sol";
import "hardhat/console.sol";
// Define interface to avoid importing the full contract
interface IReactiveFlightContract {
    function react(IReactive.LogRecord calldata log) external;  // Use IReactive.LogRecord
}

contract MockSubscriptionService {
    IReactiveFlightContract public reactiveContract;
    uint256 public chainId;

    // Emitted so you can listen in tests
    event FlightStatusRequested(
        string flightNumber,
        uint256 status,
        string reason
    );

    constructor(address _reactiveContract) {
        reactiveContract = IReactiveFlightContract(_reactiveContract);
        chainId = block.chainid;
    }

    // Dummy subscribe function to match ISubscriptionService interface
    function subscribe(
        uint256 chain_id,
        address _contract,
        uint256 topic_0,
        uint256 topic_1,
        uint256 topic_2,
        uint256 topic_3
    ) external {
        // Empty implementation for testing purposes
    }

    // Simulate flight status update and trigger reactive contract
    function triggerFlightStatusUpdate(
        string calldata flightNumber,
        uint256 status,
        string calldata reason
    ) external {
        // 1) Emit event for logging/monitoring
        console.log("=== MOCK SUBSCRIPTION SERVICE TRIGGER ===");
        console.log("Triggering flight status update for:", flightNumber);
        console.log("Status:", status);
        emit FlightStatusRequested(flightNumber, status, reason);

        // 2) Encode the flight data as the oracle would
        bytes memory data = abi.encode(flightNumber, status, reason);

        // 3) Create FULL LogRecord struct matching IReactive interface
        IReactive.LogRecord memory log = IReactive.LogRecord({
            chain_id: chainId,
            _contract: address(this),
            topic_0: uint256(keccak256("FlightStatusUpdate(string,uint256,string)")),
            topic_1: 0,
            topic_2: 0,
            topic_3: 0,
            data: data,
            block_number: block.number,
            op_code: 0,
            block_hash: uint256(blockhash(block.number - 1)),
            tx_hash: 0, // Would be set by actual reactive system
            log_index: 0
        });
        console.log("LogRecord created with block number:", log.block_number);
        // 4) Call react() on the reactive contract
        reactiveContract.react(log);
        console.log("Reactive contract react() call completed");
        console.log("=== MOCK SUBSCRIPTION SERVICE TRIGGER COMPLETE ===");
    }

    // Helper function to check if a flight would trigger a claim
    function wouldTriggerClaim(uint256 status) external pure returns (bool) {
        return status >= 10;
    }

    // Fixed: Direct internal call
    function triggerFlightDelay(string calldata flightNumber) external {
        console.log("Triggering flight delay for:", flightNumber);
        this.triggerFlightStatusUpdate(flightNumber, 10, "Flight delayed");
    }

    // Fixed: Direct internal call  
    function triggerFlightOnTime(string calldata flightNumber) external {
        this.triggerFlightStatusUpdate(flightNumber, 0, "On time");
    }
}
