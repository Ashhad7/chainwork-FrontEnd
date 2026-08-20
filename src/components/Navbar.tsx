import React from "react";
import { useWeb3 } from "../context/Web3Context";
import { shortAddr } from "../utils/format";

interface NavbarProps {
  activeTab: string;
  setActiveTab: (tab: string) => void;
  showClient: boolean;
  showFreelancer: boolean;
  showArbitrator: boolean;
}

export default function Navbar({ activeTab, setActiveTab, showClient, showFreelancer, showArbitrator }: NavbarProps) {
  const { address, isConnected, isCorrectNetwork, connect, disconnect, chainId } = useWeb3();

  return (
    <nav style={{
      display: "flex", alignItems: "center", justifyContent: "space-between",
      padding: "0 32px", height: 64,
      background: "rgba(15,17,23,0.95)",
      borderBottom: "1px solid #2e3350",
      position: "sticky", top: 0, zIndex: 100,
      backdropFilter: "blur(12px)",
    }}>
      <div style={{ display: "flex", alignItems: "center", gap: 10, fontSize: 18, fontWeight: 700, color: "#e8eaf6" }}>
        <div style={{
          width: 32, height: 32,
          background: "linear-gradient(135deg,#6c63ff,#8b5cf6)",
          borderRadius: 8, display: "flex", alignItems: "center", justifyContent: "center", fontSize: 14,
        }}>⛓</div>
        Chain<span style={{ color: "#6c63ff" }}>Work</span>
      </div>

      {isConnected && isCorrectNetwork && (
        <div style={{ display: "flex", gap: 2, background: "#1a1d27", padding: 4, borderRadius: 10, border: "1px solid #2e3350" }}>
          {showClient && (
            <button
              style={{
                padding: "7px 20px", fontSize: 13, fontWeight: 500, borderRadius: 7,
                cursor: "pointer", border: "none", fontFamily: "inherit", transition: "all .15s",
                background: activeTab === "client" ? "#6c63ff" : "transparent",
                color: activeTab === "client" ? "#fff" : "#6b7280",
                boxShadow: activeTab === "client" ? "0 2px 12px rgba(108,99,255,0.4)" : undefined,
              }}
              onClick={() => setActiveTab("client")}
            >
              Client
            </button>
          )}
          {showFreelancer && (
            <button
              style={{
                padding: "7px 20px", fontSize: 13, fontWeight: 500, borderRadius: 7,
                cursor: "pointer", border: "none", fontFamily: "inherit", transition: "all .15s",
                background: activeTab === "freelancer" ? "#6c63ff" : "transparent",
                color: activeTab === "freelancer" ? "#fff" : "#6b7280",
                boxShadow: activeTab === "freelancer" ? "0 2px 12px rgba(108,99,255,0.4)" : undefined,
              }}
              onClick={() => setActiveTab("freelancer")}
            >
              Freelancer
            </button>
          )}
          {showArbitrator && (
            <button
              style={{
                padding: "7px 20px", fontSize: 13, fontWeight: 500, borderRadius: 7,
                cursor: "pointer", border: "none", fontFamily: "inherit", transition: "all .15s",
                background: activeTab === "arbitrator" ? "#6c63ff" : "transparent",
                color: activeTab === "arbitrator" ? "#fff" : "#6b7280",
                boxShadow: activeTab === "arbitrator" ? "0 2px 12px rgba(108,99,255,0.4)" : undefined,
              }}
              onClick={() => setActiveTab("arbitrator")}
            >
              Arbitrator
            </button>
          )}
        </div>
      )}

      <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
        {isConnected && (
          <div style={{
            padding: "5px 10px", borderRadius: 20, fontSize: 11, fontWeight: 600,
            background: isCorrectNetwork ? "rgba(16,185,129,0.1)" : "rgba(239,68,68,0.1)",
            color: isCorrectNetwork ? "#10b981" : "#ef4444",
            border: `1px solid ${isCorrectNetwork ? "rgba(16,185,129,0.3)" : "rgba(239,68,68,0.3)"}`,
          }}>
            {isCorrectNetwork ? "Sepolia" : `Wrong Network`}
          </div>
        )}
        {isConnected ? (
          <button
            onClick={disconnect}
            style={{
              display: "flex", alignItems: "center", gap: 8, padding: "8px 14px",
              background: "#1a1d27", border: "1px solid #2e3350",
              borderRadius: 10, fontSize: 13, color: "#e8eaf6",
              cursor: "pointer", fontFamily: "inherit",
            }}
          >
            <div style={{ width: 8, height: 8, borderRadius: "50%", background: "#10b981", boxShadow: "0 0 8px #10b981" }} />
            {shortAddr(address!)}
          </button>
        ) : (
          <button
            onClick={connect}
            style={{
              padding: "9px 20px", background: "#6c63ff", border: "none",
              borderRadius: 10, fontSize: 13, fontWeight: 600,
              color: "#fff", cursor: "pointer", fontFamily: "inherit",
            }}
          >
            Connect Wallet
          </button>
        )}
      </div>
    </nav>
  );
}