"use client";
import { useState, useEffect } from "react";
import { useParams } from "next/navigation";
import Link from "next/link";
import { ArrowLeft, ExternalLink, Wallet, Building2, GitFork } from "lucide-react";

const SHEET_API_URL = "https://elk.sh";

export default function ProfileDetail() {
  const { id } = useParams();
  const [person, setPerson] = useState(null);

  useEffect(() => {
    fetch(SHEET_API_URL)
      .then((res) => res.json())
      .then((data) => {
        const found = data.find((item) => String(item.id) === String(id));
        if (found) {
          const sameUserRows = data.filter((item) => item.linkedinUrl && item.linkedinUrl === found.linkedinUrl);
          sameUserRows.forEach((r) => {
            if (!found.photoUrl && r.photoUrl) found.photoUrl = r.photoUrl;
            if (found.status === "Student" && r.status !== "Student") Object.assign(found, r);
          });
        }
        setPerson(found);
      });
  }, [id]);

  if (!person) return <div className="p-10 text-center font-bold text-blue-700">Loading Full Intelligence Report...</div>;

  let tree = [];
  try {
    tree = JSON.parse(person.networkTree || "[]");
  } catch (e) {}

  return (
    <div className="min-h-screen bg-slate-50 p-4 md:p-8 text-slate-900">
      <div className="max-w-5xl mx-auto space-y-6">
        <Link href="/" className="inline-flex items-center text-sm text-blue-600 font-semibold hover:underline">
          <ArrowLeft className="w-4 h-4 mr-1" /> Back to Dashboard
        </Link>

        {/* TOP PORTION: Left Big Photo + LinkedIn Link | Right Name + Overview */}
        <div className="bg-white p-6 rounded-2xl border shadow-sm flex flex-col md:flex-row gap-6 items-center md:items-start">
          <div className="flex flex-col items-center shrink-0">
            <img
              src={person.photoUrl || `https://ui-avatars.com{encodeURIComponent(person.name || "U")}&size=200&background=0D8ABC&color=fff`}
              alt={person.name}
              onError={(e) => { e.target.src = `https://ui-avatars.com{encodeURIComponent(person.name || "U")}&size=200&background=0D8ABC&color=fff`; }}
              className="w-40 h-40 rounded-2xl object-cover border-2 border-blue-100 shadow-md"
            />
            {person.linkedinUrl && (
              <a
                href={person.linkedinUrl}
                target="_blank"
                rel="noreferrer"
                className="mt-3 w-full justify-center inline-flex items-center gap-1.5 bg-blue-600 text-white px-4 py-2 rounded-xl text-xs font-bold hover:bg-blue-700 transition"
              >
                LinkedIn Profile <ExternalLink className="w-3.5 h-3.5" />
              </a>
            )}
          </div>

          <div className="space-y-3 text-center md:text-left flex-1">
            <div className="flex flex-wrap justify-center md:justify-start items-center gap-2.5">
              <h1 className="text-2xl md:text-3xl font-extrabold">{person.name}</h1>
              <span className="px-3 py-1 bg-blue-50 text-blue-700 text-xs font-bold rounded-full border border-blue-200">
                {person.status}
              </span>
            </div>
            <p className="text-sm font-medium text-slate-600">{person.headline} • {person.location}</p>
            <div className="bg-slate-50 p-4 rounded-xl border border-slate-200 text-sm text-slate-700 leading-relaxed">
              <strong className="block text-slate-900 mb-1">Overview & Current Work:</strong>
              {person.employeeSummary}
            </div>
          </div>
        </div>

        {/* MIDDLE PORTION: Employee AI Salary, Expenses & Monthly Ticket Capacity */}
        <div className="bg-white p-6 rounded-2xl border shadow-sm">
          <h2 className="text-lg font-bold flex items-center gap-2 mb-4">
            <Wallet className="w-5 h-5 text-emerald-600" /> Employee AI Ticket Size & Financial Estimate
          </h2>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div className="p-4 bg-slate-50 rounded-xl border">
              <p className="text-xs text-slate-500 font-medium">Estimated Monthly Salary</p>
              <p className="text-lg font-bold mt-1">{person.estMonthlySalaryINR}</p>
            </div>
            <div className="p-4 bg-slate-50 rounded-xl border">
              <p className="text-xs text-slate-500 font-medium">Est. Monthly Expenses (Living/Tax)</p>
              <p className="text-lg font-bold text-rose-600 mt-1">{person.estMonthlyExpenseINR}</p>
            </div>
            <div className="p-4 bg-emerald-50 rounded-xl border border-emerald-200">
              <p className="text-xs text-emerald-800 font-bold">Monthly Disposable Ticket Capacity</p>
              <p className="text-xl font-extrabold text-emerald-900 mt-1">{person.employeeTicketSizeINR}</p>
            </div>
          </div>
        </div>

        {/* BOTTOM PORTION: Company Reality, CEO Details & Visual Network Tree */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <div className="bg-white p-6 rounded-2xl border shadow-sm space-y-4">
            <h2 className="text-lg font-bold flex items-center gap-2">
              <Building2 className="w-5 h-5 text-indigo-600" /> Company Reality & CEO Intel
            </h2>
            <div>
              <p className="text-xs text-slate-500 uppercase font-bold">Company Reality ({person.standardizedCompany})</p>
              <p className="text-sm text-slate-700 mt-1 leading-relaxed">{person.companyReality}</p>
            </div>
            <div className="pt-3 border-t">
              <p className="text-xs text-slate-500 uppercase font-bold">CEO / Founder: {person.ceoName}</p>
              <p className="text-sm text-slate-700 mt-1 leading-relaxed">{person.ceoBackground}</p>
            </div>
            <div className="p-4 bg-indigo-50 rounded-xl border border-indigo-200">
              <p className="text-xs text-indigo-800 font-bold">CEO / Company Monthly Ticket Capacity</p>
              <p className="text-xl font-extrabold text-indigo-950 mt-1">{person.ceoTicketSizeINR}</p>
            </div>
          </div>

          <div className="bg-white p-6 rounded-2xl border shadow-sm">
            <h2 className="text-lg font-bold flex items-center gap-2 mb-4">
              <GitFork className="w-5 h-5 text-purple-600" /> Connection & Network Tree
            </h2>
            <div className="space-y-3 relative before:absolute before:left-4 before:top-2 before:bottom-2 before:w-0.5 before:bg-purple-200">
              {tree.map((item, idx) => (
                <div key={idx} className="relative pl-10">
                  <span className="absolute left-2.5 top-2.5 w-3 h-3 rounded-full bg-purple-600 ring-4 ring-purple-100"></span>
                  <div className="p-3 bg-slate-50 rounded-xl border border-slate-200">
                    <p className="text-xs text-purple-700 font-bold">{item.role}</p>
                    <p className="font-extrabold text-sm text-slate-900">{item.node}</p>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}