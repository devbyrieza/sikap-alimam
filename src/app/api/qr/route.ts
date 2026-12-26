import { NextRequest, NextResponse } from "next/server";
import QRCode from "qrcode";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET(req: NextRequest) {
  const data = (req.nextUrl.searchParams.get("data") || "").trim();
  if (!data || data.length > 512) {
    return NextResponse.json({ error: "Parameter data tidak valid" }, { status: 400 });
  }

  try {
    const buffer = await QRCode.toBuffer(data, {
      type: "png",
      width: 320,
      margin: 1,
      errorCorrectionLevel: "M",
      color: { dark: "#000000", light: "#ffffff" },
    });

    return new NextResponse(new Uint8Array(buffer), {
      status: 200,
      headers: {
        "Content-Type": "image/png",
        "Cache-Control": "public, max-age=31536000, immutable",
      },
    });
  } catch (error) {
    console.error("QR generate error:", error);
    return NextResponse.json({ error: "Gagal membuat QR" }, { status: 500 });
  }
}
