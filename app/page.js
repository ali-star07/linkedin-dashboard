"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { Search, RefreshCw } from "lucide-react";

const SHEET_API_URL = "/api/profiles";

function avatarUrl(name, size = 128) {
  return `https://ui-avatars.com/api/?name=${encodeURIComponent(name || "User")}&size=${size}&background=0D8ABC&color=fff&bold=true`;
}

function profileKey(person) {
  const url = String(person.linkedinUrl || "").trim().toLowerCase().replace(/\/$/, "");
  return url || String(person.id || person.name || "").trim().toLowerCase();
}

function mergeProfiles(rows) {
  const map = new Map();

  rows.forEach((row) => {
    const key = profileKey(row);
    if (!key) return;

    if (!map.has(key)) {
      map.set(key, { ...row });
      return;
    }

    const current = map.get(key);
    const incomingIsWorking = row.status === "Currently Working" || row.status === "Past Working";
    const currentIsStudent = current.status === "Student";
    const incomingIsStudent = row.status === "Student";

    Object.keys(row).forEach((field) => {
      if ((!current[field] || current[field] === "Unknown" || current[field] === "None") && row[field]) {
        current[field] = row[field];
      }
    });

    if (currentIsStudent && incomingIsWorking) {
      Object.assign(current, row);
      if (!row.photoUrl && current.photoUrl) current.photoUrl = current.photoUrl;
    } else if (!incomingIsStudent && !currentIsStudent) {
      // Keep the richer work record while preserving any useful fields from duplicates.
      ["photoUrl", "headline", "location", "employeeSummary", "companyReality", "ceoName", "ceoBackground", "networkTree"].forEach((field) => {
        if ((!current[field] || current[field] === "Unknown") && row[field]) current[field] = row[field];
      });
    }

    if (!current.photoUrl && row.photoUrl) current.photoUrl = row.photoUrl;
  });

  return Array.from(map.values());
}

