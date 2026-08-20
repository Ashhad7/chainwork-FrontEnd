export const ESCROW_FACTORY_ABI = [
  "function createEscrow(address _freelancer, uint256[] calldata _milestoneAmounts, string[] calldata _milestoneBriefHashes) external returns (address)",
  "function isValidEscrow(address) external view returns (bool)",
  "function getEscrowsByClient(address _client) external view returns (address[])",
  "function getEscrowsByFreelancer(address _freelancer) external view returns (address[])",
  "function getAllEscrows() external view returns (address[])",
  "function totalEscrows() external view returns (uint256)",
  "function arbitratorPool() external view returns (address)",
  "function reputationRegistry() external view returns (address)",
  "event EscrowCreated(address indexed escrowAddress, address indexed client, address indexed freelancer, uint256 totalAmount)",
];