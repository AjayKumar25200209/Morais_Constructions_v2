
import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import {
  FiArrowRight,
  FiBriefcase,
  FiCheck,
  FiClock,
  FiPlus,
  FiTrendingUp,
} from 'react-icons/fi'

import { apiRequest } from '../services/api.js'
import LoadingState from '../components/ui/LoadingState.jsx'

const PAGE_LIMIT = 100

export default function DashboardPage() {
  const [projects, setProjects] = useState([])
  const [total, setTotal] = useState(0)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  useEffect(() => {
    let active = true

    async function loadProjects() {
      try {
        const firstPage = await apiRequest(
          `/projects?page=1&limit=${PAGE_LIMIT}`
        )

        let allProjects = firstPage.items || []

        for (
          let currentPage = 2;
          currentPage <= firstPage.total_pages;
          currentPage += 1
        ) {
          const nextPage = await apiRequest(
            `/projects?page=${currentPage}&limit=${PAGE_LIMIT}`
          )

          allProjects = allProjects.concat(nextPage.items || [])
        }

        if (active) {
          setProjects(allProjects)
          setTotal(firstPage.total || 0)
        }
      } catch (requestError) {
        if (active) setError(requestError.message)
      } finally {
        if (active) setLoading(false)
      }
    }

    loadProjects()

    return () => {
      active = false
    }
  }, [])

  const activeCount = projects.filter(
    (project) => project.is_active
  ).length

  const ongoingCount = projects.filter(
    (project) => project.completion_status === 'Ongoing'
  ).length

  const completedCount = projects.filter(
    (project) => project.completion_status === 'Completed'
  ).length

  const recentProjects = projects.slice(0, 5)

  const statistics = [
    {
      label: 'Total Projects',
      value: total,
      icon: FiBriefcase,
    },
    {
      label: 'Active Projects',
      value: activeCount,
      icon: FiTrendingUp,
    },
    {
      label: 'Ongoing Projects',
      value: ongoingCount,
      icon: FiClock,
    },
    {
      label: 'Completed Projects',
      value: completedCount,
      icon: FiCheck,
    },
  ]

  return (
    <div className="grid gap-5 lg:gap-6">

      {/* Page Heading */}
      <section className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <p className="text-[10px] font-semibold uppercase tracking-[0.14em] text-slate-400">
            Dashboard
          </p>

          <h1 className="mt-1 text-[24px] font-semibold tracking-tight text-[#1F2937] sm:text-[26px]">
            Project overview
          </h1>

          <p className="mt-1 text-xs text-slate-500 sm:text-[13px]">
            A clear view of your project portfolio.
          </p>
        </div>

        <Link
          to="/projects"
          className="inline-flex h-10 w-fit items-center gap-2 rounded-md bg-[#243E80] px-4 text-xs font-medium text-white transition-colors hover:bg-[#223671]"
        >
          <FiPlus size={15} />
          Add project
        </Link>
      </section>

      {/* Error */}
      {error && (
        <div
          className="rounded-md border border-red-200 bg-red-50 px-4 py-3 text-xs text-red-700"
          role="alert"
        >
          Unable to load project statistics: {error}
        </div>
      )}

      {/* Project Statistics */}
      <section aria-label="Project statistics">
        {loading ? (
          <div className="rounded-lg border border-slate-200 bg-white">
            <LoadingState label="Loading project statistics..." />
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-4">
            {statistics.map((stat) => (
              <div
                key={stat.label}
                className="flex min-h-[88px] items-center gap-3 rounded-lg border border-slate-200 bg-white px-4 py-3 shadow-[0_1px_2px_rgba(31,41,55,0.03)]"
              >
                <div className="grid h-9 w-9 shrink-0 place-items-center rounded-md bg-[#243E80]/[0.07] text-[#243E80]">
                  <stat.icon size={17} strokeWidth={1.8} />
                </div>

                <div className="min-w-0">
                  <p className="text-[12px] font-medium text-slate-500">
                    {stat.label}
                  </p>

                  <p className="mt-0.5 text-[22px] font-semibold leading-7 tracking-tight text-[#1F2937]">
                    {stat.value}
                  </p>
                </div>
              </div>
            ))}
          </div>
        )}
      </section>

      {/* Recent Projects */}
      <section className="overflow-hidden rounded-lg border border-slate-200 bg-white shadow-[0_1px_2px_rgba(31,41,55,0.03)]">

        {/* Section Header */}
        <div className="flex items-center justify-between gap-4 border-b border-slate-100 px-4 py-3.5 sm:px-5">
          <div>
            <h2 className="text-[13px] font-semibold text-[#1F2937]">
              Recent projects
            </h2>

            <p className="mt-0.5 text-[11px] text-slate-500">
              Latest additions to your portfolio.
            </p>
          </div>

          <Link
            to="/projects"
            className="inline-flex shrink-0 items-center gap-1.5 rounded-md px-2 py-1.5 text-[11px] font-semibold text-[#243E80] transition-colors hover:bg-[#243E80]/[0.05] hover:text-[#223671]"
          >
            View all
            <FiArrowRight size={13} />
          </Link>
        </div>

        {/* Loading */}
        {loading ? (
          <LoadingState label="Loading projects..." />
        ) : recentProjects.length === 0 ? (
          /* Empty State */
          <div className="px-5 py-10 text-center">
            <span className="mx-auto grid h-10 w-10 place-items-center rounded-lg bg-[#243E80]/[0.07] text-[#243E80]">
              <FiBriefcase size={18} />
            </span>

            <h3 className="mt-3 text-[13px] font-semibold text-slate-800">
              No projects yet
            </h3>

            <p className="mt-1 text-xs text-slate-500">
              Add your first project to get started.
            </p>

            <Link
              to="/projects"
              className="mt-3 inline-flex h-8 items-center gap-2 rounded-md bg-[#243E80] px-3 text-xs font-medium text-white transition-colors hover:bg-[#223671]"
            >
              <FiPlus size={14} />
              Add project
            </Link>
          </div>
        ) : (
          /* Projects Table */
          <div className="overflow-x-auto">
            <table className="w-full min-w-[620px] text-left">
              <thead className="bg-[#F7F8FA]">
                <tr className="text-[9px] font-semibold uppercase tracking-[0.1em] text-slate-500">
                  <th className="px-5 py-2.5">Project</th>
                  <th className="px-4 py-2.5">Category</th>
                  <th className="px-4 py-2.5">Location</th>
                  <th className="px-4 py-2.5">Status</th>
                </tr>
              </thead>

              <tbody>
                {recentProjects.map((project) => (
                  <tr
                    key={project.id}
                    className="border-t border-slate-100 text-xs text-slate-600 transition-colors hover:bg-slate-50/70"
                  >
                    {/* Project */}
                    <td className="px-5 py-2.5">
                      <div className="flex items-center gap-3">
                        {project.cover_image ? (
                          <img
                            className="h-9 w-11 shrink-0 rounded-md border border-slate-100 object-cover"
                            src={project.cover_image}
                            alt=""
                          />
                        ) : (
                          <span className="grid h-9 w-11 shrink-0 place-items-center rounded-md bg-slate-100 text-slate-400">
                            <FiBriefcase size={16} />
                          </span>
                        )}

                        <span className="grid min-w-0 gap-0.5">
                          <strong className="truncate text-xs font-medium text-slate-800">
                            {project.title}
                          </strong>

                          <small className="truncate text-[10px] text-slate-400">
                            {project.slug}
                          </small>
                        </span>
                      </div>
                    </td>

                    {/* Category */}
                    <td className="px-4 py-2.5">
                      {project.category || '—'}
                    </td>

                    {/* Location */}
                    <td className="px-4 py-2.5">
                      {[project.city, project.country]
                        .filter(Boolean)
                        .join(', ') || '—'}
                    </td>

                    {/* Status */}
                    <td className="px-4 py-2.5">
                      <span
                        className={`inline-flex items-center gap-1.5 text-[10px] font-medium ${
                          project.completion_status === 'Completed'
                            ? 'text-[#243E80]'
                            : 'text-slate-500'
                        }`}
                      >
                        <i
                          className={`h-1.5 w-1.5 rounded-full ${
                            project.completion_status === 'Completed'
                              ? 'bg-[#96C9ED]'
                              : 'bg-slate-400'
                          }`}
                        />

                        {project.completion_status || '—'}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  )
}
