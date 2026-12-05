
"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { Search, RefreshCw } from "lucide-react";

const SHEET_API_URL = "/api/profiles";

function avatarUrl(name, size = 128) {
  return `https://ui-avatars.com/api/?name=${encodeURIComponent(
    name || "User"
  )}&size=${size}&background=0D8ABC&color=fff&bold=true`;
}

function normalizeText(value) {
  return String(value || "")
    .trim()
    .toLowerCase()
    .replace(/\s+/g, " ");
}

function normalizeLinkedIn(value) {
  return String(value || "")
    .trim()
    .toLowerCase()
    .replace(/^https?:\/\//, "")
    .replace(/^www\./, "")
    .split("?")[0]
    .replace(/\/+$/, "");
}

function normalizePhoto(value) {
  return String(value || "")
    .trim()
    .split("?")[0]
    .replace(/\/+$/, "")
    .toLowerCase();
}

function getIdentityKeys(person) {
  const keys = [];

  const linkedin = normalizeLinkedIn(person.linkedinUrl);
  const name = normalizeText(person.name);
  const photo = normalizePhoto(person.photoUrl);

  if (linkedin) {
    keys.push("linkedin:" + linkedin);
  }

  // Fallback: same full name + same photo
  // Name alone is NOT enough to merge two people.
  if (name && photo) {
    keys.push("name-photo:" + name + "|" + photo);
  }

  return keys;
}

function statusPriority(status) {
  if (status === "Currently Working") return 3;
  if (status === "Past Working") return 2;
  if (status === "Student") return 1;
  return 0;
}

function profileQuality(person) {
  const fields = [
    "name",
    "linkedinUrl",
    "photoUrl",
    "headline",
    "location",
    "standardizedCompany",
    "standardizedCollege",
    "employeeSummary",
    "estMonthlySalaryINR",
    "estMonthlyExpenseINR",
    "employeeTicketSizeINR",
    "companyReality",
    "ceoName",
    "ceoBackground",
    "networkTree",
  ];

  return fields.reduce((score, field) => {
    const value = person[field];

    if (
      value &&
      value !== "Unknown" &&
      value !== "None" &&
      value !== "N/A" &&
      value !== "Insufficient Data"
    ) {
      return score + 1;
    }

    return score;
  }, 0);
}

function choosePrimary(records) {
  return [...records].sort((a, b) => {
    const statusDifference =
      statusPriority(b.status) - statusPriority(a.status);

    if (statusDifference !== 0) return statusDifference;

    return profileQuality(b) - profileQuality(a);
  })[0];
}

function mergeProfiles(rows) {
  const groups = [];
  const identityMap = new Map();

  rows.forEach((row) => {
    const keys = getIdentityKeys(row);

    let matchingGroups = [
      ...new Set(
        keys
          .map((key) => identityMap.get(key))
          .filter((index) => index !== undefined)
      ),
    ];

    let groupIndex;

    if (matchingGroups.length > 0) {
      groupIndex = matchingGroups[0];

      // If two existing groups are connected by this row,
      // combine them as one profile.
      for (let i = 1; i < matchingGroups.length; i++) {
        const otherIndex = matchingGroups[i];

        if (otherIndex !== groupIndex && groups[otherIndex]) {
          groups[groupIndex].push(...groups[otherIndex]);
          groups[otherIndex] = null;

          identityMap.forEach((value, key) => {
            if (value === otherIndex) {
              identityMap.set(key, groupIndex);
            }
          });
        }
      }
    } else {
      groupIndex = groups.length;
      groups.push([]);
    }

    groups[groupIndex].push(row);

    keys.forEach((key) => {
      identityMap.set(key, groupIndex);
    });
  });

  return groups
    .filter(Boolean)
    .map((records) => {
      const primary = choosePrimary(records);
      const merged = { ...primary };

      // Fill missing information from duplicate records.
      records.forEach((record) => {
        Object.keys(record).forEach((field) => {
          const currentValue = merged[field];

          const missing =
            !currentValue ||
            currentValue === "Unknown" ||
            currentValue === "None" ||
            currentValue === "N/A";

          if (missing && record[field]) {
            merged[field] = record[field];
          }
        });
      });

      // Keep the selected primary record's identity and financial values.
      merged.id = primary.id;

      [
        "status",
        "standardizedCompany",
        "headline",
        "estMonthlySalaryINR",
        "estMonthlyExpenseINR",
        "employeeTicketSizeINR",
      ].forEach((field) => {
        if (primary[field]) {
          merged[field] = primary[field];
        }
      });

      // Prefer a valid LinkedIn URL and photo from any duplicate.
      if (!merged.linkedinUrl) {
        merged.linkedinUrl =
          records.find((r) => r.linkedinUrl)?.linkedinUrl || "";
      }

      if (!merged.photoUrl) {
        merged.photoUrl =
          records.find((r) => r.photoUrl)?.photoUrl || "";
      }

      return merged;
    });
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
      const response = await fetch(SHEET_API_URL, {
        cache: "no-store",
      });

      const result = await response.json();

      if (!response.ok) {
        throw new Error(
          result.error || `Request failed (${response.status})`
        );
      }

      if (!Array.isArray(result.profiles)) {
        throw new Error("API response format is incorrect.");
      }

      const uniqueProfiles = mergeProfiles(result.profiles);

      setProfiles(uniqueProfiles);

    } catch (err) {
      setError(
        err.message || "Could not load Google Sheets data."
      );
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
      if (
        p.standardizedCompany &&
        !["None", "Unknown"].includes(p.standardizedCompany)
      ) {
        compMap[p.standardizedCompany] =
          (compMap[p.standardizedCompany] || 0) + 1;
      }

      if (
        p.standardizedCollege &&
        !["Unknown", "None"].includes(p.standardizedCollege)
      ) {
        collMap[p.standardizedCollege] =
          (collMap[p.standardizedCollege] || 0) + 1;
      }

      if (p.location) {
        const city = p.location.split(",")[0].trim();

        if (city && city !== "India") {
          citySet.add(city);
        }
      }
    });

    return {
      companies: Object.entries(compMap).sort(
        (a, b) => b[1] - a[1]
      ),
      colleges: Object.entries(collMap).sort(
        (a, b) => b[1] - a[1]
      ),
      cities: Array.from(citySet).sort(),
    };
  }, [profiles]);

  const filteredProfiles = useMemo(() => {
    return profiles.filter((p) => {
      const q = search.trim().toLowerCase();

      const searchable = [
        p.name,
        p.role,
        p.headline,
        p.standardizedCompany,
        p.standardizedCollege,
        p.location,
      ]
        .filter(Boolean)
        .join(" ")
        .toLowerCase();

      return (
        searchable.includes(q) &&
        (statusFilter === "ALL" ||
          p.status === statusFilter) &&
        (companyFilter === "ALL" ||
          p.standardizedCompany === companyFilter) &&
        (collegeFilter === "ALL" ||
          p.standardizedCollege === collegeFilter) &&
        (cityFilter === "ALL" ||
          p.location?.includes(cityFilter))
      );
    });
  }, [
    profiles,
    search,
    statusFilter,
    companyFilter,
    collegeFilter,
    cityFilter,
  ]);

  if (loading) {
    return (
      <div className="min-h-screen grid place-items-center bg-slate-50 p-6 text-center text-lg font-bold text-blue-700">
        Connecting to Google Sheets and loading profiles...
      </div>
    );
  }

  if (error) {
    return (
      <div className="min-h-screen grid place-items-center bg-slate-50 p-6">
        <div className="w-full max-w-xl rounded-2xl border bg-white p-7 text-center shadow-sm">
          <h1 className="text-xl font-extrabold text-slate-900">
            Unable to load dashboard data
          </h1>

          <p className="mt-3 text-sm leading-6 text-slate-600">
            {error}
          </p>

          <p className="mt-2 text-xs text-slate-500">
            Confirm that the spreadsheet is shared as Anyone
            with the link — Viewer and that the tab name is
            exactly Profiles.
          </p>

          <button
            onClick={loadProfiles}
            className="mt-5 inline-flex items-center gap-2 rounded-xl bg-blue-600 px-4 py-2.5 text-sm font-bold text-white hover:bg-blue-700"
          >
            <RefreshCw className="h-4 w-4" />
            Retry connection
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
              <h1 className="text-xl font-extrabold text-blue-700">
                Lead & Network Intelligence
              </h1>

              <p className="text-xs text-slate-500">
                Showing {filteredProfiles.length} of {profiles.length} unique profiles
              </p>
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

            <select
              className="rounded-xl border bg-slate-50 p-2.5 text-sm font-medium"
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
            >
              <option value="ALL">
                All Categories ({profiles.length})
              </option>
              <option value="Currently Working">
                Currently Working
              </option>
              <option value="Past Working">
                Past Working (Not Active)
              </option>
              <option value="Student">
                Students Only
              </option>
            </select>

            <select
              className="rounded-xl border bg-slate-50 p-2.5 text-sm font-medium"
              value={companyFilter}
              onChange={(e) => setCompanyFilter(e.target.value)}
            >
              <option value="ALL">
                All Companies ({companies.length})
              </option>

              {companies.map(([comp, count]) => (
                <option key={comp} value={comp}>
                  {comp} ({count})
                </option>
              ))}
            </select>

            <select
              className="rounded-xl border bg-slate-50 p-2.5 text-sm font-medium"
              value={collegeFilter}
              onChange={(e) => setCollegeFilter(e.target.value)}
            >
              <option value="ALL">
                All Universities/Colleges ({colleges.length})
              </option>

              {colleges.map(([coll, count]) => (
                <option key={coll} value={coll}>
                  {coll} ({count})
                </option>
              ))}
            </select>

            <select
              className="rounded-xl border bg-slate-50 p-2.5 text-sm font-medium"
              value={cityFilter}
              onChange={(e) => setCityFilter(e.target.value)}
            >
              <option value="ALL">
                All Cities ({cities.length})
              </option>

              {cities.map((city) => (
                <option key={city} value={city}>
                  {city}
                </option>
              ))}
            </select>

          </div>
        </div>
      </div>

      <div className="mx-auto grid max-w-7xl grid-cols-1 gap-4 p-4 sm:grid-cols-2 lg:grid-cols-3">

        {filteredProfiles.map((person) => (
          <Link
            href={`/profile/${encodeURIComponent(person.id)}`}
            key={person.id}
          >
            <div className="flex h-full cursor-pointer flex-col justify-between rounded-2xl border border-slate-200 bg-white p-4 transition hover:border-blue-400 hover:shadow-md">

              <div className="flex items-start gap-3.5">

                <img
                  src={person.photoUrl || avatarUrl(person.name)}
                  alt={person.name || "Profile"}
                  onError={(e) => {
                    e.currentTarget.onerror = null;
                    e.currentTarget.src = avatarUrl(person.name);
                  }}
                  className="h-14 w-14 shrink-0 rounded-full border object-cover"
                />

                <div className="min-w-0">

                  <h2 className="truncate text-base font-bold">
                    {person.name || "Name unavailable"}
                  </h2>

                  <p className="mt-0.5 line-clamp-2 text-xs text-slate-600">
                    {person.headline}
                  </p>

                  <div className="mt-2 flex flex-wrap items-center gap-1.5">

                    <span
                      className={`rounded-full px-2 py-0.5 text-[11px] font-semibold ${
                        person.status === "Currently Working"
                          ? "bg-emerald-100 text-emerald-800"
                          : person.status === "Student"
                          ? "bg-purple-100 text-purple-800"
                          : "bg-amber-100 text-amber-800"
                      }`}
                    >
                      {person.status || "Unclassified"}
                    </span>

                    <span className="max-w-[140px] truncate text-[11px] text-slate-500">
                      {person.location?.split(",")[0]}
                    </span>

                  </div>
                </div>
              </div>

              <div className="mt-4 flex items-center justify-between gap-2 border-t border-slate-100 pt-3 text-xs">

                <span className="truncate font-medium text-slate-600">
                  {person.status === "Student"
                    ? person.standardizedCollege
                    : person.standardizedCompany}
                </span>

                <span className="shrink-0 rounded-lg bg-blue-50 px-2 py-1 font-bold text-blue-700">
                  Ticket: {person.employeeTicketSizeINR || "Not estimated"}
                </span>

              </div>
            </div>
          </Link>
        ))}

        {filteredProfiles.length === 0 && (
          <div className="col-span-full rounded-2xl border bg-white p-10 text-center text-sm text-slate-500">
            No profiles match these filters.
          </div>
        )}

      </div>
    </div>
  );
}
