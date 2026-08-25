import React, { createContext, useContext, useState, useCallback, useEffect, ReactNode } from "react";
import { ethers, BrowserProvider, JsonRpcSigner } from "ethers";
import { CONTRACT_ADDRESSES, SEPOLIA_CHAIN_ID } from "../abis/addresses";
import { ESCROW_FACTORY_ABI } from "../abis/EscrowFactory";
import { ARBITRATOR_POOL_ABI } from "../abis/ArbitratorPool";
import { REPUTATION_REGISTRY_ABI } from "../abis/ReputationRegistry";

interface Web3ContextType {
  address: string | null;
  provider: BrowserProvider | null;
  signer: JsonRpcSigner | null;
  chainId: number | null;
  isConnected: boolean;
  isCorrectNetwork: boolean;
  connect: () => Promise<void>;
  disconnect: () => void;
  error: string | null;
  factoryContract: ethers.Contract | null;
  poolContract: ethers.Contract | null;
  registryContract: ethers.Contract | null;
}

const Web3Context = createContext<Web3ContextType | null>(null);

export function Web3Provider({ children }: { children: ReactNode }) {
  const [address,          setAddress]          = useState<string | null>(null);
  const [provider,         setProvider]         = useState<BrowserProvider | null>(null);
  const [signer,           setSigner]           = useState<JsonRpcSigner | null>(null);
  const [chainId,          setChainId]          = useState<number | null>(null);
  const [error,            setError]            = useState<string | null>(null);
  const [factoryContract,  setFactoryContract]  = useState<ethers.Contract | null>(null);
  const [poolContract,     setPoolContract]     = useState<ethers.Contract | null>(null);
  const [registryContract, setRegistryContract] = useState<ethers.Contract | null>(null);

  const disconnect = useCallback(() => {
    setAddress(null);
    setProvider(null);
    setSigner(null);
    setChainId(null);
    setFactoryContract(null);
    setPoolContract(null);
    setRegistryContract(null);
  }, []);

  const setupContracts = useCallback(async () => {
    if (!window.ethereum) return;
    try {
      const p = new BrowserProvider(window.ethereum);
      const s = await p.getSigner();
      const a = await s.getAddress();
      const n = await p.getNetwork();
      const c = Number(n.chainId);
      setProvider(p);
      setSigner(s);
      setAddress(a);
      setChainId(c);
      if (c === SEPOLIA_CHAIN_ID) {
        setFactoryContract(  new ethers.Contract(CONTRACT_ADDRESSES.ESCROW_FACTORY,      ESCROW_FACTORY_ABI,      s));
        setPoolContract(     new ethers.Contract(CONTRACT_ADDRESSES.ARBITRATOR_POOL,     ARBITRATOR_POOL_ABI,     s));
        setRegistryContract( new ethers.Contract(CONTRACT_ADDRESSES.REPUTATION_REGISTRY, REPUTATION_REGISTRY_ABI, s));
      }
    } catch (e) {
      console.error("setupContracts error", e);
    }
  }, []);

  const connect = useCallback(async () => {
    setError(null);
    try {
      if (!window.ethereum) {
        setError("MetaMask not found. Please install the MetaMask extension.");
        return;
      }
      const p = new BrowserProvider(window.ethereum);
      await p.send("eth_requestAccounts", []);
      await setupContracts();
    } catch (err: any) {
      setError(err.message || "Failed to connect wallet");
    }
  }, [setupContracts]);

  useEffect(() => {
    if (!window.ethereum) return;

    const handleAccountsChanged = async (accounts: string[]) => {
      if (accounts.length === 0) {
        disconnect();
      } else {
        await setupContracts();
      }
    };

    const handleChainChanged = () => window.location.reload();

    window.ethereum.on("accountsChanged", handleAccountsChanged);
    window.ethereum.on("chainChanged",    handleChainChanged);

    return () => {
      window.ethereum.removeListener("accountsChanged", handleAccountsChanged);
      window.ethereum.removeListener("chainChanged",    handleChainChanged);
    };
  }, [setupContracts, disconnect]);

  return (
    <Web3Context.Provider value={{
      address, provider, signer, chainId,
      isConnected: !!address,
      isCorrectNetwork: chainId === SEPOLIA_CHAIN_ID,
      connect, disconnect, error,
      factoryContract, poolContract, registryContract,
    }}>
      {children}
    </Web3Context.Provider>
  );
}

export function useWeb3() {
  const ctx = useContext(Web3Context);
  if (!ctx) throw new Error("useWeb3 must be used inside Web3Provider");
  return ctx;
}

declare global {
  interface Window { ethereum?: any; }
}