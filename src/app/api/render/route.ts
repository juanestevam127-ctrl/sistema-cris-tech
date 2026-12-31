import { NextRequest, NextResponse } from "next/server";

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();

    const response = await fetch("https://render-imagens.vercel.app/api/v1/render", {
      method: "POST",
      headers: {
        "X-API-KEY": "rf_dev_9f8a7b6c5d4e3f2a1b0c",
        "Content-Type": "application/json",
      },
      body: JSON.stringify(body),
    });

    const data = await response.json().catch(() => ({}));
    return NextResponse.json(data, { status: response.status });
  } catch (error: any) {
    console.error("Erro no proxy /api/render:", error);
    return NextResponse.json(
      { error: error.message || "Erro ao gerar imagem." },
      { status: 500 }
    );
  }
}
