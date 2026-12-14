import { useState } from 'react'
import { BookOpen, CheckCircle, GraduationCap, School, Users } from 'lucide-react'
import { classDistribution } from '../../data/adminData'

export function AdminAcademics() {
  return (
    <div className="space-y-6 max-w-7xl mx-auto">
      <div>
        <h1 className="font-display text-2xl font-bold text-slate-900 sm:text-3xl">
          Academic Structure &amp; Class Stages
        </h1>
        <p className="text-xs text-slate-500 mt-1">
          Classrooms, sections, Islamic curriculum integration, and class teachers
        </p>
      </div>

      {classDistribution.length === 0 ? (
        <div className="rounded-3xl border border-dashed border-slate-200 bg-white p-10 text-center">
          <School className="mx-auto h-8 w-8 text-slate-300" />
          <p className="mt-3 text-sm font-bold text-slate-700">No class stages configured yet</p>
          <p className="mt-1 text-xs text-slate-400">
            Create classes and sections under Academic &rarr; Control Classes to see them here.
          </p>
        </div>
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {classDistribution.map((c, idx) => (
            <div
              key={c.name}
              className="rounded-3xl border border-slate-200/90 bg-white p-5 shadow-xs space-y-3 hover:shadow-md transition-shadow"
            >
              <div className="flex items-center justify-between">
                <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-forest text-gold-200 font-bold text-xs">
                  0{idx + 1}
                </span>
                <span className="rounded bg-slate-100 border border-slate-200 px-2 py-0.5 text-[10px] font-bold text-slate-700">
                  2 Sections (A &amp; B)
                </span>
              </div>

              <h3 className="font-display text-lg font-bold text-slate-900">
                {c.name}
              </h3>

              <div className="rounded-2xl border border-slate-100 bg-slate-50 p-3 text-xs space-y-1.5">
                <div className="flex justify-between">
                  <span className="text-slate-500">Total Capacity:</span>
                  <span className="font-bold text-slate-900">{c.count} Students</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-500">Boys / Girls:</span>
                  <span className="text-slate-700">{c.boys} Boys / {c.girls} Girls</span>
                </div>
                <div className="flex justify-between border-t border-slate-200/60 pt-1.5">
                  <span className="text-slate-500">Curriculum:</span>
                  <span className="font-bold text-emerald-800">Samacheer + Dheeniyath</span>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  )
}
