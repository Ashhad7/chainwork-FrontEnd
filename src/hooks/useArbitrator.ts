import { useState, useEffect, useCallback } from "react";
import { useWeb3 } from "../context/Web3Context";

export interface ArbitratorInfo {
  stake: bigint;
  isActive: boolean;
  disputesParticipated: number;
  disputesVotedWithMajority: number;
}

export interface DisputeInfo {
  disputeId: number;
  escrowAddress: string;
  milestoneIndex: number;
  clientVotes: number;
  freelancerVotes: number;
  votingDeadline: number;
  resolved: boolean;
  client: string;
  freelancer: string;
  milestoneAmount: bigint;
  panel: string[];
  hasVoted: boolean;
}

export function useArbitrator() {
  const { address, poolContract } = useWeb3();
  const [info,     setInfo]     = useState<ArbitratorInfo | null>(null);
  const [disputes, setDisputes] = useState<DisputeInfo[]>([]);
  const [loading,  setLoading]  = useState(false);

  const refresh = useCallback(async () => {
    if (!poolContract || !address) return;
    setLoading(true);
    try {
      const arbInfo = await poolContract.arbitrators(address);
      const parsed: ArbitratorInfo = {
        stake:                     arbInfo.stake,
        isActive:                  arbInfo.isActive,
        disputesParticipated:      Number(arbInfo.disputesParticipated),
        disputesVotedWithMajority: Number(arbInfo.disputesVotedWithMajority),
      };
      setInfo(parsed);

      if (arbInfo.isActive) {
        const count = await poolContract.disputeCounter();
        const found: DisputeInfo[] = [];

        for (let i = 1; i <= Number(count); i++) {
          const panel = await poolContract.getPanel(i);
          const isOnPanel = panel
            .map((p: string) => p.toLowerCase())
            .includes(address.toLowerCase());
          if (!isOnPanel) continue;

          const d     = await poolContract.disputes(i);
          const voted = await poolContract.hasVoted(i, address);

          found.push({
            disputeId:       i,
            escrowAddress:   d.escrowAddress,
            milestoneIndex:  Number(d.milestoneIndex),
            clientVotes:     Number(d.clientVotes),
            freelancerVotes: Number(d.freelancerVotes),
            votingDeadline:  Number(d.votingDeadline),
            resolved:        d.resolved,
            client:          d.client,
            freelancer:      d.freelancer,
            milestoneAmount: d.milestoneAmount,
            panel,
            hasVoted:        voted,
          });
        }
        setDisputes(found);
      }
    } catch (e) {
      console.error("Failed to load arbitrator data", e);
    } finally {
      setLoading(false);
    }
  }, [poolContract, address]);

  useEffect(() => { refresh(); }, [refresh]);

  return { info, disputes, loading, refresh };
}