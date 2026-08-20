import React, { ReactNode } from "react";

type BadgeVariant = "review" | "disputed" | "completed" | "progress" | "waiting" | "funded" | "resolved";

const BADGE_STYLES: Record<BadgeVariant, React.CSSProperties> = {
  review:    { background: "rgba(245,158,11,0.1)",  color: "#f59e0b", border: "1px solid rgba(245,158,11,0.3)" },
  disputed:  { background: "rgba(239,68,68,0.1)",   color: "#ef4444", border: "1px solid rgba(239,68,68,0.3)" },
  completed: { background: "rgba(16,185,129,0.1)",  color: "#10b981", border: "1px solid rgba(16,185,129,0.3)" },
  progress:  { background: "rgba(59,130,246,0.1)",  color: "#3b82f6", border: "1px solid rgba(59,130,246,0.3)" },
  waiting:   { background: "#21253a",               color: "#6b7280", border: "1px solid #2e3350" },
  funded:    { background: "rgba(139,92,246,0.1)",  color: "#8b5cf6", border: "1px solid rgba(139,92,246,0.3)" },
  resolved:  { background: "rgba(16,185,129,0.1)",  color: "#10b981", border: "1px solid rgba(16,185,129,0.3)" },
};

export function Badge({ variant, children }: { variant: BadgeVariant; children: ReactNode }) {
  return (
    <span style={{ ...BADGE_STYLES[variant], fontSize: 11, padding: "4px 10px", borderRadius: 20, fontWeight: 600, whiteSpace: "nowrap" }}>
      {children}
    </span>
  );
}

type BtnVariant = "primary" | "ghost" | "danger" | "success";

export function Btn({
  variant = "ghost", onClick, children, disabled = false, small = false,
}: {
  variant?: BtnVariant; onClick?: () => void;
  children: ReactNode; disabled?: boolean; small?: boolean;
}) {
  const base: React.CSSProperties = {
    display: "inline-flex", alignItems: "center", gap: 6,
    padding: small ? "6px 12px" : "9px 18px",
    borderRadius: 9, fontSize: small ? 12 : 13, fontWeight: 500,
    cursor: disabled ? "not-allowed" : "pointer",
    border: "none", fontFamily: "inherit", transition: "all .15s",
    opacity: disabled ? 0.4 : 1, pointerEvents: disabled ? "none" : "auto",
  };
  const variants: Record<BtnVariant, React.CSSProperties> = {
    primary: { background: "#6c63ff", color: "#fff" },
    ghost:   { background: "transparent", color: "#9ca3cc", border: "1px solid #2e3350" },
    danger:  { background: "transparent", color: "#ef4444", border: "1px solid rgba(239,68,68,0.3)" },
    success: { background: "transparent", color: "#10b981", border: "1px solid rgba(16,185,129,0.3)" },
  };
  return (
    <button style={{ ...base, ...variants[variant] }} onClick={onClick} disabled={disabled}>
      {children}
    </button>
  );
}

export function Card({ children, highlighted = false }: { children: ReactNode; highlighted?: boolean }) {
  return (
    <div style={{
      background: "#1a1d27",
      border: highlighted ? "1px solid #6c63ff" : "1px solid #2e3350",
      boxShadow: highlighted ? "0 0 0 1px #6c63ff, 0 8px 32px rgba(108,99,255,0.15)" : undefined,
      borderRadius: 14, padding: "20px 24px", marginBottom: 12,
    }}>
      {children}
    </div>
  );
}

export function StatCard({ label, value, sub, color }: { label: string; value: string; sub?: string; color?: string }) {
  return (
    <div style={{
      background: "#1a1d27", border: "1px solid #2e3350",
      borderRadius: 14, padding: "20px 24px", position: "relative", overflow: "hidden",
    }}>
      <div style={{ position: "absolute", top: 0, left: 0, right: 0, height: 2, background: "linear-gradient(90deg,#6c63ff,#8b5cf6)" }} />
      <div style={{ fontSize: 11, color: "#6b7280", fontWeight: 500, textTransform: "uppercase", letterSpacing: ".05em", marginBottom: 8 }}>{label}</div>
      <div style={{ fontSize: 26, fontWeight: 700, letterSpacing: "-1px", marginBottom: 4, color: color || "#e8eaf6" }}>{value}</div>
      {sub && <div style={{ fontSize: 12, color: "#6b7280" }}>{sub}</div>}
    </div>
  );
}

