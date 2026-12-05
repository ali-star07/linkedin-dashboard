"use client";

import { useEffect, useState } from "react";
import { useParams } from "next/navigation";
import Link from "next/link";
import { ArrowLeft, ExternalLink, Wallet, Building2, GitFork, RefreshCw } from "lucide-react";

const SHEET_API_URL = "/api/profiles";

function avatarUrl(name, size = 200) {
  return `https://ui-avatars.com/api/?name=${encodeURIComponent(name || "User")}&size=${size}&background=0D8ABC&color=fff&bold=true`;
}

function parseNetworkTree(value) {
  if (Array.isArray(value)) return value;
  if (!value) return [];
  try {
    const parsed = JSON.parse(value);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export default function ProfileDetail() {
  const params = useParams();
  const id = params?.id;
  const [person, setPerson] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  async function loadPerson() {
    setLoading(true);
    setError("");
    try {
      const response = await fetch(SHEET_API_URL, { cache: "no-store" });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error || `Request failed (${response.status})`);
      if (!Array.isArray(result.profiles)) throw new Error("API response format is incorrect.");
      const found = result.profiles.find((item) => String(item.id) === String(id));
      if (!found) throw new Error("This profile was not found in the Profiles sheet.");
      const sameUserRows = result.profiles.filter((item) => {
        const a = String(item.linkedinUrl || "").trim().toLowerCase().replace(/\/$/, "");
        const b = String(found.linkedinUrl || "").trim().toLowerCase().replace(/\/$/, "");
        return a && a === b;
      });
      sameUserRows.forEach((row) => {
        if (!found.photoUrl && row.photoUrl) found.photoUrl = row.photoUrl;
        if (found.status === "Student" && row.status !== "Student") Object.assign(found, row);
      });
      setPerson(found);
    } catch (err) {
      setError(err.message || "Could not load this profile.");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    if (id) loadPerson();
  }, [id]);

  if (loading) return <div className="min-h-screen grid place-items-center bg-slate-50 p-6 text-center font-bold text-blue-700">Loading Full Intelligence Report...</div>;

  if (error) {
    return (
      <div className="min-h-screen grid place-items-center bg-slate-50 p-6">
        <div className="w-full max-w-xl rounded-2xl border bg-white p-7 text-center shadow-sm">
          <h1 className="text-xl font-extrabold text-slate-900">Profile could not be loaded</h1>
          <p className="mt-3 text-sm text-slate-600">{error}</p>
          <div className="mt-5 flex justify-center gap-3">
            <button onClick={loadPerson} className="inline-flex items-center gap-2 rounded-xl bg-blue-600 px-4 py-2.5 text-sm font-bold text-white"><RefreshCw className="h-4 w-4" /> Retry</button>
            <Link href="/" className="rounded-xl border px-4 py-2.5 text-sm font-bold text-slate-700">Dashboard</Link>
          </div>
        </div>
      </div>
    );
  }

  const tree = parseNetworkTree(person.networkTree);

  return (
    <div className="min-h-screen bg-slate-50 p-4 text-slate-900 md:p-8">
      <div className="mx-auto max-w-5xl space-y-6">
        <Link href="/" className="inline-flex items-center text-sm font-semibold text-blue-600 hover:underline">
          <ArrowLeft className="mr-1 h-4 w-4" /> Back to Dashboard
        </Link>

        <div className="flex flex-col items-center gap-6 rounded-2xl border bg-white p-6 shadow-sm md:flex-row md:items-start">
          <div className="flex shrink-0 flex-col items-center">
            <img
              src={person.photoUrl || avatarUrl(person.name)}
              alt={person.name || "Profile"}
              onError={(e) => { e.currentTarget.onerror = null; e.currentTarget.src = avatarUrl(person.name); }}
              className="h-40 w-40 rounded-2xl border-2 border-blue-100 object-cover shadow-md"
            />
            {person.linkedinUrl && (
              <a href={person.linkedinUrl} target="_blank" rel="noreferrer" className="mt-3 inline-flex w-full items-center justify-center gap-1.5 rounded-xl bg-blue-600 px-4 py-2 text-xs font-bold text-white transition hover:bg-blue-700">
                LinkedIn Profile <ExternalLink className="h-3.5 w-3.5" />
              </a>
            )}
          </div>

          <div className="flex-1 space-y-3 text-center md:text-left">
            <div className="flex flex-wrap items-center justify-center gap-2.5 md:justify-start">
              <h1 className="text-2xl font-extrabold md:text-3xl">{person.name}</h1>
              <span className="rounded-full border border-blue-200 bg-blue-50 px-3 py-1 text-xs font-bold text-blue-700">{person.status}</span>
            </div>
            <p className="text-sm font-medium text-slate-600">{person.headline} {person.location ? `• ${person.location}` : ""}</p>
            <div className="rounded-xl border border-slate-200 bg-slate-50 p-4 text-sm leading-relaxed text-slate-700">
              <strong className="mb-1 block text-slate-900">Overview & Current Work:</strong>
              {person.employeeSummary || "No work/study overview has been added yet."}
            </div>
          </div>
        </div>

        <div className="rounded-2xl border bg-white p-6 shadow-sm">
          <h2 className="mb-4 flex items-center gap-2 text-lg font-bold"><Wallet className="h-5 w-5 text-emerald-600" /> Employee AI Ticket Size & Financial Estimate</h2>
          <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
            <div className="rounded-xl border bg-slate-50 p-4">
              <p className="text-xs font-medium text-slate-500">Estimated Monthly Salary</p>
              <p className="mt-1 text-lg font-bold">{person.estMonthlySalaryINR || "Not estimated"}</p>
            </div>
            <div className="rounded-xl border bg-slate-50 p-4">
              <p className="text-xs font-medium text-slate-500">Est. Monthly Expenses (Living/Tax)</p>
              <p className="mt-1 text-lg font-bold text-rose-600">{person.estMonthlyExpenseINR || "Not estimated"}</p>
            </div>
            <div className="rounded-xl border border-emerald-200 bg-emerald-50 p-4">
              <p className="text-xs font-bold text-emerald-800">Monthly Disposable Ticket Capacity</p>
              <p className="mt-1 text-xl font-extrabold text-emerald-900">{person.employeeTicketSizeINR || "Not estimated"}</p>
            </div>
          </div>
          <p className="mt-3 text-xs text-slate-500">These figures are estimates, not verified personal financial information.</p>
        </div>

        <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
          <div className="space-y-4 rounded-2xl border bg-white p-6 shadow-sm">
            <h2 className="flex items-center gap-2 text-lg font-bold"><Building2 className="h-5 w-5 text-indigo-600" /> Company Reality & CEO Intel</h2>
            <div>
              <p className="text-xs font-bold uppercase text-slate-500">Company Reality ({person.standardizedCompany || "Not available"})</p>
              <p className="mt-1 text-sm leading-relaxed text-slate-700">{person.companyReality || "No company intelligence available yet."}</p>
            </div>
            <div className="border-t pt-3">
              <p className="text-xs font-bold uppercase text-slate-500">CEO / Founder: {person.ceoName || "Not identified"}</p>
              <p className="mt-1 text-sm leading-relaxed text-slate-700">{person.ceoBackground || "No CEO/founder background available yet."}</p>
            </div>
            <div className="rounded-xl border border-indigo-200 bg-indigo-50 p-4">
              <p className="text-xs font-bold text-indigo-800">CEO / Company Monthly Ticket Capacity</p>
              <p className="mt-1 text-xl font-extrabold text-indigo-950">{person.ceoTicketSizeINR || "Not estimated"}</p>
            </div>
          </div>

          <div className="rounded-2xl border bg-white p-6 shadow-sm">
            <h2 className="mb-4 flex items-center gap-2 text-lg font-bold"><GitFork className="h-5 w-5 text-purple-600" /> Connection & Network Tree</h2>
            {tree.length ? (
              <div className="relative space-y-3 before:absolute before:bottom-2 before:left-4 before:top-2 before:w-0.5 before:bg-purple-200">
                {tree.map((item, index) => (
                  <div key={index} className="relative pl-10">
                    <span className="absolute left-2.5 top-2.5 h-3 w-3 rounded-full bg-purple-600 ring-4 ring-purple-100" />
                    <div className="rounded-xl border border-slate-200 bg-slate-50 p-3">
                      <p className="text-xs font-bold text-purple-700">{item?.role || "Connection"}</p>
                      <p className="text-sm font-extrabold text-slate-900">{item?.node || "Unnamed node"}</p>
                    </div>
                  </div>
                ))}
              </div>
            ) : <p className="text-sm text-slate-500">Network information has not been added for this profile yet.</p>}
          </div>
        </div>
      </div>
    </div>
  );
}
