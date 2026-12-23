import { ImageResponse } from "next/og";

// The picture shown when a page of the public site is shared. Built once.
export const dynamic = "force-static";

export function GET() {
  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          flexDirection: "column",
          justifyContent: "center",
          padding: 96,
          background: "#171210",
          color: "#ffffff",
        }}
      >
        <div style={{ display: "flex", fontSize: 40, color: "#fb923c" }}>fast_menu</div>
        <div style={{ display: "flex", fontSize: 80, marginTop: 24 }}>QR menus and table ordering</div>
        <div style={{ display: "flex", fontSize: 36, marginTop: 32, color: "#d6d3d1" }}>
          For restaurants, cafés, bars and hotels
        </div>
      </div>
    ),
    { width: 1200, height: 630 },
  );
}
