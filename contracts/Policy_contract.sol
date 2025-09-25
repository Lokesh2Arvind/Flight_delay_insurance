// SPDX-License-Identifier: MIT
pragma solidity ^0.8.19;
import "@openzeppelin/contracts/token/ERC721/ERC721.sol";
import "hardhat/console.sol";

contract Policy_contract is ERC721 {
    address public reactiveContract;
    uint256 private policyCount;
    address private owner;
    uint256 public constant PREMIUM_RATE = 0.0001 ether; // Fixed premium: 0.01 ETH

    // Hyperlane integration
    address public hyperlaneMailbox;
    uint32 public reactiveChainId = 5318007; // Reactive Lasna chain ID

    constructor(address _hyperlaneMailbox) ERC721("PolicyNFT", "POL") {
        policyCount = 0;
        owner = msg.sender;
        hyperlaneMailbox = _hyperlaneMailbox;
    }   
    

    function setHyperlaneMailbox(address _hyperlaneMailbox) external {
        hyperlaneMailbox = _hyperlaneMailbox;
    }

    function setReactiveContract(address _reactiveContract) external {
        require(msg.sender == owner, "Only owner can set reactive contract");
        reactiveContract = _reactiveContract;
    }

    

    struct Policy{
        string flightNumber;// flight number
        uint256 departureTime;// flight departure time in unix timestamp
        address policyHolder;// user who bought the policy
        uint256 premium;// how much the user paid for the policy
        uint256 payoutAmount; //how much the user will get if the flight is delayed
        uint256 totalAmount; // total amount in the contract for this policy
        bool isActive;// is the policy active or not;
        bool isProcessed; // has the claim been processed or not
    } 
    event FlightMonitoringRequested(string indexed flightNumber, uint256 indexed policyId);
    event PolicyPurchased(address indexed policyHolder, uint256 policyId); // for transparency
    mapping(uint256 => Policy) public policies; // maps policy ID to Policy struct
    mapping(address => uint256[]) public userPolicies; // contains all policy IDs owned by a user
    mapping(string => uint256[]) public policiesByFlight; // maps flight number to array of policys 
    

    function purchasePolicy(
        string memory flightNumber,
        uint256 departureTime,
        uint256 payoutAmount
    ) external payable returns (uint256){
        uint256 tot_Val = PREMIUM_RATE + payoutAmount;
        if(msg.value < tot_Val){
            revert("Insufficient payment, need premium + coverage amount");
        }
        Policy memory newPolicy = Policy({
            flightNumber: flightNumber,
            departureTime: departureTime,
            policyHolder: msg.sender,
            premium: PREMIUM_RATE,
            payoutAmount: payoutAmount,
            totalAmount: msg.value,
            isActive: true,
            isProcessed: false
        });
        policies[policyCount] = newPolicy;
        userPolicies[msg.sender].push(policyCount);
        policiesByFlight[flightNumber].push(policyCount);
        _safeMint(msg.sender, policyCount); 
        // Send cross-chain message to Reactive Network
        _requestFlightMonitoring(flightNumber, policyCount);
        emit PolicyPurchased(msg.sender, policyCount);
        policyCount++;
        return policyCount - 1;
    }

    // Cross-chain communication via Hyperlane
    function _requestFlightMonitoring(string memory flightNumber, uint256 policyId) internal {
        bytes memory message = abi.encode(flightNumber, policyId, msg.sender);
        
        // Send message to Reactive Network via Hyperlane
        IMailbox(hyperlaneMailbox).dispatch(
            reactiveChainId,
            addressToBytes32(reactiveContract),
            message
        );
        
        emit FlightMonitoringRequested(flightNumber, policyId);
    }

    event ClaimProcessed(string flightNumber, address user, uint256 amount);
    event ClaimFailed(string flightNumber, address user, string reason);
    function processClaim(string calldata flightNumber) external {
        // This will be called by Hyperlane when Reactive Network sends callback
        require(msg.sender == hyperlaneMailbox, "Only Hyperlane mailbox");
        console.log("=== PROCESS CLAIM CALLED ===");
        console.log("Flight Number:", flightNumber);
        console.log("Caller:", msg.sender);
        console.log("Contract Balance:", address(this).balance);
            
        uint256[] memory policyIds = policiesByFlight[flightNumber];
        console.log("Number of policies for this flight:", policyIds.length);
        
        if(policyIds.length == 0) {
            console.log("No policies found for flight:", flightNumber);
            return;
        }
        
        for(uint256 i = 0; i < policyIds.length; i++){
            uint256 policyId = policyIds[i];
            Policy storage policy = policies[policyId];
            
            console.log("Processing policy ID:", policyId);
            console.log("Policy holder:", policy.policyHolder);
            console.log("Is Active:", policy.isActive);
            console.log("Is Processed:", policy.isProcessed);
            console.log("Payout Amount:", policy.payoutAmount);
            
            if(policy.isActive && !policy.isProcessed){
                if(address(this).balance >= policy.payoutAmount){
                    policy.isActive = false;
                    policy.isProcessed = true;
                    
                    console.log("SENDING PAYOUT:", policy.payoutAmount, "to", policy.policyHolder);
                    
                    (bool success, ) = payable(policy.policyHolder).call{value: policy.payoutAmount}("");
                    
                    if(success) {
                        console.log(" PAYOUT SUCCESSFUL!");
                        emit ClaimProcessed(flightNumber, policy.policyHolder, policy.payoutAmount);
                    } else {
                        console.log(" PAYOUT FAILED!");
                        emit ClaimFailed(flightNumber, policy.policyHolder, "Transfer failed");
                    }
                } else {
                    console.log(" INSUFFICIENT BALANCE");
                    emit ClaimFailed(flightNumber, policy.policyHolder, "Insufficient contract balance");
                }
            } else {
                console.log("Policy not eligible - Active:", policy.isActive, "Processed:", policy.isProcessed);
            }
        }
        console.log("=== PROCESS CLAIM COMPLETED ===");
    }

    // Helper functions for Hyperlane
    function addressToBytes32(address addr) internal pure returns (bytes32) {
        return bytes32(uint256(uint160(addr)));
    }
    
    function bytes32ToAddress(bytes32 addr) internal pure returns (address) {
        return address(uint160(uint256(addr)));
    }

    function policyExists(string calldata flightNumber, address user) external view returns (bool){
        uint256[] memory policyIds = userPolicies[user];
        for(uint256 j = 0; j < policyIds.length; j++){
            uint256 policyId = policyIds[j];
            if(keccak256(bytes(policies[policyId].flightNumber)) == keccak256(bytes(flightNumber))){
                return true;
            }
        }
        return false;
    }

    function isPolicyActive(string calldata flightNumber, address user) external view returns (bool){
        uint256[] memory policyIds = userPolicies[user];
        for(uint256 j = 0; j < policyIds.length; j++){
            uint256 policyId = policyIds[j];
            if(keccak256(bytes(policies[policyId].flightNumber)) == keccak256(bytes(flightNumber)) && policies[policyId].isActive){
                return true;
            }
        }
        return false;
    }

    function getContractBalance() external view returns (uint256) {
        return address(this).balance;
    }
    // Function to receive ETH for payouts (if refunds are in ETH)
    event FundsDeposited(address sender, uint256 amount);

    receive() external payable {
        emit FundsDeposited(msg.sender, msg.value);
    }

    // Owner can withdraw accumulated premiums (not coverage amounts)
    function withdrawPremiums() external onlyOwner {
        // Calculate total premiums earned (this is simplified - in production you'd track this properly)
        uint256 totalPremiums = 0;
        for(uint256 i = 0; i < policyCount; i++) {
            if(policies[i].isActive) {
                totalPremiums += policies[i].premium;
            }
        }
        
        require(totalPremiums <= address(this).balance, "Not enough balance");
        payable(owner).transfer(totalPremiums);
    }

    // Add emergency withdrawal for contract owner

    modifier onlyOwner() {
        require(msg.sender == owner, "Only owner can call this");
        _;
    }

    function withdrawEmergency() external onlyOwner {
        payable(owner).transfer(address(this).balance);
    }
}

// Hyperlane interface
interface IMailbox {
    function dispatch(
        uint32 destinationDomain,
        bytes32 recipientAddress,
        bytes calldata messageBody
    ) external returns (bytes32 messageId);
}
