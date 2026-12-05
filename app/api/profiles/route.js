import { NextResponse } from "next/server";
import { getGoogleSheetUrl, parseGoogleVisualizationResponse } from "../../../lib/googleSheets";

export const dynamic = "force-dynamic";
export const revalidate = 0;

export async function GET() {
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 15000);

  try {
    const response = await fetch(getGoogleSheetUrl(), {
      method: "GET",
      cache: "no-store",
      signal: controller.signal,
      headers: { Accept: "text/plain, application/json;q=0.9, */*;q=0.8" },
    });

    if (!response.ok) {
      return NextResponse.json(
        { error: `Google Sheets request failed (HTTP ${response.status}). Check that the sheet is publicly viewable.` },
        { status: 502 }
      );
    }

    const rawText = await response.text();
    const profiles = parseGoogleVisualizationResponse(rawText);

    if (!profiles.length) {
      return NextResponse.json(
        { error: "Google Sheets connected, but the Profiles tab contains no profile rows." },
        { status: 404 }
      );
    }

    return NextResponse.json(
      { profiles, count: profiles.length, source: "Google Sheets" },
      { headers: { "Cache-Control": "no-store, max-age=0" } }
    );
  } catch (error) {
    const message = error.name === "AbortError"
      ? "Google Sheets took too long to respond. Please try again."
      : error.message || "Unable to load Google Sheets data.";

    return NextResponse.json({ error: message }, { status: 502 });
  } finally {
    clearTimeout(timeout);
  }
}
