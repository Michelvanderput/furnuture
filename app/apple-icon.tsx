import { ImageResponse } from "next/og";

export const size = { width: 180, height: 180 };
export const contentType = "image/png";

/** Home-screen icon for iPad/iPhone (Safari needs a PNG). Same folding ruler as icon.svg. */
export default function AppleIcon() {
  const tick = (h: number) => <div style={{ width: 12, height: h, background: "#1b1f22" }} />;
  return new ImageResponse(
    (
      <div style={{ width: "100%", height: "100%", display: "flex", flexDirection: "column", justifyContent: "space-between", padding: "34px 28px 30px", background: "#ffc81e" }}>
        <div style={{ display: "flex", flexDirection: "column" }}>
          <div style={{ height: 12, background: "#1b1f22" }} />
          <div style={{ display: "flex", justifyContent: "space-between" }}>
            {tick(70)}
            {tick(38)}
            {tick(56)}
            {tick(38)}
            {tick(70)}
          </div>
        </div>
        <div style={{ height: 18, background: "#1b1f22" }} />
      </div>
    ),
    size,
  );
}
