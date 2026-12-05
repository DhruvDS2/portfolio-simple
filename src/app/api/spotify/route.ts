import { NextResponse } from "next/server";
import { getSpotifyData } from "@/lib/spotify";

export const revalidate = 60;

export async function GET() {
  return NextResponse.json(await getSpotifyData());
}
