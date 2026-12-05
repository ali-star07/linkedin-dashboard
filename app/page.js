"use client";
import { useState, useEffect, useMemo } from "react";
import Link from "next/link";
import { Search } from "lucide-react";

const SHEET_API_URL = "https://elk.sh";

export default function Dashboard() {
  const [profiles, setProfiles] = useState([]);
  const [loading, setLoading] = useState(true);

  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("ALL");
  const [companyFilter, setCompanyFilter] = useState("ALL");
  const [collegeFilter, setCollegeFilter] = useState("ALL");
  const [cityFilter, setCityFilter] = useState("ALL");

  useEffect(() => {
    fetch(SHEET_API_URL)
      .then((res) => res.json())
      .then((data) => {
        const map = new Map();
        data.forEach((row) => {
          const key = (row.linkedinUrl || row.name || row.id).toLowerCase().replace(/\/$/, "");
          if (!map.has(key)) {
            map.set(key, { ...row });
          } else {
            const existing = map.get(key);
            if (!existing.photoUrl && row.photoUrl) existing.photoUrl = row.photoUrl;
            if (existing.status === "Student" && row.status !== "Student") {
              existing.status = row.status;
              existing.standardizedCompany = row.standardizedCompany;
              existing.estMonthlySalaryINR = row.estMonthlySalaryINR;
              existing.employeeTicketSizeINR = row.employeeTicketSizeINR;
              existing.companyReality = row.companyReality;
              existing.ceoName = row.ceoName;
              existing.ceoBackground = row.ceoBackground;
              existing.ceoTicketSizeINR = row.ceoTicketSizeINR;
              existing.networkTree = row.networkTree;
            }
            if ((existing.standardizedCollege === "Unknown" || !existing.standardizedCollege) && row.standardizedCollege !== "Unknown") {
              existing.standardizedCollege = row.standardizedCollege;
            }
          }
        });
        setProfiles(Array.from(map.values()));
        setLoading(false);
      });
  }, []);

  const { companies, colleges, cities } = useMemo(() => {
    const compMap = {};
    const collMap = {};
    const citySet = new Set();

    profiles.forEach((p) => {
      if (p.standardizedCompany && p.standardizedCompany !== "None" && p.standardizedCompany !== "Unknown") {
        compMap[p.standardizedCompany] = (compMap[p.standardizedCompany] || 0) + 1;
      }
      if (p.standardizedCollege && p.standardizedCollege !== "Unknown" && p.standardizedCollege !== "None") {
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
      const q = search.toLowerCase();
      const matchesSearch =
        p.name?.toLowerCase().includes(q) ||
        p.headline?.toLowerCase().includes(q) ||
        p.standardizedCompany?.toLowerCase().includes(q) ||
        p.standardizedCollege?.toLowerCase().includes(q);
      const matchesStatus = statusFilter === "ALL" || p.status === statusFilter;
      const matchesCompany = companyFilter === "ALL" || p.standardizedCompany === companyFilter;
      const matchesCollege = collegeFilter === "ALL" || p.standardizedCollege === collegeFilter;
      const matchesCity = cityFilter === "ALL" || p.location?.includes(cityFilter);

      return matchesSearch && matchesStatus && matchesCompany && matchesCollege && matchesCity;
    });
  }, [profiles, search, statusFilter, companyFilter, collegeFilter, cityFilter]);

  if (loading) return <div className="p-10 text-center text-xl font-bold text-blue-700">Loading Intelligence Dashboard...</div>;

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900">
      <div className="sticky top-0 z-20 bg-white border-b shadow-sm p-4">
        <div className="max-w-7xl mx-auto space-y-3">
          <div className="flex flex-col md:flex-row justify-between items-center gap-3">
            <div>
              <h1 className="text-xl font-extrabold text-blue-700">Lead & Network Intelligence</h1>
              <p className="text-xs text-slate-500">Showing {filteredProfiles.length} of {profiles.length} unique profiles</p>
            </div>
            <div className="relative w-full md:w-96">
              <Search className="absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
              <input
                type="text"
                placeholder="Search name, role, company, college..."
                className="w-full pl-9 pr-4 py-2 border rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2.5">
            <select
              className="border p-2.5 rounded-xl text-sm bg-slate-50 font-medium"
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
            >
              <option value="ALL">All Categories ({profiles.length})</option>
              <option value="Currently Working">Currently Working</option>
              <option value="Past Working">Past Working (Not Active)</option>
              <option value="Student">Students Only</option>
            </select>

            <select
              className="border p-2.5 rounded-xl text-sm bg-slate-50 font-medium"
              value={companyFilter}
              onChange={(e) => setCompanyFilter(e.target.value)}
            >
              <option value="ALL">All Companies ({companies.length})</option>
              {companies.map(([comp, count]) => (
                <option key={comp} value={comp}>{comp} ({count})</option>
              ))}
            </select>

            <select
              className="border p-2.5 rounded-xl text-sm bg-slate-50 font-medium"
              value={collegeFilter}
              onChange={(e) => setCollegeFilter(e.target.value)}
            >
              <option value="ALL">All Universities/Colleges ({colleges.length})</option>
              {colleges.map(([coll, count]) => (
                <option key={coll} value={coll}>{coll} ({count})</option>
              ))}
            </select>

            <select
              className="border p-2.5 rounded-xl text-sm bg-slate-50 font-medium"
              value={cityFilter}
              onChange={(e) => setCityFilter(e.target.value)}
            >
              <option value="ALL">All Cities ({cities.length})</option>
              {cities.map((c) => (
                <option key={c} value={c}>{c}</option>
              ))}
            </select>
          </div>
        </div>
      </div>

      <div className="max-w-7xl mx-auto p-4 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
        {filteredProfiles.map((person) => (
          <Link href={`/profile/${person.id}`} key={person.id}>
            <div className="bg-white p-4 rounded-2xl border border-slate-200 hover:border-blue-400 hover:shadow-md transition cursor-pointer h-full flex flex-col justify-between">
              <div className="flex items-start gap-3.5">
                <img
                  src={person.photoUrl || `https://ui-avatars.com{encodeURIComponent(person.name || "U")}&background=0D8ABC&color=fff`}
                  alt={person.name}
                  onError={(e) => { e.target.src = `https://ui-avatars.com{encodeURIComponent(person.name || "U")}&background=0D8ABC&color=fff`; }}
                  className="w-14 h-14 rounded-full object-cover border shrink-0"
                />
                <div className="min-w-0">
                  <h2 className="font-bold text-base truncate">{person.name}</h2>
                  <p className="text-xs text-slate-600 line-clamp-2 mt-0.5">{person.headline}</p>
                  <div className="flex flex-wrap items-center gap-1.5 mt-2">
                    <span className={`px-2 py-0.5 text-[11px] rounded-full font-semibold ${
                      person.status === "Currently Working" ? "bg-emerald-100 text-emerald-800" :
                      person.status === "Student" ? "bg-purple-100 text-purple-800" : "bg-amber-100 text-amber-800"
                    }`}>
                      {person.status}
                    </span>
                    <span className="text-[11px] text-slate-500 truncate max-w-[140px]">
                      {person.location?.split(",")[0]}
                    </span>
                  </div>
                </div>
              </div>

              <div className="mt-4 pt-3 border-t border-slate-100 text-xs flex justify-between items-center gap-2">
                <span className="text-slate-600 font-medium truncate">
                  {person.status === "Student" ? person.standardizedCollege : person.standardizedCompany}
                </span>
                <span className="font-bold text-blue-700 bg-blue-50 px-2 py-1 rounded-lg shrink-0">
                  Ticket: {person.employeeTicketSizeINR}
                </span>
              </div>
            </div>
          </Link>
        ))}
      </div>
    </div>
  );
}