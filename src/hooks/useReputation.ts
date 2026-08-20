import { useState, useEffect, useCallback } from "react";
import { useWeb3 } from "../context/Web3Context";

export interface Reputation {
  completedJobsAsClient:     number;
  completedJobsAsFreelancer: number;
  disputesRaisedAgainst:     number;
  disputesWonAsClient:       number;
  disputesWonAsFreelancer:   number;
  totalEarned:               bigint;
  totalSpent:                bigint;
}

export function useReputation(targetAddress?: string) {
  const { address, registryContract } = useWeb3();
  const [reputation, setReputation]   = useState<Reputation | null>(null);
  const [loading,    setLoading]      = useState(false);

  const lookupAddress = targetAddress || address;

  const refresh = useCallback(async () => {
    if (!registryContract || !lookupAddress) return;
    setLoading(true);
    try {
      const rep = await registryContract.getReputation(lookupAddress);
      setReputation({
        completedJobsAsClient:     Number(rep.completedJobsAsClient),
        completedJobsAsFreelancer: Number(rep.completedJobsAsFreelancer),
        disputesRaisedAgainst:     Number(rep.disputesRaisedAgainst),
        disputesWonAsClient:       Number(rep.disputesWonAsClient),
        disputesWonAsFreelancer:   Number(rep.disputesWonAsFreelancer),
        totalEarned:               rep.totalEarned,
        totalSpent:                rep.totalSpent,
      });
    } catch (e) {
      console.error("Failed to load reputation", e);
    } finally {
      setLoading(false);
    }
  }, [registryContract, lookupAddress]);

  useEffect(() => { refresh(); }, [refresh]);

  return { reputation, loading, refresh };
}