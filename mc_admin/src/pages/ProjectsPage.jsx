import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import {
  FiAlertCircle,
  FiArrowLeft,
  FiArrowRight,
  FiBriefcase,
  FiEdit2,
  FiEye,
  FiPlus,
  FiRefreshCw,
  FiSearch,
  FiX,
} from "react-icons/fi";

import LoadingState from "../components/ui/LoadingState.jsx";
import { apiRequest } from "../services/api.js";

const PAGE_SIZE = 10;

const CATEGORIES = [
  "Construction",
  "Interior",
  "Architecture",
  "Renovation",
  "Commercial",
  "Residential",
];

const controlClass =
  "h-9 rounded-lg border border-slate-200 bg-white px-3 text-xs text-slate-700 outline-none transition focus:border-[#243E80] focus:ring-2 focus:ring-[#243E80]/10";

export default function ProjectsPage() {
  const [result, setResult] = useState({
    items: [],
    total: 0,
    page: 1,
    limit: PAGE_SIZE,
    total_pages: 0,
  });

  const [settledQuery, setSettledQuery] = useState("");
  const [refreshCount, setRefreshCount] = useState(0);
  const [error, setError] = useState("");

  const [search, setSearch] = useState("");
  const [category, setCategory] = useState("");
  const [status, setStatus] = useState("");
  const [page, setPage] = useState(1);

  const queryKey = `${page}:${category}:${status}:${refreshCount}`;

  useEffect(() => {
    let cancelled = false;

    const params = new URLSearchParams({
      page: String(page),
      limit: String(PAGE_SIZE),
    });

    const requestKey = `${page}:${category}:${status}:${refreshCount}`;

    if (category) params.set("category", category);
    if (status) params.set("is_active", status);

    apiRequest(`/projects?${params}`)
      .then((response) => {
        if (cancelled) return;

        setResult(response);
        setError("");
        setSettledQuery(requestKey);
      })
      .catch((requestError) => {
        if (cancelled) return;

        setError(requestError.message || "Unable to load projects.");
        setSettledQuery(requestKey);
      });

    return () => {
      cancelled = true;
    };
  }, [page, category, status, refreshCount]);

  const loading = settledQuery !== queryKey;

  const visibleProjects = result.items.filter((project) => {
    const query = search.trim().toLowerCase();

    if (!query) return true;

    return [
      project.title,
      project.slug,
      project.category,
      project.city,
      project.state,
      project.country,
    ].some((value) => value?.toLowerCase().includes(query));
  });

  const hasFilters = Boolean(search || category || status);

  const clearFilters = () => {
    setSearch("");
    setCategory("");
    setStatus("");
    setPage(1);
  };

  const startRecord = result.total ? (page - 1) * PAGE_SIZE + 1 : 0;

  const endRecord = Math.min(page * PAGE_SIZE, result.total);

  return (
    <div className="space-y-5 lg:space-y-6">
      {/* Page heading */}
      <section className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <p className="text-[10px] font-semibold uppercase tracking-[0.13em] text-slate-400">
            Portfolio
          </p>

          <h1 className="mt-1 text-2xl font-semibold tracking-tight text-[#1F2937]">
            Projects
          </h1>

          <p className="mt-1.5 text-xs text-slate-500 sm:text-sm">
            Manage project details and publication status.
          </p>
        </div>

        <Link
          to="/projects/new"
          className="inline-flex h-9 items-center justify-center gap-2 self-start rounded-lg bg-[#243E80] px-3.5 text-xs font-semibold text-white transition hover:bg-[#223671] sm:self-auto"
        >
          <FiPlus size={15} />
          Add project
        </Link>
      </section>

      {/* Error message */}
      {error && (
        <div className="flex items-center gap-2 rounded-lg border border-red-200 bg-red-50 px-3.5 py-3 text-xs text-red-700">
          <FiAlertCircle size={15} className="shrink-0" />
          <span>{error}</span>

          <button
            type="button"
            onClick={() => setError("")}
            className="ml-auto rounded p-1 hover:bg-red-100"
            aria-label="Dismiss error"
          >
            <FiX size={15} />
          </button>
        </div>
      )}

      {/* Filters */}
      <section className="rounded-xl border border-slate-200/80 bg-white p-3.5  sm:p-4">
        <div className="flex flex-col gap-3 lg:flex-row lg:items-center">
          {/* Search */}
          <div className="relative min-w-0 flex-1 lg:max-w-[360px]">
            <FiSearch
              size={15}
              className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400"
            />

            <input
              type="text"
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              placeholder="Search projects or locations..."
              aria-label="Search projects"
              className="h-9 w-full rounded-lg border border-slate-200 bg-[#F8FAFC] pl-9 pr-9 text-xs text-slate-700 outline-none transition placeholder:text-slate-400 focus:border-[#243E80] focus:bg-white focus:ring-2 focus:ring-[#243E80]/10"
            />

            {search && (
              <button
                type="button"
                onClick={() => setSearch("")}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-700"
                aria-label="Clear search"
              >
                <FiX size={14} />
              </button>
            )}
          </div>

          {/* Category and visibility */}
          <div className="flex flex-wrap items-center gap-2">
            <select
              value={category}
              onChange={(event) => {
                setCategory(event.target.value);
                setPage(1);
              }}
              aria-label="Filter by category"
              className={`${controlClass}  cursor-pointer min-w-[140px]`}
            >
              <option value="">All categories</option>
              {CATEGORIES.map((item) => (
                <option key={item} value={item}>
                  {item}
                </option>
              ))}
            </select>

            <select
              value={status}
              onChange={(event) => {
                setStatus(event.target.value);
                setPage(1);
              }}
              aria-label="Filter by visibility"
              className={`${controlClass}  cursor-pointer min-w-[125px]`}
            >
              <option value="">All visibility</option>
              <option value="true">Published</option>
              <option value="false">Hidden</option>
            </select>

            {hasFilters && (
              <button
                type="button"
                onClick={clearFilters}
                className="inline-flex h-9 items-center gap-1 rounded-lg px-2 text-xs font-medium text-slate-500 transition hover:bg-slate-100 hover:text-[#243E80]"
              >
                <FiX size={13} />
                Clear
              </button>
            )}
          </div>

          <button
            type="button"
            onClick={() => setRefreshCount((current) => current + 1)}
            disabled={loading}
            className="flex h-9 min-w-[100px] shrink-0 items-center justify-center cursor-pointer gap-2 self-end rounded-lg border border-slate-200 px-3 text-xs font-medium text-slate-600 transition hover:bg-slate-50 hover:text-[#243E80] disabled:cursor-not-allowed disabled:opacity-50 lg:ml-auto"
            aria-label="Refresh projects"
            title="Refresh projects"
          >
            <FiRefreshCw size={14} className={loading ? "animate-spin" : ""} />
            Refresh
          </button>
        </div>
      </section>

      {/* Project list */}
      <section className="overflow-hidden rounded-xl border border-slate-200/80 bg-white ">
        {/* Table heading */}
        <div className="flex flex-col justify-between gap-2 border-b border-slate-100 px-4 py-4 sm:flex-row sm:items-center sm:px-5">
          <div>
            <h2 className="text-sm font-semibold text-[#1F2937]">
              All projects
              <span className="ml-2 rounded-md bg-[#243E80]/[0.07] px-2 py-0.5 text-[10px] font-semibold text-[#243E80]">
                {result.total}
              </span>
            </h2>

            <p className="mt-1 text-[11px] text-slate-500">
              Review and manage your portfolio projects.
            </p>
          </div>

          <span className="text-[11px] text-slate-400">
            {result.total > 0
              ? `Showing ${startRecord}–${endRecord} of ${result.total}`
              : "No projects yet"}
          </span>
        </div>

        {/* Loading */}
        {loading ? (
          <div className="py-12">
            <LoadingState label="Loading projects..." />
          </div>
        ) : visibleProjects.length === 0 ? (
          /* Empty state */
          <div className="flex min-h-[250px] flex-col items-center justify-center px-5 py-10 text-center">
            <div className="grid h-11 w-11 place-items-center rounded-xl bg-[#243E80]/[0.07] text-[#243E80]">
              <FiBriefcase size={19} />
            </div>

            <h3 className="mt-3 text-sm font-semibold text-slate-800">
              {hasFilters ? "No matching projects" : "No projects yet"}
            </h3>

            <p className="mt-1 max-w-sm text-xs text-slate-500">
              {hasFilters
                ? "Try adjusting your search or filters."
                : "Add your first project to get started."}
            </p>

            {hasFilters ? (
              <button
                type="button"
                onClick={clearFilters}
                className="mt-4 rounded-lg px-3 py-2 text-xs font-semibold text-[#243E80] hover:bg-[#243E80]/[0.06]"
              >
                Clear filters
              </button>
            ) : (
              <Link
                to="/projects/new"
                className="mt-4 inline-flex h-9 items-center gap-2 rounded-lg bg-[#243E80] px-3.5 text-xs font-semibold text-white hover:bg-[#223671]"
              >
                <FiPlus size={14} />
                Add project
              </Link>
            )}
          </div>
        ) : (
          /* Projects table */
          <div className="overflow-x-auto">
            <table className="w-full min-w-[900px] text-left">
              <thead className="bg-[#F8FAFC]">
                <tr>
                  <th className="px-5 py-3 text-[10px] font-semibold uppercase tracking-[0.1em] text-slate-500">
                    Project
                  </th>

                  <th className="px-4 py-3 text-[10px] font-semibold uppercase tracking-[0.1em] text-slate-500">
                    Location
                  </th>

                  <th className="px-4 py-3 text-[10px] font-semibold uppercase tracking-[0.1em] text-slate-500">
                    Category
                  </th>

                  <th className="px-4 py-3 text-[10px] font-semibold uppercase tracking-[0.1em] text-slate-500">
                    Completion
                  </th>

                  <th className="px-4 py-3 text-[10px] font-semibold uppercase tracking-[0.1em] text-slate-500">
                    Visibility
                  </th>

                  <th className="px-5 py-3 text-right text-[10px] font-semibold uppercase tracking-[0.1em] text-slate-500">
                    Actions
                  </th>
                </tr>
              </thead>

              <tbody>
                {visibleProjects.map((project) => (
                  <tr
                    key={project.id}
                    className="border-t border-slate-100 transition-colors hover:bg-slate-50/70"
                  >
                    {/* Project */}
                    <td className="px-5 py-3.5">
                      <div className="flex items-center gap-3">
                        {project.cover_image ? (
                          <img
                            src={project.cover_image}
                            alt=""
                            className="h-11 w-14 shrink-0 rounded-lg bg-slate-100 object-cover"
                          />
                        ) : (
                          <div className="grid h-11 w-14 shrink-0 place-items-center rounded-lg bg-slate-100 text-slate-400">
                            <FiBriefcase size={17} />
                          </div>
                        )}

                        <div className="min-w-0">
                          <p className="max-w-[220px] truncate text-xs font-semibold text-slate-800">
                            {project.title}
                          </p>

                          {/* <p className="mt-1 max-w-[220px] truncate text-[10px] text-slate-400">
                            {project.slug}
                          </p> */}
                        </div>
                      </div>
                    </td>

                    {/* Location */}
                    <td className="px-4 py-3.5">
                      <p className="text-xs text-slate-700">
                        {[project.city, project.state]
                          .filter(Boolean)
                          .join(", ") || "—"}
                      </p>

                      <p className="mt-1 text-[10px] text-slate-400">
                        {project.country || "—"}
                      </p>
                    </td>

                    {/* Category */}
                    <td className="px-4 py-3.5">
                      <span className="rounded-md bg-slate-100 px-2 py-1 text-[10px] font-medium text-slate-600">
                        {project.category || "—"}
                      </span>
                    </td>

                    {/* Completion */}
                    <td className="px-4 py-3.5">
                      <span
                        className={`inline-flex items-center gap-1.5 text-[11px] font-medium ${
                          project.completion_status === "Completed"
                            ? "text-[#243E80]"
                            : "text-slate-500"
                        }`}
                      >
                        <span
                          className={`h-1.5 w-1.5 rounded-full ${
                            project.completion_status === "Completed"
                              ? "bg-[#96C9ED]"
                              : "bg-slate-400"
                          }`}
                        />
                        {project.completion_status || "—"}
                      </span>
                    </td>

                    {/* Visibility */}
                    <td className="px-4 py-3.5">
                      <span
                        className={`inline-flex items-center gap-1.5 text-[11px] font-medium ${
                          project.is_active
                            ? "text-emerald-700"
                            : "text-slate-400"
                        }`}
                      >
                        <span
                          className={`h-1.5 w-1.5 rounded-full ${
                            project.is_active
                              ? "bg-emerald-500"
                              : "bg-slate-300"
                          }`}
                        />
                        {project.is_active ? "Published" : "Hidden"}
                      </span>
                    </td>

                    {/* Actions */}
                    <td className="px-5 py-3.5">
                      <div className="flex justify-end gap-2">
                        <Link
                          to={`/projects/${project.id}`}
                          aria-label={`View ${project.title}`}
                          className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-4 text-[12px] font-semibold text-slate-600 transition hover:border-[#243E80]/30 hover:bg-slate-50 hover:text-[#243E80]"
                        >
                          <FiEye size={13} />
                          View
                        </Link>

                        {/* <Link
                          to={`/projects/${project.id}/edit`}
                          aria-label={`Edit ${project.title}`}
                          className="inline-flex h-9 items-center gap-1.5 rounded-lg bg-[#243E80] px-4 text-[12px] font-semibold text-white transition hover:bg-[#223671]"
                        >
                          <FiEdit2 size={12} />
                          Edit
                        </Link> */}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        {/* Pagination */}
        {!loading && result.total_pages > 1 && (
          <div className="flex flex-col justify-between gap-3 border-t border-slate-100 px-4 py-3 sm:flex-row sm:items-center sm:px-5">
            <p className="text-[11px] text-slate-500">
              Showing{" "}
              <span className="font-semibold text-slate-700">
                {startRecord}–{endRecord}
              </span>{" "}
              of{" "}
              <span className="font-semibold text-slate-700">
                {result.total}
              </span>{" "}
              projects
            </p>

            <div className="flex items-center gap-2">
              <button
                type="button"
                disabled={page <= 1}
                onClick={() => setPage((current) => Math.max(1, current - 1))}
                className="inline-flex h-8 items-center gap-1.5 rounded-lg border border-slate-200 px-2.5 text-[10px] font-medium text-slate-600 transition hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-40"
              >
                <FiArrowLeft size={12} />
                Previous
              </button>

              <span className="px-2 text-[11px] text-slate-500">
                <strong className="font-semibold text-slate-800">{page}</strong>
                {" / "}
                {result.total_pages}
              </span>

              <button
                type="button"
                disabled={page >= result.total_pages}
                onClick={() =>
                  setPage((current) =>
                    Math.min(result.total_pages, current + 1),
                  )
                }
                className="inline-flex h-8 items-center gap-1.5 rounded-lg border border-slate-200 px-2.5 text-[10px] font-medium text-slate-600 transition hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-40"
              >
                Next
                <FiArrowRight size={12} />
              </button>
            </div>
          </div>
        )}
      </section>
    </div>
  );
}
