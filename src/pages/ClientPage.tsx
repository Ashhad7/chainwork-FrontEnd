import React, { useState } from "react";
import { ethers } from "ethers";
import { useWeb3 } from "../context/Web3Context";
import { useEscrows, EscrowData } from "../hooks/useEscrows";
import { useReputation } from "../hooks/useReputation";
import { ESCROW_ABI, EscrowState, STATE_LABELS } from "../abis/Escrow";
import { shortAddr, formatEth, formatDeadline, isDeadlinePassed } from "../utils/format";
import {
  Badge, Btn, Card, StatCard, ArchNote,
  Tracker, ProgressBar, Input, Textarea, Modal, TxStatus, Spinner, EmptyState,
} from "../components/UI";

export default function ClientPage() {
  const { signer, factoryContract } = useWeb3();
  const { clientEscrows, loading, refresh } = useEscrows();
  const { reputation } = useReputation();

  const [postOpen,       setPostOpen]       = useState(false);
  const [freelancerAddr, setFreelancerAddr] = useState("");
  const [jobBrief,       setJobBrief]       = useState("");
  const [milestones,     setMilestones]     = useState([{ desc: "", amount: "" }]);
  const [postStatus,     setPostStatus]     = useState<"pending"|"success"|"error"|null>(null);
  const [postHash,       setPostHash]       = useState("");

  const [disputeOpen,    setDisputeOpen]    = useState(false);
  const [selectedEscrow, setSelectedEscrow] = useState<EscrowData | null>(null);
  const [evidenceHash,   setEvidenceHash]   = useState("");
  const [disputeStatus,  setDisputeStatus]  = useState<"pending"|"success"|"error"|null>(null);

  const [txStatus, setTxStatus] = useState<Record<string, "pending"|"success"|"error">>({});
  const [txHash,   setTxHash]   = useState<Record<string, string>>({});

async function handlePostJob() {
  if (!factoryContract || !signer) return;
  setPostStatus("pending");
  try {
    const amounts = milestones.map(m => ethers.parseEther(m.amount || "0"));
    const hashes  = milestones.map(m => m.desc || "ipfs://placeholder");

    // Step 1 - create the escrow (no ETH sent here)
    const createTx = await factoryContract.createEscrow(freelancerAddr, amounts, hashes);
    const receipt  = await createTx.wait();

    // Step 2 - get the new escrow address from the event
    const event = receipt.logs
      .map((log: any) => { try { return factoryContract.interface.parseLog(log); } catch { return null; } })
      .find((e: any) => e && e.name === "EscrowCreated");

    if (!event) throw new Error("EscrowCreated event not found");

    const escrowAddress = event.args.escrowAddress;
    const total = amounts.reduce((a: bigint, b: bigint) => a + b, BigInt(0));

    // Step 3 - fund the escrow
    const { Contract } = await import("ethers");
    const escrowContract = new Contract(escrowAddress, ["function fund() external payable"], signer);
    const fundTx = await escrowContract.fund({ value: total });
    setPostHash(fundTx.hash);
    await fundTx.wait();

    setPostStatus("success");
    refresh();
    setTimeout(() => { setPostOpen(false); setPostStatus(null); }, 2000);
  } catch (e: any) {
    console.error(e);
    setPostStatus("error");
  }
}

  async function handleApprove(escrow: EscrowData) {
    if (!signer) return;
    const key = escrow.address + "_approve";
    setTxStatus(s => ({ ...s, [key]: "pending" }));
    try {
      const contract = new ethers.Contract(escrow.address, ESCROW_ABI, signer);
      const tx = await contract.approveMilestone();
      setTxHash(h => ({ ...h, [key]: tx.hash }));
      await tx.wait();
      setTxStatus(s => ({ ...s, [key]: "success" }));
      refresh();
    } catch (e) {
      setTxStatus(s => ({ ...s, [key]: "error" }));
    }
  }

  async function handleReject(escrow: EscrowData) {
    if (!signer) return;
    const key = escrow.address + "_reject";
    setTxStatus(s => ({ ...s, [key]: "pending" }));
    try {
      const contract = new ethers.Contract(escrow.address, ESCROW_ABI, signer);
      const tx = await contract.rejectMilestone();
      setTxHash(h => ({ ...h, [key]: tx.hash }));
      await tx.wait();
      setTxStatus(s => ({ ...s, [key]: "success" }));
      refresh();
    } catch (e) {
      setTxStatus(s => ({ ...s, [key]: "error" }));
    }
  }

  async function handleRaiseDispute() {
    if (!signer || !selectedEscrow) return;
    setDisputeStatus("pending");
    try {
      const contract = new ethers.Contract(selectedEscrow.address, ESCROW_ABI, signer);
      const tx = await contract.raiseDispute(evidenceHash || "ipfs://evidence-placeholder");
      await tx.wait();
      setDisputeStatus("success");
      refresh();
      setTimeout(() => { setDisputeOpen(false); setDisputeStatus(null); }, 2000);
    } catch (e) {
      setDisputeStatus("error");
    }
  }

  async function handleFund(escrow: EscrowData) {
  if (!signer) return;
  const key = escrow.address + "_fund";
  setTxStatus(s => ({ ...s, [key]: "pending" }));
  try {
    const total = escrow.milestones.reduce(
      (sum, ms) => sum + ms.amount, BigInt(0)
    );
    const contract = new ethers.Contract(escrow.address, ESCROW_ABI, signer);
    const tx = await contract.fund({ value: total });
    setTxHash(h => ({ ...h, [key]: tx.hash }));
    await tx.wait();
    setTxStatus(s => ({ ...s, [key]: "success" }));
    refresh();
  } catch (e: any) {
    console.error(e);
    setTxStatus(s => ({ ...s, [key]: "error" }));
    // Show specific error if insufficient funds
    if (e?.message?.includes("insufficient funds")) {
      alert("Insufficient Sepolia ETH. You need more test ETH to fund this escrow. Visit https://www.alchemy.com/faucets/ethereum-sepolia to get more.");
    }
  }
}

  function getStateBadge(state: EscrowState) {
    const map: Record<number, any> = {
      0: "waiting", 1: "funded", 2: "progress",
      3: "review",  4: "disputed", 5: "resolved", 6: "completed",
    };
    return <Badge variant={map[state] || "waiting"}>{STATE_LABELS[state]}</Badge>;
  }

  function getTrackerStep(state: EscrowState): number {
    const map: Record<number, number> = { 0: 0, 1: 1, 2: 2, 3: 3, 4: 3, 5: 3, 6: 4 };
    return map[state] ?? 0;
  }

  const paidCount   = (e: EscrowData) => e.milestones.filter(m => m.paid).length;
  const activeJobs  = clientEscrows.filter(e => e.currentState !== EscrowState.Completed);
  const totalLocked = clientEscrows.reduce((sum, e) => sum + e.totalLocked, BigInt(0));

  return (
    <div style={{ padding: 32, maxWidth: 1100, margin: "0 auto" }}>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", marginBottom: 32 }}>
        <div>
          <div style={{ fontSize: 24, fontWeight: 700, letterSpacing: "-0.5px", marginBottom: 4, color: "#e8eaf6" }}>Client Dashboard</div>
          <div style={{ fontSize: 14, color: "#9ca3cc" }}>Manage your jobs, fund escrows and review milestone submissions</div>
        </div>
        <Btn variant="primary" onClick={() => setPostOpen(true)}>+ Post New Job</Btn>
      </div>

      <div style={{ display: "grid", gridTemplateColumns: "repeat(4,1fr)", gap: 16, marginBottom: 32 }}>
        <StatCard label="Active Jobs"    value={String(activeJobs.length)}                          sub="on Sepolia testnet" />
        <StatCard label="Total Locked"  value={`${formatEth(totalLocked)} ETH`}                   sub="in escrow contracts" />
        <StatCard label="Jobs Completed" value={String(reputation?.completedJobsAsClient || 0)}    sub="all time" color="#10b981" />
        <StatCard label="Total Spent"   value={`${formatEth(reputation?.totalSpent || BigInt(0))} ETH`} sub="across all jobs" color="#6c63ff" />
      </div>

      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 16 }}>
        <div style={{ fontSize: 15, fontWeight: 600, color: "#e8eaf6" }}>Your Jobs</div>
        <div style={{ fontSize: 12, color: "#6b7280", background: "#21253a", padding: "3px 10px", borderRadius: 20, border: "1px solid #2e3350" }}>
          {clientEscrows.length} total
        </div>
      </div>

      {loading ? <Spinner /> : clientEscrows.length === 0 ? (
        <EmptyState icon="📋" title="No jobs yet" sub="Post your first job to get started" />
      ) : (
        clientEscrows.map(escrow => {
          const approveKey = escrow.address + "_approve";
          const rejectKey  = escrow.address + "_reject";
          const isReview   = escrow.currentState === EscrowState.MilestoneReview;
          const isDisputed = escrow.currentState === EscrowState.Disputed;
          const ms         = escrow.milestones[escrow.currentMilestoneIndex];

          return (
            <Card key={escrow.address} highlighted={isReview}>
              <Tracker
                steps={["Created", "Funded", "In Progress", "Review", "Complete"]}
                current={getTrackerStep(escrow.currentState)}
              />
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", marginBottom: 12 }}>
                <div>
                  <div style={{ fontSize: 15, fontWeight: 600, color: "#e8eaf6", marginBottom: 4 }}>
                    Escrow {shortAddr(escrow.address)}
                  </div>
                  <div style={{ fontSize: 12, color: "#6b7280", display: "flex", gap: 12, flexWrap: "wrap" }}>
                    <span>Freelancer: {shortAddr(escrow.freelancer)}</span>
                    <span>Milestone {escrow.currentMilestoneIndex + 1} of {escrow.milestones.length}</span>
                    {ms && <span>{formatEth(ms.amount)} ETH due</span>}
                    {isReview && <span style={{ color: "#f59e0b" }}>{formatDeadline(escrow.reviewDeadline)}</span>}
                  </div>
                </div>
                {getStateBadge(escrow.currentState)}
              </div>

              <div style={{ marginBottom: 10 }}>
                <div style={{ display: "flex", justifyContent: "space-between", fontSize: 11, color: "#6b7280", marginBottom: 5 }}>
                  <span>Milestone progress</span>
                  <span>{paidCount(escrow)} / {escrow.milestones.length}</span>
                </div>
                <ProgressBar
                  value={paidCount(escrow)}
                  max={escrow.milestones.length}
                  color={escrow.currentState === EscrowState.Completed ? "#10b981" : undefined}
                />
              </div>

              {isReview && ms?.deliverableHash && (
                <div style={{ background: "#21253a", border: "1px solid #2e3350", borderRadius: 10, padding: 14, marginBottom: 10 }}>
                  <div style={{ fontSize: 12, fontWeight: 600, color: "#9ca3cc", marginBottom: 6 }}>Submitted deliverable</div>
                  <div style={{ fontSize: 11, color: "#6b7280", fontFamily: "monospace", wordBreak: "break-all" }}>{ms.deliverableHash}</div>
                </div>
              )}

              <div style={{ display: "flex", gap: 8, flexWrap: "wrap", paddingTop: 14, borderTop: "1px solid #2e3350" }}>
                {isReview && (
                  <>
                    <Btn variant="success" small onClick={() => handleApprove(escrow)} disabled={txStatus[approveKey] === "pending"}>
                      {txStatus[approveKey] === "pending" ? "Approving..." : "Approve Milestone"}
                    </Btn>
                    <Btn variant="danger" small onClick={() => handleReject(escrow)} disabled={txStatus[rejectKey] === "pending"}>
                      {txStatus[rejectKey] === "pending" ? "Rejecting..." : "Reject Milestone"}
                    </Btn>
                    <Btn variant="ghost" small onClick={() => { setSelectedEscrow(escrow); setDisputeOpen(true); }}>
                      Raise Dispute
                    </Btn>
                  </>
                )}
                {escrow.currentState === EscrowState.Created && (
  <>
    <Btn variant="primary" small onClick={() => handleFund(escrow)}
      disabled={txStatus[escrow.address + "_fund"] === "pending"}>
      {txStatus[escrow.address + "_fund"] === "pending" ? "Funding..." : "Fund Escrow"}
    </Btn>
    {txStatus[escrow.address + "_fund"] && (
      <TxStatus
        status={txStatus[escrow.address + "_fund"]}
        hash={txHash[escrow.address + "_fund"]}
      />
    )}
  </>
)}
{isDisputed && <Btn variant="ghost" small disabled>Awaiting Arbitrator Vote</Btn>}
{escrow.currentState === EscrowState.InProgress && <Btn variant="ghost" small disabled>Waiting for Freelancer Submission</Btn>}
{escrow.currentState === EscrowState.Funded     && <Btn variant="ghost" small disabled>Waiting for Freelancer to Start</Btn>}
              </div>

              {(txStatus[approveKey] || txStatus[rejectKey]) && (
                <TxStatus status={txStatus[approveKey] || txStatus[rejectKey]} hash={txHash[approveKey] || txHash[rejectKey]} />
              )}

              {isReview && (
                <ArchNote>
                  Approve calls <strong>Escrow.approveMilestone()</strong> — releases ETH to freelancer instantly.
                  Reject unlocks <strong>raiseDispute()</strong> for either party.
                </ArchNote>
              )}
              {isDisputed && (
                <ArchNote>
                  <strong>ArbitratorPool</strong> has selected 3 staked arbitrators. They read evidence from IPFS
                  and call <strong>castVote()</strong>. Majority auto-resolves.
                </ArchNote>
              )}
            </Card>
          );
        })
      )}

      <Modal open={postOpen} onClose={() => setPostOpen(false)} title="Post a New Job">
        <Input label="Freelancer Wallet Address" value={freelancerAddr} onChange={setFreelancerAddr} placeholder="0x..." />
        <Textarea label="Job Brief" value={jobBrief} onChange={setJobBrief} placeholder="Describe the full job scope, requirements and acceptance criteria..." />
        <div style={{ fontSize: 12, fontWeight: 500, color: "#9ca3cc", marginBottom: 10, textTransform: "uppercase", letterSpacing: ".04em" }}>Milestones</div>
        {milestones.map((ms, i) => (
          <div key={i} style={{ display: "grid", gridTemplateColumns: "1fr 130px 36px", gap: 8, marginBottom: 8, alignItems: "end" }}>
            <input
              placeholder={`Milestone ${i + 1} description`}
              value={ms.desc}
              onChange={e => setMilestones(prev => prev.map((m, j) => j === i ? { ...m, desc: e.target.value } : m))}
              style={{ background: "#21253a", border: "1px solid #2e3350", borderRadius: 8, padding: "10px 14px", fontSize: 13, color: "#e8eaf6", fontFamily: "inherit", outline: "none" }}
            />
            <input
              placeholder="0.20 ETH"
              value={ms.amount}
              onChange={e => setMilestones(prev => prev.map((m, j) => j === i ? { ...m, amount: e.target.value } : m))}
              style={{ background: "#21253a", border: "1px solid #2e3350", borderRadius: 8, padding: "10px 14px", fontSize: 13, color: "#e8eaf6", fontFamily: "inherit", outline: "none" }}
            />
            <button
              onClick={() => setMilestones(prev => prev.filter((_, j) => j !== i))}
              style={{ width: 36, height: 38, borderRadius: 8, border: "1px solid #2e3350", background: "transparent", color: "#6b7280", cursor: "pointer", fontSize: 16 }}
            >x</button>
          </div>
        ))}
        <div onClick={() => setMilestones(prev => [...prev, { desc: "", amount: "" }])}
          style={{ color: "#6c63ff", fontSize: 12, cursor: "pointer", marginBottom: 16 }}>
          + Add milestone
        </div>
        <ArchNote>
          Calls <strong>EscrowFactory.createEscrow()</strong> — deploys a new Escrow contract and locks total ETH.
        </ArchNote>
        <TxStatus status={postStatus} hash={postHash} />
        <div style={{ display: "flex", justifyContent: "flex-end", gap: 8, marginTop: 20 }}>
          <Btn variant="ghost" onClick={() => setPostOpen(false)}>Cancel</Btn>
          <Btn variant="primary" onClick={handlePostJob} disabled={postStatus === "pending"}>
            {postStatus === "pending" ? "Creating..." : "Create Escrow and Fund"}
          </Btn>
        </div>
      </Modal>

      <Modal open={disputeOpen} onClose={() => setDisputeOpen(false)} title="Raise a Dispute">
        <div style={{ fontSize: 13, color: "#9ca3cc", marginBottom: 16 }}>
          Escrow: {selectedEscrow ? shortAddr(selectedEscrow.address) : ""}
        </div>
        <Input label="Evidence IPFS Hash" value={evidenceHash} onChange={setEvidenceHash} placeholder="ipfs://Qm..." />
        <div style={{ background: "rgba(245,158,11,0.1)", border: "1px solid rgba(245,158,11,0.3)", borderRadius: 8, padding: "10px 14px", fontSize: 12, color: "#f59e0b", marginBottom: 16 }}>
          Once raised, 3 staked arbitrators will be randomly selected to review evidence and vote.
        </div>
        <ArchNote>
          Calls <strong>Escrow.raiseDispute(evidenceHash)</strong>. Panel selected from <strong>ArbitratorPool</strong>.
          Majority verdict executes automatically.
        </ArchNote>
        <TxStatus status={disputeStatus} />
        <div style={{ display: "flex", justifyContent: "flex-end", gap: 8, marginTop: 20 }}>
          <Btn variant="ghost" onClick={() => setDisputeOpen(false)}>Cancel</Btn>
          <Btn variant="danger" onClick={handleRaiseDispute} disabled={disputeStatus === "pending"}>
            {disputeStatus === "pending" ? "Raising..." : "Raise Dispute"}
          </Btn>
        </div>
      </Modal>
    </div>
  );
}