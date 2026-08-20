import { useState, useEffect, useCallback } from "react";
import { ethers } from "ethers";
import { useWeb3 } from "../context/Web3Context";
import { ESCROW_ABI, EscrowState } from "../abis/Escrow";

export interface Milestone {
  amount: bigint;
  briefHash: string;
  deliverableHash: string;
  approved: boolean;
  paid: boolean;
  disputed: boolean;
}

export interface EscrowData {
  address: string;
  client: string;
  freelancer: string;
  currentState: EscrowState;
  currentMilestoneIndex: number;
  reviewDeadline: number;
  disputeId: number;
  disputeEvidenceHash: string;
  totalLocked: bigint;
  milestones: Milestone[];
  role: "client" | "freelancer";
}

export function useEscrows() {
  const { address, signer, factoryContract } = useWeb3();
  const [clientEscrows,     setClientEscrows]     = useState<EscrowData[]>([]);
  const [freelancerEscrows, setFreelancerEscrows] = useState<EscrowData[]>([]);
  const [loading, setLoading] = useState(false);
  const [error,   setError]   = useState<string | null>(null);

  const loadEscrow = useCallback(async (
    addr: string,
    role: "client" | "freelancer"
  ): Promise<EscrowData | null> => {
    if (!signer) return null;
    try {
      const contract = new ethers.Contract(addr, ESCROW_ABI, signer);
      const [
        client, freelancer, currentState,
        currentMilestoneIndex, reviewDeadline,
        disputeId, disputeEvidenceHash, totalLocked,
        milestoneCount,
      ] = await Promise.all([
        contract.client(),
        contract.freelancer(),
        contract.currentState(),
        contract.currentMilestoneIndex(),
        contract.reviewDeadline(),
        contract.disputeId(),
        contract.disputeEvidenceHash(),
        contract.totalLocked(),
        contract.milestoneCount(),
      ]);

      const milestones: Milestone[] = [];
      for (let i = 0; i < Number(milestoneCount); i++) {
        const ms = await contract.getMilestone(i);
        milestones.push({
          amount:          ms.amount,
          briefHash:       ms.briefHash,
          deliverableHash: ms.deliverableHash,
          approved:        ms.approved,
          paid:            ms.paid,
          disputed:        ms.disputed,
        });
      }

      return {
        address: addr,
        client,
        freelancer,
        currentState:          Number(currentState),
        currentMilestoneIndex: Number(currentMilestoneIndex),
        reviewDeadline:        Number(reviewDeadline),
        disputeId:             Number(disputeId),
        disputeEvidenceHash,
        totalLocked,
        milestones,
        role,
      };
    } catch (e) {
      console.error("Failed to load escrow", addr, e);
      return null;
    }
  }, [signer]);

  const refresh = useCallback(async () => {
    if (!factoryContract || !address) return;
    setLoading(true);
    setError(null);
    try {
      const [clientAddrs, freelancerAddrs] = await Promise.all([
        factoryContract.getEscrowsByClient(address),
        factoryContract.getEscrowsByFreelancer(address),
      ]);

      const clientData     = (await Promise.all(
        clientAddrs.map((a: string) => loadEscrow(a, "client"))
      )).filter(Boolean) as EscrowData[];

      const freelancerData = (await Promise.all(
        freelancerAddrs.map((a: string) => loadEscrow(a, "freelancer"))
      )).filter(Boolean) as EscrowData[];

      setClientEscrows(clientData);
      setFreelancerEscrows(freelancerData);
    } catch (e: any) {
      setError(e.message);
    } finally {
      setLoading(false);
    }
  }, [factoryContract, address, loadEscrow]);

  useEffect(() => { refresh(); }, [refresh]);

  return { clientEscrows, freelancerEscrows, loading, error, refresh };
}