export default function Dashboard() {
  const [profiles, setProfiles] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("ALL");
  const [companyFilter, setCompanyFilter] = useState("ALL");
  const [collegeFilter, setCollegeFilter] = useState("ALL");
  const [cityFilter, setCityFilter] = useState("ALL");

  async function loadProfiles() {
    setLoading(true);
    setError("");
    try {
      const response = await fetch(SHEET_API_URL, { cache: "no-store" });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error || `Request failed (${response.status})`);
      if (!Array.isArray(result.profiles)) throw new Error("API response format is incorrect. Expected a profiles array.");
      setProfiles(mergeProfiles(result.profiles));
    } catch (err) {
      setError(err.message || "Could not load Google Sheets data.");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadProfiles();
  }, []);

  const { companies, colleges, cities } = useMemo(() => {
    const compMap = {};
    const collMap = {};
    const citySet = new Set();

    profiles.forEach((p) => {
      if (p.standardizedCompany && !["None", "Unknown"].includes(p.standardizedCompany)) {
        compMap[p.standardizedCompany] = (compMap[p.standardizedCompany] || 0) + 1;
      }
      if (p.standardizedCollege && !["Unknown", "None"].includes(p.standardizedCollege)) {
        collMap[p.standardizedCollege] = (collMap[p.standardizedCollege] || 0) + 1;
      }
      if (p.location) {
        const city = p.location.split(",")[0].trim();
        if (city && city !== "India") citySet.add(city);
      }
    });

    return {
      companies: Object.entries(compMap).sort((a, b) => b[1] - a[1]),
      colleges: Object.entries(collMap).sort((a, b) => b[1] - a[1]),
      cities: Array.from(citySet).sort(),
    };
  }, [profiles]);

  const filteredProfiles = useMemo(() => {
    return profiles.filter((p) => {
      const q = search.trim().toLowerCase();
      const searchable = [
        p.name, p.role, p.headline, p.standardizedCompany, p.standardizedCollege, p.location,
      ].filter(Boolean).join(" ").toLowerCase();

      return (
        searchable.includes(q) &&
        (statusFilter === "ALL" || p.status === statusFilter) &&
        (companyFilter === "ALL" || p.standardizedCompany === companyFilter) &&
        (collegeFilter === "ALL" || p.standardizedCollege === collegeFilter) &&
        (cityFilter === "ALL" || p.location?.includes(cityFilter))
      );
    });
  }, [profiles, search, statusFilter, companyFilter, collegeFilter, cityFilter]);

  if (loading) {
    return <div className="min-h-screen grid place-items-center bg-slate-50 p-6 text-center text-lg font-bold text-blue-700">Connecting to Google Sheets and loading profiles...</div>;
  }

  if (error) {
    return (
      <div className="min-h-screen grid place-items-center bg-slate-50 p-6">
        <div className="w-full max-w-xl rounded-2xl border bg-white p-7 text-center shadow-sm">
          <h1 className="text-xl font-extrabold text-slate-900">Unable to load dashboard data</h1>
          <p className="mt-3 text-sm leading-6 text-slate-600">{error}</p>
          <p className="mt-2 text-xs text-slate-500">Confirm that the spreadsheet is shared as Anyone with the link — Viewer and that the tab name is exactly Profiles.</p>
          <button onClick={loadProfiles} className="mt-5 inline-flex items-center gap-2 rounded-xl bg-blue-600 px-4 py-2.5 text-sm font-bold text-white hover:bg-blue-700">
            <RefreshCw className="h-4 w-4" /> Retry connection
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900">
      <div className="sticky top-0 z-20 border-b bg-white p-4 shadow-sm">
        <div className="mx-auto max-w-7xl space-y-3">
          <div className="flex flex-col items-center justify-between gap-3 md:flex-row">
            <div>
              <h1 className="text-xl font-extrabold text-blue-700">Lead & Network Intelligence</h1>
              <p className="text-xs text-slate-500">Showing {filteredProfiles.length} of {profiles.length} unique profiles</p>
            </div>
            <div className="relative w-full md:w-96">
              <Search className="absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
              <input
                type="text"
                placeholder="Search name, role, company, college..."
                className="w-full rounded-xl border py-2 pl-9 pr-4 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
              />
            </div>
          </div>

          <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2 lg:grid-cols-4">
            <select className="rounded-xl border bg-slate-50 p-2.5 text-sm font-medium" value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)}>
              <option value="ALL">All Categories ({profiles.length})</option>
              <option value="Currently Working">Currently Working</option>
              <option value="Past Working">Past Working (Not Active)</option>
              <option value="Student">Students Only</option>
            </select>

            <select className="rounded-xl border bg-slate-50 p-2.5 text-sm font-medium" value={companyFilter} onChange={(e) => setCompanyFilter(e.target.value)}>
              <option value="ALL">All Companies ({companies.length})</option>
              {companies.map(([comp, count]) => <option key={comp} value={comp}>{comp} ({count})</option>)}
            </select>

            <select className="rounded-xl border bg-slate-50 p-2.5 text-sm font-medium" value={collegeFilter} onChange={(e) => setCollegeFilter(e.target.value)}>
              <option value="ALL">All Universities/Colleges ({colleges.length})</option>
              {colleges.map(([coll, count]) => <option key={coll} value={coll}>{coll} ({count})</option>)}
            </select>

            <select className="rounded-xl border bg-slate-50 p-2.5 text-sm font-medium" value={cityFilter} onChange={(e) => setCityFilter(e.target.value)}>
              <option value="ALL">All Cities ({cities.length})</option>
              {cities.map((city) => <option key={city} value={city}>{city}</option>)}
            </select>
          </div>
        </div>
      </div>

      <div className="mx-auto grid max-w-7xl grid-cols-1 gap-4 p-4 sm:grid-cols-2 lg:grid-cols-3">
        {filteredProfiles.map((person) => (
          <Link href={`/profile/${encodeURIComponent(person.id)}`} key={person.id}>
            <div className="flex h-full cursor-pointer flex-col justify-between rounded-2xl border border-slate-200 bg-white p-4 transition hover:border-blue-400 hover:shadow-md">
              <div className="flex items-start gap-3.5">
                <img
                  src={person.photoUrl || avatarUrl(person.name)}
                  alt={person.name || "Profile"}
                  onError={(e) => { e.currentTarget.onerror = null; e.currentTarget.src = avatarUrl(person.name); }}
                  className="h-14 w-14 shrink-0 rounded-full border object-cover"
                />
                <div className="min-w-0">
                  <h2 className="truncate text-base font-bold">{person.name || "Name unavailable"}</h2>
                  <p className="mt-0.5 line-clamp-2 text-xs text-slate-600">{person.headline}</p>
                  <div className="mt-2 flex flex-wrap items-center gap-1.5">
                    <span className={`rounded-full px-2 py-0.5 text-[11px] font-semibold ${person.status === "Currently Working" ? "bg-emerald-100 text-emerald-800" : person.status === "Student" ? "bg-purple-100 text-purple-800" : "bg-amber-100 text-amber-800"}`}>
                      {person.status || "Unclassified"}
                    </span>
                    <span className="max-w-[140px] truncate text-[11px] text-slate-500">{person.location?.split(",")[0]}</span>
                  </div>
                </div>
              </div>

              <div className="mt-4 flex items-center justify-between gap-2 border-t border-slate-100 pt-3 text-xs">
                <span className="truncate font-medium text-slate-600">{person.status === "Student" ? person.standardizedCollege : person.standardizedCompany}</span>
                <span className="shrink-0 rounded-lg bg-blue-50 px-2 py-1 font-bold text-blue-700">Ticket: {person.employeeTicketSizeINR || "Not estimated"}</span>
              </div>
            </div>
          </Link>
        ))}
        {filteredProfiles.length === 0 && <div className="col-span-full rounded-2xl border bg-white p-10 text-center text-sm text-slate-500">No profiles match these filters.</div>}
      </div>
    </div>
  );
}
