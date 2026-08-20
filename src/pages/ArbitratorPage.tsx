import React, { useState } from "react";
import { ethers } from "ethers";
import { useWeb3 } from "../context/Web3Context";
import { useArbitrator, DisputeInfo } from "../hooks/useArbitrator";
import { shortAddr, formatEth, formatDeadline, isDeadlinePassed } from "../utils/format";
import { Btn, ArchNote, Input, Modal, TxStatus, Spinner, EmptyState } from "../components/UI";

export default function ArbitratorPage() {
  const { poolContract } = useWeb3();
  const { info, disputes, loading, refresh } = useArbitrator();

  const [stakeOpen,   setStakeOpen]   = useState(false);
  const [stakeAmount, setStakeAmount] = useState("");
  const [stakeStatus, setStakeStatus] = useState<"pending"|"success"|"error"|null>(null);
  const [stakeHash,   setStakeHash]   = useState("");

  const [voteStatus,    setVoteStatus]    = useState<Record<number, "pending"|"success"|"error">>({});
  const [voteHash,      setVoteHash]      = useState<Record<number, string>>({});
  const [unstakeStatus, setUnstakeStatus] = useState<"pending"|"success"|"error"|null>(null);

  async function handleStake() {
    if (!poolContract) return;
    setStakeStatus("pending");
    try {
      const tx = await poolContract.stake({ value: ethers.parseEther(stakeAmount || "0.1") });
      setStakeHash(tx.hash);
      await tx.wait();
      setStakeStatus("success");
      refresh();
      setTimeout(() => { setStakeOpen(false); setStakeStatus(null); setStakeAmount(""); }, 2000);
    } catch (e) {
      setStakeStatus("error");
    }
  }

  async function handleUnstake() {
    if (!poolContract) return;
    setUnstakeStatus("pending");
    try {
      const tx = await poolContract.unstake();
      await tx.wait();
      setUnstakeStatus("success");
      refresh();
    } catch (e) {
      setUnstakeStatus("error");
    }
  }

  async function handleVote(dispute: DisputeInfo, voteForClient: boolean) {
    if (!poolContract) return;
    setVoteStatus(s => ({ ...s, [dispute.disputeId]: "pending" }));
    try {
      const tx = await poolContract.castVote(dispute.disputeId, voteForClient);
      setVoteHash(h => ({ ...h, [dispute.disputeId]: tx.hash }));
      await tx.wait();
      setVoteStatus(s => ({ ...s, [dispute.disputeId]: "success" }));
      refresh();
    } catch (e) {
      setVoteStatus(s => ({ ...s, [dispute.disputeId]: "error" }));
    }
  }

  async function handleForceFinalize(dispute: DisputeInfo) {
    if (!poolContract) return;
    setVoteStatus(s => ({ ...s, [dispute.disputeId]: "pending" }));
    try {
      const tx = await poolContract.forceFinalize(dispute.disputeId);
      setVoteHash(h => ({ ...h, [dispute.disputeId]: tx.hash }));
      await tx.wait();
      setVoteStatus(s => ({ ...s, [dispute.disputeId]: "success" }));
      refresh();
    } catch (e) {
      setVoteStatus(s => ({ ...s, [dispute.disputeId]: "error" }));
    }
  }

  const accuracy         = info && info.disputesParticipated > 0 ? Math.round((info.disputesVotedWithMajority / info.disputesParticipated) * 100) : 0;
  const activeDisputes   = disputes.filter(d => !d.resolved);
  const resolvedDisputes = disputes.filter(d => d.resolved);

  return (
    <div style={{ padding: 32, maxWidth: 1100, margin: "0 auto" }}>
      <div style={{ marginBottom: 32 }}>
        <div style={{ fontSize: 24, fontWeight: 700, letterSpacing: "-0.5px", marginBottom: 4, color: "#e8eaf6" }}>Arbitrator Dashboard</div>
        <div style={{ fontSize: 14, color: "#9ca3cc" }}>Review assigned disputes, cast votes and manage your pool stake</div>
      </div>

      <div style={{
        background: "#1a1d27", border: "1px solid #2e3350",
        borderRadius: 14, padding: "20px 24px", marginBottom: 24,
        display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: 16,
      }}>
        <div style={{ display: "flex", gap: 32, flexWrap: "wrap" }}>
          {[
            { label: "Staked",         val: info ? `${formatEth(info.stake)} ETH` : "0 ETH",                                                       color: "#e8eaf6" },
            { label: "Status",         val: info?.isActive ? "Active" : "Inactive",                                                                  color: info?.isActive ? "#10b981" : "#ef4444" },
            { label: "Majority Votes", val: info ? `${info.disputesVotedWithMajority} / ${info.disputesParticipated}` : "0 / 0",                     color: "#e8eaf6" },
            { label: "Accuracy",       val: `${accuracy}%`,                                                                                           color: "#6c63ff" },
          ].map(({ label, val, color }) => (
            <div key={label} style={{ textAlign: "center" }}>
              <div style={{ fontSize: 11, color: "#6b7280", fontWeight: 500, textTransform: "uppercase", letterSpacing: ".05em", marginBottom: 4 }}>{label}</div>
              <div style={{ fontSize: 20, fontWeight: 700, color, display: "flex", alignItems: "center", gap: 6 }}>
                {label === "Status" && info?.isActive && (
                  <div style={{ width: 8, height: 8, borderRadius: "50%", background: "#10b981", boxShadow: "0 0 8px #10b981" }} />
                )}
                {val}
              </div>
            </div>
          ))}
        </div>
        <div style={{ display: "flex", gap: 8 }}>
          <Btn variant="ghost" onClick={() => setStakeOpen(true)}>Add Stake</Btn>
          {info?.isActive
            ? <Btn variant="danger" onClick={handleUnstake} disabled={unstakeStatus === "pending"}>{unstakeStatus === "pending" ? "Unstaking..." : "Unstake"}</Btn>
            : <Btn variant="primary" onClick={() => setStakeOpen(true)}>Join Pool</Btn>
          }
        </div>
      </div>

      {unstakeStatus && <TxStatus status={unstakeStatus} />}

      <ArchNote>
        Arbitrators join via <strong>ArbitratorPool.stake()</strong> with minimum 0.1 ETH.
        When a dispute is raised, 3 arbitrators are pseudo-randomly selected.
        Job parties are automatically excluded from their own disputes.
      </ArchNote>

      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", margin: "24px 0 16px" }}>
        <div style={{ fontSize: 15, fontWeight: 600, color: "#e8eaf6" }}>Assigned Disputes</div>
        <div style={{ fontSize: 12, color: "#6b7280", background: "#21253a", padding: "3px 10px", borderRadius: 20, border: "1px solid #2e3350" }}>
          {activeDisputes.length} active
        </div>
      </div>

      {loading ? <Spinner /> : activeDisputes.length === 0 ? (
        <EmptyState icon="⚖️" title="No active disputes assigned" sub="You will appear here when randomly selected for a dispute panel" />
      ) : (
        activeDisputes.map(dispute => {
          const deadlinePassed = isDeadlinePassed(dispute.votingDeadline);
          const total          = dispute.clientVotes + dispute.freelancerVotes;
          const status         = voteStatus[dispute.disputeId];

          return (
            <div key={dispute.disputeId} style={{
              background: "#1a1d27", border: "1px solid rgba(239,68,68,0.2)",
              borderRadius: 14, padding: "20px 24px", marginBottom: 12,
            }}>
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 12 }}>
                <div>
                  <div style={{ fontSize: 11, color: "#6b7280", marginBottom: 4 }}>Dispute #{dispute.disputeId}</div>
                  <div style={{ fontSize: 15, fontWeight: 600, color: "#e8eaf6" }}>Escrow {shortAddr(dispute.escrowAddress)}</div>
                  <div style={{ fontSize: 12, color: "#6b7280", display: "flex", gap: 12, marginTop: 4 }}>
                    <span>Client: {shortAddr(dispute.client)}</span>
                    <span>Freelancer: {shortAddr(dispute.freelancer)}</span>
                    <span style={{ color: "#ef4444" }}>{formatEth(dispute.milestoneAmount)} ETH at stake</span>
                  </div>
                </div>
                <div style={{
                  fontSize: 12, padding: "5px 10px", borderRadius: 20,
                  color: deadlinePassed ? "#ef4444" : "#f59e0b",
                  background: deadlinePassed ? "rgba(239,68,68,0.1)" : "rgba(245,158,11,0.1)",
                  border: `1px solid ${deadlinePassed ? "rgba(239,68,68,0.3)" : "rgba(245,158,11,0.3)"}`,
                }}>
                  {deadlinePassed ? "Deadline passed" : `${formatDeadline(dispute.votingDeadline)}`}
                </div>
              </div>

              <div style={{ display: "flex", alignItems: "center", gap: 8, marginBottom: 14 }}>
                <span style={{ fontSize: 11, color: "#6b7280" }}>Client {dispute.clientVotes}</span>
                <div style={{ flex: 1, height: 6, background: "#21253a", borderRadius: 3, overflow: "hidden", display: "flex" }}>
                  <div style={{ height: "100%", width: total > 0 ? `${(dispute.clientVotes / total) * 100}%` : "0%", background: "#3b82f6" }} />
                  <div style={{ height: "100%", width: total > 0 ? `${(dispute.freelancerVotes / total) * 100}%` : "0%", background: "#10b981" }} />
                </div>
                <span style={{ fontSize: 11, color: "#6b7280" }}>Freelancer {dispute.freelancerVotes}</span>
                <span style={{ fontSize: 11, color: "#6b7280", marginLeft: 8 }}>{total} of 3 voted</span>
              </div>

              {dispute.hasVoted ? (
                <div style={{ padding: "10px 14px", background: "rgba(16,185,129,0.05)", border: "1px solid rgba(16,185,129,0.2)", borderRadius: 8, fontSize: 13, color: "#10b981" }}>
                  You have already voted on this dispute.
                </div>
              ) : deadlinePassed ? (
                <Btn variant="danger" onClick={() => handleForceFinalize(dispute)} disabled={status === "pending"}>
                  {status === "pending" ? "Finalising..." : "Force Finalize"}
                </Btn>
              ) : (
                <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 8, marginBottom: 10 }}>
                  <button
                    onClick={() => handleVote(dispute, true)}
                    disabled={status === "pending"}
                    style={{ padding: 12, borderRadius: 10, border: "1px solid rgba(59,130,246,0.3)", background: "rgba(59,130,246,0.05)", cursor: "pointer", textAlign: "center", opacity: status === "pending" ? 0.5 : 1 }}
                  >
                    <div style={{ fontSize: 11, color: "#6b7280", marginBottom: 4 }}>Vote for</div>
                    <div style={{ fontSize: 13, fontWeight: 600, color: "#3b82f6" }}>Client Wins</div>
                    <div style={{ fontSize: 11, color: "#6b7280", marginTop: 4 }}>Refund {formatEth(dispute.milestoneAmount)} ETH to client</div>
                  </button>
                  <button
                    onClick={() => handleVote(dispute, false)}
                    disabled={status === "pending"}
                    style={{ padding: 12, borderRadius: 10, border: "1px solid rgba(16,185,129,0.3)", background: "rgba(16,185,129,0.05)", cursor: "pointer", textAlign: "center", opacity: status === "pending" ? 0.5 : 1 }}
                  >
                    <div style={{ fontSize: 11, color: "#6b7280", marginBottom: 4 }}>Vote for</div>
                    <div style={{ fontSize: 13, fontWeight: 600, color: "#10b981" }}>Freelancer Wins</div>
                    <div style={{ fontSize: 11, color: "#6b7280", marginTop: 4 }}>Release {formatEth(dispute.milestoneAmount)} ETH to freelancer</div>
                  </button>
                </div>
              )}

              {status && <TxStatus status={status} hash={voteHash[dispute.disputeId]} />}

              <ArchNote>
                Calls <strong>ArbitratorPool.castVote({dispute.disputeId}, voteForClient)</strong>. Once 2 of 3 agree,
                <strong> Escrow.resolveDispute()</strong> fires automatically.
              </ArchNote>
            </div>
          );
        })
      )}

      {resolvedDisputes.length > 0 && (
        <>
          <div style={{ fontSize: 15, fontWeight: 600, color: "#e8eaf6", margin: "24px 0 16px" }}>Dispute History</div>
          {resolvedDisputes.map(dispute => (
            <div key={dispute.disputeId} style={{
              background: "#1a1d27", border: "1px solid rgba(16,185,129,0.2)",
              borderRadius: 14, padding: "16px 20px", marginBottom: 10,
              display: "flex", justifyContent: "space-between", alignItems: "center",
            }}>
              <div>
                <div style={{ fontSize: 11, color: "#6b7280" }}>Dispute #{dispute.disputeId}</div>
                <div style={{ fontSize: 14, fontWeight: 500, color: "#e8eaf6", marginTop: 2 }}>Escrow {shortAddr(dispute.escrowAddress)}</div>
                <div style={{ fontSize: 12, color: "#6b7280", marginTop: 2 }}>
                  {formatEth(dispute.milestoneAmount)} ETH
                  {dispute.hasVoted ? " — You voted on this dispute" : " — You did not vote"}
                </div>
              </div>
              <span style={{ fontSize: 11, padding: "4px 10px", borderRadius: 20, fontWeight: 600, background: "rgba(16,185,129,0.1)", color: "#10b981", border: "1px solid rgba(16,185,129,0.3)" }}>
                Resolved
              </span>
            </div>
          ))}
        </>
      )}

      <Modal open={stakeOpen} onClose={() => setStakeOpen(false)} title={info?.isActive ? "Add Stake" : "Join Arbitrator Pool"}>
        <div style={{ fontSize: 13, color: "#9ca3cc", marginBottom: 16 }}>
          {info?.isActive ? `Current stake: ${formatEth(info.stake)} ETH` : "Minimum stake: 0.1 ETH"}
        </div>
        <Input label="Amount to Stake (ETH)" value={stakeAmount} onChange={setStakeAmount} placeholder="0.1" type="number" />
        <div style={{ background: "rgba(108,99,255,0.05)", border: "1px solid rgba(108,99,255,0.15)", borderRadius: 8, padding: "10px 14px", fontSize: 12, color: "#9ca3cc", marginBottom: 16 }}>
          Once staked you become eligible for random selection on dispute panels.
          You cannot unstake while assigned to an active unresolved dispute.
        </div>
        <ArchNote>
          Calls <strong>ArbitratorPool.stake()</strong> with ETH value. Minimum stake: 0.1 ETH.
        </ArchNote>
        <TxStatus status={stakeStatus} hash={stakeHash} />
        <div style={{ display: "flex", justifyContent: "flex-end", gap: 8, marginTop: 20 }}>
          <Btn variant="ghost" onClick={() => setStakeOpen(false)}>Cancel</Btn>
          <Btn variant="primary" onClick={handleStake} disabled={stakeStatus === "pending"}>
            {stakeStatus === "pending" ? "Staking..." : "Stake ETH"}
          </Btn>
        </div>
      </Modal>
    </div>
  );
}