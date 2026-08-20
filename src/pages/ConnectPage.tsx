import React from "react";
import { useWeb3 } from "../context/Web3Context";
import { SEPOLIA_CHAIN_ID } from "../abis/addresses";

export default function ConnectPage() {
  const { connect, isConnected, isCorrectNetwork, error } = useWeb3();

  return (
    <div style={{
      minHeight: "calc(100vh - 64px)",
      display: "flex", alignItems: "center", justifyContent: "center",
      padding: 24, background: "#0f1117",
    }}>
      <div style={{ textAlign: "center", maxWidth: 480 }}>
        <div style={{
          width: 80, height: 80,
          background: "linear-gradient(135deg,#6c63ff,#8b5cf6)",
          borderRadius: 20, display: "flex", alignItems: "center",
          justifyContent: "center", fontSize: 36, margin: "0 auto 24px",
          boxShadow: "0 8px 32px rgba(108,99,255,0.4)",
        }}>
          ⛓
        </div>

        <div style={{ fontSize: 32, fontWeight: 700, letterSpacing: "-1px", marginBottom: 12, color: "#e8eaf6" }}>
          Chain<span style={{ color: "#6c63ff" }}>Work</span>
        </div>

        <div style={{ fontSize: 16, color: "#9ca3cc", lineHeight: 1.6, marginBottom: 8 }}>
          Decentralised freelance escrow and dispute resolution
        </div>
        <div style={{ fontSize: 13, color: "#6b7280", lineHeight: 1.6, marginBottom: 32 }}>
          Lock payment in a smart contract, release against milestones,
          resolve disputes through staked on-chain arbitrators.
          No intermediary. No platform fees.
        </div>

        {isConnected && !isCorrectNetwork ? (
          <div style={{ marginBottom: 24 }}>
            <div style={{
              background: "rgba(239,68,68,0.1)", border: "1px solid rgba(239,68,68,0.3)",
              borderRadius: 12, padding: "16px 20px", marginBottom: 16, fontSize: 13, color: "#ef4444",
            }}>
              Wrong network detected. Please switch to Sepolia testnet in MetaMask.
            </div>
            <div style={{ fontSize: 12, color: "#6b7280" }}>
              Chain ID: {SEPOLIA_CHAIN_ID}
            </div>
          </div>
        ) : (
          <button
            onClick={connect}
            style={{
              display: "flex", alignItems: "center", gap: 10,
              margin: "0 auto", padding: "14px 28px",
              background: "#6c63ff", border: "none", borderRadius: 12,
              fontSize: 15, fontWeight: 600, color: "#fff",
              cursor: "pointer", fontFamily: "inherit",
              boxShadow: "0 4px 20px rgba(108,99,255,0.4)",
            }}
          >
            <span style={{ fontSize: 18 }}>🦊</span>
            Connect MetaMask
          </button>
        )}

        {error && (
          <div style={{
            marginTop: 16, padding: "10px 14px",
            background: "rgba(239,68,68,0.1)", border: "1px solid rgba(239,68,68,0.3)",
            borderRadius: 8, fontSize: 12, color: "#ef4444",
          }}>
            {error}
          </div>
        )}

        <div style={{ marginTop: 40, display: "grid", gridTemplateColumns: "repeat(3,1fr)", gap: 16 }}>
          {[
            { icon: "🔒", title: "Trustless Escrow", desc: "Funds locked in smart contracts. No intermediary can touch them." },
            { icon: "⚖️", title: "Fair Disputes", desc: "Staked arbitrators vote on disputes. Majority auto-executes." },
            { icon: "⭐", title: "On-Chain Reputation", desc: "Job history permanently recorded on Ethereum." },
          ].map(({ icon, title, desc }) => (
            <div key={title} style={{
              background: "#1a1d27", border: "1px solid #2e3350",
              borderRadius: 12, padding: "16px 14px", textAlign: "center",
            }}>
              <div style={{ fontSize: 24, marginBottom: 8 }}>{icon}</div>
              <div style={{ fontSize: 13, fontWeight: 600, color: "#e8eaf6", marginBottom: 4 }}>{title}</div>
              <div style={{ fontSize: 11, color: "#6b7280", lineHeight: 1.5 }}>{desc}</div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}