export function ArchNote({ children }: { children: ReactNode }) {
  return (
    <div style={{
      display: "flex", alignItems: "flex-start", gap: 8,
      background: "rgba(108,99,255,0.05)",
      border: "1px solid rgba(108,99,255,0.15)",
      borderRadius: 8, padding: "10px 12px", marginTop: 12,
      fontSize: 11, color: "#9ca3cc", lineHeight: 1.6,
    }}>
      <span style={{ color: "#6c63ff", fontSize: 13, flexShrink: 0 }}>⬡</span>
      <div>{children}</div>
    </div>
  );
}

export function Tracker({ steps, current }: { steps: string[]; current: number }) {
  return (
    <div style={{ display: "flex", alignItems: "center", marginBottom: 14 }}>
      {steps.map((step, i) => (
        <React.Fragment key={i}>
          <div style={{ display: "flex", flexDirection: "column", alignItems: "center", flex: 1 }}>
            <div style={{
              width: 24, height: 24, borderRadius: "50%",
              border: `2px solid ${i < current ? "#10b981" : i === current ? "#6c63ff" : "#3d4466"}`,
              display: "flex", alignItems: "center", justifyContent: "center",
              fontSize: 10, fontWeight: 700,
              background: i < current ? "#10b981" : i === current ? "#6c63ff" : "#1a1d27",
              color: i <= current ? "#fff" : "#6b7280",
              marginBottom: 5,
              boxShadow: i === current ? "0 0 10px rgba(108,99,255,0.5)" : undefined,
            }}>
              {i < current ? "✓" : i + 1}
            </div>
            <div style={{
              fontSize: 9, textAlign: "center", fontWeight: 500,
              color: i === current ? "#6c63ff" : "#6b7280",
            }}>
              {step}
            </div>
          </div>
          {i < steps.length - 1 && (
            <div style={{
              flex: 1, height: 2, marginBottom: 20,
              background: i < current ? "#10b981" : "#2e3350",
            }} />
          )}
        </React.Fragment>
      ))}
    </div>
  );
}

export function ProgressBar({ value, max, color }: { value: number; max: number; color?: string }) {
  const pct = max === 0 ? 0 : Math.round((value / max) * 100);
  return (
    <div style={{ height: 4, background: "#2a2f45", borderRadius: 2, overflow: "hidden" }}>
      <div style={{
        height: "100%", width: `${pct}%`,
        background: color || "linear-gradient(90deg,#6c63ff,#8b5cf6)",
        borderRadius: 2, transition: "width .3s",
      }} />
    </div>
  );
}

export function Input({ label, value, onChange, placeholder, type = "text" }: {
  label: string; value: string; onChange: (v: string) => void;
  placeholder?: string; type?: string;
}) {
  return (
    <div style={{ marginBottom: 14 }}>
      <label style={{ display: "block", fontSize: 12, fontWeight: 500, color: "#9ca3cc", marginBottom: 6, textTransform: "uppercase", letterSpacing: ".04em" }}>
        {label}
      </label>
      <input
        type={type} value={value} placeholder={placeholder}
        onChange={e => onChange(e.target.value)}
        style={{
          width: "100%", background: "#21253a",
          border: "1px solid #2e3350", borderRadius: 8,
          padding: "10px 14px", fontSize: 13, color: "#e8eaf6",
          fontFamily: "inherit", outline: "none",
        }}
      />
    </div>
  );
}

