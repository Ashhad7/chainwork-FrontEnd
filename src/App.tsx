import React, { useState, useEffect } from "react";
import { Web3Provider, useWeb3 } from "./context/Web3Context";
import Navbar from "./components/Navbar";
import ConnectPage from "./pages/ConnectPage";
import ClientPage from "./pages/ClientPage";
import FreelancerPage from "./pages/FreelancerPage";
import ArbitratorPage from "./pages/ArbitratorPage";
import { useEscrows } from "./hooks/useEscrows";
import { useArbitrator } from "./hooks/useArbitrator";

function AppInner() {
  const { isConnected, isCorrectNetwork } = useWeb3();
  const { clientEscrows, freelancerEscrows } = useEscrows();
  const { info: arbInfo } = useArbitrator();

  const showClient     = isConnected && isCorrectNetwork;
  const showFreelancer = isConnected && isCorrectNetwork;
  const showArbitrator = isConnected && isCorrectNetwork;

  const [activeTab, setActiveTab] = useState("client");

  useEffect(() => {
    if (arbInfo?.isActive && freelancerEscrows.length === 0 && clientEscrows.length === 0) {
      setActiveTab("arbitrator");
    } else if (freelancerEscrows.length > 0 && clientEscrows.length === 0) {
      setActiveTab("freelancer");
    }
  }, [clientEscrows.length, freelancerEscrows.length, arbInfo?.isActive]);

  if (!isConnected || !isCorrectNetwork) {
    return (
      <>
        <Navbar
          activeTab={activeTab}
          setActiveTab={setActiveTab}
          showClient={false}
          showFreelancer={false}
          showArbitrator={false}
        />
        <ConnectPage />
      </>
    );
  }

  return (
    <>
      <Navbar
        activeTab={activeTab}
        setActiveTab={setActiveTab}
        showClient={showClient}
        showFreelancer={showFreelancer}
        showArbitrator={showArbitrator}
      />
      {activeTab === "client"     && <ClientPage />}
      {activeTab === "freelancer" && <FreelancerPage />}
      {activeTab === "arbitrator" && <ArbitratorPage />}
    </>
  );
}

export default function App() {
  return (
    <Web3Provider>
      <AppInner />
    </Web3Provider>
  );
}