import React, { useState } from "react";
import { ethers } from "ethers";
import { useWeb3 } from "../context/Web3Context";
import { useEscrows, EscrowData } from "../hooks/useEscrows";
import { useReputation } from "../hooks/useReputation";
import { ESCROW_ABI, EscrowState, STATE_LABELS } from "../abis/Escrow";
import { shortAddr, formatEth, formatDeadline, isDeadlinePassed } from "../utils/format";
import {
  Badge, Btn, Card, StatCard, ArchNote,
  Tracker, ProgressBar, Input, Modal, TxStatus, Spinner, EmptyState,
} from "../components/UI";

export default function FreelancerPage() {
  const { signer } = useWeb3();
  const { freelancerEscrows, loading, refresh } = useEscrows();
  const { reputation } = useReputation();

  const [submitOpen,     setSubmitOpen]     = useState(false);
  const [selectedEscrow, setSelectedEscrow] = useState<EscrowData | null>(null);
  const [ipfsHash,       setIpfsHash]       = useState("");
  const [submitStatus,   setSubmitStatus]   = useState<"pending"|"success"|"error"|null>(null);
  const [submitHash,     setSubmitHash]     = useState("");

  const [disputeOpen,   setDisputeOpen]   = useState(false);
  const [evidenceHash,  setEvidenceHash]  = useState("");
  const [disputeStatus, setDisputeStatus] = useState<"pending"|"success"|"error"|null>(null);

  const [txStatus, setTxStatus] = useState<Record<string, "pending"|"success"|"error">>({});
  const [txHash,   setTxHash]   = useState<Record<string, string>>({});

  async function handleStartWork(escrow: EscrowData) {
    if (!signer) return;
    const key = escrow.address + "_start";
    setTxStatus(s => ({ ...s, [key]: "pending" }));
    try {
      const contract = new ethers.Contract(escrow.address, ESCROW_ABI, signer);
      const tx = await contract.startWork();
      setTxHash(h => ({ ...h, [key]: tx.hash }));
      await tx.wait();
      setTxStatus(s => ({ ...s, [key]: "success" }));
      refresh();
    } catch (e) {
      setTxStatus(s => ({ ...s, [key]: "error" }));
    }
  }

  async function handleSubmitMilestone() {
    if (!signer || !selectedEscrow) return;
    setSubmitStatus("pending");
    try {
      const contract = new ethers.Contract(selectedEscrow.address, ESCROW_ABI, signer);
      const tx = await contract.submitMilestone(ipfsHash || "ipfs://placeholder-hash");
      setSubmitHash(tx.hash);
      await tx.wait();
      setSubmitStatus("success");
      refresh();
      setTimeout(() => { setSubmitOpen(false); setSubmitStatus(null); setIpfsHash(""); }, 2000);
    } catch (e) {
      setSubmitStatus("error");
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

  const paidCount  = (e: EscrowData) => e.milestones.filter(m => m.paid).length;
  const activeJobs = freelancerEscrows.filter(e => e.currentState !== EscrowState.Completed);

  return (
    <div style={{ padding: 32, maxWidth: 1100, margin: "0 auto" }}>
      <div style={{ marginBottom: 32 }}>
        <div style={{ fontSize: 24, fontWeight: 700, letterSpacing: "-0.5px", marginBottom: 4, color: "#e8eaf6" }}>Freelancer Dashboard</div>
        <div style={{ fontSize: 14, color: "#9ca3cc" }}>Track your jobs, submit milestone deliverables and manage disputes</div>
      </div>

      <div style={{ display: "grid", gridTemplateColumns: "repeat(4,1fr)", gap: 16, marginBottom: 32 }}>
        <StatCard label="Total Earned"   value={`${formatEth(reputation?.totalEarned || BigInt(0))} ETH`} sub="all time" color="#10b981" />
        <StatCard label="Jobs Completed" value={String(reputation?.completedJobsAsFreelancer || 0)}       sub="all time" color="#6c63ff" />
        <StatCard label="Disputes Won"   value={String(reputation?.disputesWonAsFreelancer || 0)}         sub="dispute record" />
        <StatCard label="Active Jobs"    value={String(activeJobs.length)}                                sub="in progress" />
      </div>

      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 16 }}>
        <div style={{ fontSize: 15, fontWeight: 600, color: "#e8eaf6" }}>Your Active Jobs</div>
        <div style={{ fontSize: 12, color: "#6b7280", background: "#21253a", padding: "3px 10px", borderRadius: 20, border: "1px solid #2e3350" }}>
          {freelancerEscrows.length} total
        </div>
      </div>

      {loading ? <Spinner /> : freelancerEscrows.length === 0 ? (
        <EmptyState icon="💼" title="No jobs assigned yet" sub="A client needs to create an escrow naming your wallet address" />
      ) : (
        freelancerEscrows.map(escrow => {
          const startKey   = escrow.address + "_start";
          const ms         = escrow.milestones[escrow.currentMilestoneIndex];
          const isFunded   = escrow.currentState === EscrowState.Funded;
          const isProgress = escrow.currentState === EscrowState.InProgress;
          const isReview   = escrow.currentState === EscrowState.MilestoneReview;
          const isDisputed = escrow.currentState === EscrowState.Disputed;
          const canDispute = isReview && isDeadlinePassed(escrow.reviewDeadline);

          return (
            <Card key={escrow.address} highlighted={isProgress}>
              <Tracker
                steps={["Funded", "Started", "Submit", "Review", "Paid"]}
                current={getTrackerStep(escrow.currentState)}
              />
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", marginBottom: 12 }}>
                <div>
                  <div style={{ fontSize: 15, fontWeight: 600, color: "#e8eaf6", marginBottom: 4 }}>
                    Escrow {shortAddr(escrow.address)}
                  </div>
                  <div style={{ fontSize: 12, color: "#6b7280", display: "flex", gap: 12, flexWrap: "wrap" }}>
                    <span>Client: {shortAddr(escrow.client)}</span>
                    <span>Milestone {escrow.currentMilestoneIndex + 1} of {escrow.milestones.length}</span>
                    {ms && <span style={{ color: "#10b981" }}>{formatEth(ms.amount)} ETH due on approval</span>}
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
                <ProgressBar value={paidCount(escrow)} max={escrow.milestones.length} />
              </div>

              <div style={{ display: "flex", gap: 8, flexWrap: "wrap", paddingTop: 14, borderTop: "1px solid #2e3350" }}>
                {isFunded && (
                  <Btn variant="primary" small onClick={() => handleStartWork(escrow)} disabled={txStatus[startKey] === "pending"}>
                    {txStatus[startKey] === "pending" ? "Starting..." : "Start Work"}
                  </Btn>
                )}
                {isProgress && (
                  <Btn variant="primary" small onClick={() => { setSelectedEscrow(escrow); setSubmitOpen(true); }}>
                    Submit Milestone
                  </Btn>
                )}
                {isReview && !canDispute && <Btn variant="ghost" small disabled>Awaiting Client Review</Btn>}
                {canDispute && (
                  <Btn variant="danger" small onClick={() => { setSelectedEscrow(escrow); setDisputeOpen(true); }}>
                    Raise Dispute (Deadline Passed)
                  </Btn>
                )}
                {isDisputed && <Btn variant="ghost" small disabled>Awaiting Arbitrator Verdict</Btn>}
              </div>

              {txStatus[startKey] && <TxStatus status={txStatus[startKey]} hash={txHash[startKey]} />}

              {isFunded && (
                <ArchNote>
                  Calls <strong>Escrow.startWork()</strong> — confirms your acceptance of the job terms.
                </ArchNote>
              )}
              {isProgress && (
                <ArchNote>
                  Upload deliverable to IPFS then call <strong>Escrow.submitMilestone(hash)</strong>.
                  Client has 7 days to approve or reject.
                </ArchNote>
              )}
            </Card>
          );
        })
      )}

      {reputation && (
        <div style={{ borderTop: "1px solid #2e3350", paddingTop: 24, marginTop: 8 }}>
          <div style={{ fontSize: 12, fontWeight: 600, color: "#9ca3cc", textTransform: "uppercase", letterSpacing: ".05em", marginBottom: 12 }}>
            On-Chain Reputation
          </div>
          <div style={{ display: "grid", gridTemplateColumns: "repeat(3,1fr)", gap: 10 }}>
            {[
              { val: reputation.completedJobsAsFreelancer, label: "Jobs Completed" },
              { val: formatEth(reputation.totalEarned),    label: "ETH Earned" },
              { val: reputation.disputesWonAsFreelancer,   label: "Disputes Won" },
            ].map(({ val, label }) => (
              <div key={label} style={{ background: "#21253a", borderRadius: 8, padding: "10px 12px", textAlign: "center" }}>
                <div style={{ fontSize: 18, fontWeight: 700, color: "#6c63ff" }}>{String(val)}</div>
                <div style={{ fontSize: 10, color: "#6b7280", marginTop: 2 }}>{label}</div>
              </div>
            ))}
          </div>
          <ArchNote>
            All figures sourced live from <strong>ReputationRegistry.getReputation(address)</strong>.
            Permanently on-chain.
          </ArchNote>
        </div>
      )}

      <Modal open={submitOpen} onClose={() => setSubmitOpen(false)} title={`Submit Milestone ${selectedEscrow ? selectedEscrow.currentMilestoneIndex + 1 : ""}`}>
        <div style={{ fontSize: 13, color: "#9ca3cc", marginBottom: 16 }}>
          {selectedEscrow && `Escrow ${shortAddr(selectedEscrow.address)} — ${formatEth(selectedEscrow.milestones[selectedEscrow.currentMilestoneIndex]?.amount || BigInt(0))} ETH due on approval`}
        </div>
        <div style={{ border: "2px dashed #2e3350", borderRadius: 10, padding: 20, textAlign: "center", marginBottom: 12, background: "rgba(108,99,255,0.03)" }}>
          <div style={{ fontSize: 24, marginBottom: 8, opacity: .5 }}>📎</div>
          <div style={{ fontSize: 13, color: "#9ca3cc" }}>Upload deliverable files to IPFS</div>
          <div style={{ fontSize: 11, color: "#6b7280", marginTop: 4 }}>Files go to IPFS. Only the content hash is stored on-chain.</div>
        </div>
        <Input label="IPFS Hash" value={ipfsHash} onChange={setIpfsHash} placeholder="ipfs://Qm..." />
        <ArchNote>
          Calls <strong>Escrow.submitMilestone(ipfsHash)</strong>. Hash recorded on-chain.
          Client has 7 days to approve or reject.
        </ArchNote>
        <TxStatus status={submitStatus} hash={submitHash} />
        <div style={{ display: "flex", justifyContent: "flex-end", gap: 8, marginTop: 20 }}>
          <Btn variant="ghost" onClick={() => setSubmitOpen(false)}>Cancel</Btn>
          <Btn variant="primary" onClick={handleSubmitMilestone} disabled={submitStatus === "pending"}>
            {submitStatus === "pending" ? "Submitting..." : "Submit to Blockchain"}
          </Btn>
        </div>
      </Modal>

      <Modal open={disputeOpen} onClose={() => setDisputeOpen(false)} title="Raise a Dispute">
        <Input label="Evidence IPFS Hash" value={evidenceHash} onChange={setEvidenceHash} placeholder="ipfs://Qm..." />
        <div style={{ background: "rgba(245,158,11,0.1)", border: "1px solid rgba(245,158,11,0.3)", borderRadius: 8, padding: "10px 14px", fontSize: 12, color: "#f59e0b", marginBottom: 16 }}>
          You can raise a dispute because the client review deadline has passed.
        </div>
        <ArchNote>
          Calls <strong>Escrow.raiseDispute(evidenceHash)</strong>. Panel selected from <strong>ArbitratorPool</strong>.
          Majority verdict auto-executes.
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