export function Textarea({ label, value, onChange, placeholder }: {
  label: string; value: string; onChange: (v: string) => void; placeholder?: string;
}) {
  return (
    <div style={{ marginBottom: 14 }}>
      <label style={{ display: "block", fontSize: 12, fontWeight: 500, color: "#9ca3cc", marginBottom: 6, textTransform: "uppercase", letterSpacing: ".04em" }}>
        {label}
      </label>
      <textarea
        value={value} placeholder={placeholder}
        onChange={e => onChange(e.target.value)}
        rows={4}
        style={{
          width: "100%", background: "#21253a",
          border: "1px solid #2e3350", borderRadius: 8,
          padding: "10px 14px", fontSize: 13, color: "#e8eaf6",
          fontFamily: "inherit", outline: "none", resize: "vertical",
        }}
      />
    </div>
  );
}

export function Modal({ open, onClose, title, children }: {
  open: boolean; onClose: () => void; title: string; children: ReactNode;
}) {
  if (!open) return null;
  return (
    <div
      onClick={e => { if (e.target === e.currentTarget) onClose(); }}
      style={{
        position: "fixed", inset: 0, background: "rgba(0,0,0,0.7)",
        zIndex: 200, backdropFilter: "blur(4px)",
        display: "flex", alignItems: "center", justifyContent: "center",
      }}
    >
      <div style={{
        background: "#1a1d27", border: "1px solid #3d4466",
        borderRadius: 16, padding: 28,
        width: 560, maxWidth: "90vw", maxHeight: "85vh", overflowY: "auto",
      }}>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 20 }}>
          <div style={{ fontSize: 17, fontWeight: 700, color: "#e8eaf6" }}>{title}</div>
          <button
            onClick={onClose}
            style={{
              width: 32, height: 32, borderRadius: 8,
              border: "1px solid #2e3350", background: "transparent",
              color: "#9ca3cc", cursor: "pointer", fontSize: 18,
              display: "flex", alignItems: "center", justifyContent: "center",
            }}
          >
            x
          </button>
        </div>
        {children}
      </div>
    </div>
  );
}

export function TxStatus({ status, hash }: { status: "pending" | "success" | "error" | null; hash?: string }) {
  if (!status) return null;
  return (
    <div style={{
      display: "flex", alignItems: "center", gap: 10,
      padding: "12px 16px", background: "#21253a",
      borderRadius: 10, fontSize: 13, marginTop: 16,
      border: `1px solid ${status === "success" ? "rgba(16,185,129,0.3)" : status === "error" ? "rgba(239,68,68,0.3)" : "#2e3350"}`,
    }}>
      {status === "pending" && (
        <div style={{ width: 16, height: 16, border: "2px solid #3d4466", borderTopColor: "#6c63ff", borderRadius: "50%", animation: "spin .7s linear infinite", flexShrink: 0 }} />
      )}
      {status === "success" && <span style={{ color: "#10b981" }}>✓</span>}
      {status === "error"   && <span style={{ color: "#ef4444" }}>✗</span>}
      <span style={{ color: status === "success" ? "#10b981" : status === "error" ? "#ef4444" : "#9ca3cc" }}>
        {status === "pending" ? "Transaction pending..." : status === "success" ? "Transaction confirmed!" : "Transaction failed"}
      </span>
      {hash && (
        <a
          href={`https://sepolia.etherscan.io/tx/${hash}`}
          target="_blank" rel="noreferrer"
          style={{ color: "#6c63ff", fontSize: 11, fontFamily: "monospace", marginLeft: "auto" }}
        >
          View on Etherscan
        </a>
      )}
    </div>
  );
}

export function Spinner() {
  return (
    <div style={{ display: "flex", justifyContent: "center", padding: 48 }}>
      <div style={{ width: 32, height: 32, border: "3px solid #2e3350", borderTopColor: "#6c63ff", borderRadius: "50%", animation: "spin .7s linear infinite" }} />
    </div>
  );
}

export function EmptyState({ icon, title, sub }: { icon: string; title: string; sub?: string }) {
  return (
    <div style={{ textAlign: "center", padding: "48px 24px", color: "#6b7280" }}>
      <div style={{ fontSize: 40, marginBottom: 12, opacity: .5 }}>{icon}</div>
      <div style={{ fontSize: 15, fontWeight: 500, color: "#9ca3cc", marginBottom: 6 }}>{title}</div>
      {sub && <div style={{ fontSize: 13 }}>{sub}</div>}
    </div>
  );
}