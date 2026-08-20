import { ethers } from "ethers";

export function shortAddr(addr: string): string {
  if (!addr) return "";
  return `${addr.slice(0, 6)}...${addr.slice(-4)}`;
}

export function formatEth(wei: bigint): string {
  return parseFloat(ethers.formatEther(wei)).toFixed(4);
}

export function formatDeadline(timestamp: number): string {
  if (!timestamp) return "";
  const now  = Math.floor(Date.now() / 1000);
  const diff = timestamp - now;
  if (diff <= 0) return "Deadline passed";
  const days  = Math.floor(diff / 86400);
  const hours = Math.floor((diff % 86400) / 3600);
  if (days > 0) return `${days}d ${hours}h left`;
  return `${hours}h left`;
}

export function isDeadlinePassed(timestamp: number): boolean {
  return timestamp > 0 && Math.floor(Date.now() / 1000) > timestamp;
}