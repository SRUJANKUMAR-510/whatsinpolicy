import { ImageResponse } from "next/og";

export const alt = "WhatsInPolicy — India's Zero-Login, 0-Spam Insurance Truth Engine";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

export default function OpenGraphImage() {
  return new ImageResponse(
    (
      <div
        style={{
          height: "100%",
          width: "100%",
          display: "flex",
          flexDirection: "column",
          justifyContent: "space-between",
          backgroundColor: "#FAF9F6",
          color: "#26251F",
          padding: "56px 64px",
          border: "12px solid #2F5C42",
        }}
      >
        <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between" }}>
          <div style={{ display: "flex", alignItems: "center", gap: "16px" }}>
            <div
              style={{
                width: "56px",
                height: "56px",
                borderRadius: "16px",
                backgroundColor: "#2F5C42",
                color: "#FAF9F6",
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                fontSize: "28px",
                fontWeight: 700,
              }}
            >
              W
            </div>
            <div
              style={{
                display: "flex",
                alignItems: "baseline",
                fontSize: "34px",
                fontWeight: 700,
                letterSpacing: "-0.02em",
              }}
            >
              <span>WhatsIn</span>
              <span style={{ color: "#2F5C42" }}>Policy</span>
            </div>
          </div>
          <div
            style={{
              display: "flex",
              backgroundColor: "#E8F1EC",
              color: "#2F5C42",
              padding: "10px 22px",
              borderRadius: "999px",
              fontSize: "20px",
              fontWeight: 600,
            }}
          >
            No Login · No Phone Number · 0 Spam Calls
          </div>
        </div>

        <div style={{ display: "flex", flexDirection: "column", gap: "18px", maxWidth: "980px" }}>
          <div
            style={{
              display: "flex",
              fontSize: "62px",
              fontWeight: 700,
              lineHeight: 1.08,
              letterSpacing: "-0.025em",
            }}
          >
            Read every Indian insurance policy without the fine-print trap.
          </div>
          <div style={{ display: "flex", fontSize: "25px", color: "#524E46", lineHeight: 1.4 }}>
            Compare IRDAI insurers · Scan existing policies locally · 6 Rupee Claim Simulators ·
            Central/State/LIC/Post/PPP Schemes · Supreme Court Rulings
          </div>
        </div>

        <div style={{ display: "flex", gap: "20px" }}>
          {[
            "58 IRDAI Insurers",
            "170 Public CIS Plans",
            "76 Public Schemes (All 36 States & UTs)",
            "32 Court Rulings",
          ].map((stat) => (
            <div
              key={stat}
              style={{
                display: "flex",
                backgroundColor: "#FFFFFF",
                border: "2px solid #E5E0D5",
                borderRadius: "16px",
                padding: "14px 22px",
                fontSize: "20px",
                fontWeight: 600,
                color: "#2F5C42",
              }}
            >
              {stat}
            </div>
          ))}
        </div>
      </div>
    ),
    { ...size }
  );
}
