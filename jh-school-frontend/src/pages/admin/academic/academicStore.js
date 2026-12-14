import { useEffect, useSyncExternalStore } from 'react'
import {
  initialAcademicState,
  teachingPeriods,
  toMinutes,
  weekDays,
} from './academicData'
import { parseJsonResponse } from '../../../lib/utils'

let state = {
  branches: [],
  academicYears: initialAcademicState.academicYears,
  classes: [],
  sections: [],
  subjects: [],
  teachers: [],
  teacherDirectory: [],
  subjectAssignments: [],
  teacherAllocations: [],
  timetableEntries: [],
  syllabusItems: [],
  syllabusIntegrations: [],
  loaded: false,
  syncError: '',
}
const listeners = new Set()
let sequence = 1
let inFlightLoad = null
let saveQueue = Promise.resolve()

function emit() {
  listeners.forEach((listener) => listener())
}

function enqueuePersist(nextState) {
  const payload = {
    classes: nextState.classes,
    sections: nextState.sections,
    subjects: nextState.subjects,
    subjectAssignments: nextState.subjectAssignments,
    teacherAllocations: nextState.teacherAllocations,
    timetableEntries: nextState.timetableEntries,
    syllabusItems: nextState.syllabusItems,
    syllabusIntegrations: nextState.syllabusIntegrations,
  }
  saveQueue = saveQueue
    .then(async () => {
      const response = await fetch('/api/academic/state', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'include',
        body: JSON.stringify(payload),
      })
      const data = await parseJsonResponse(response, 'Could not save academic changes to MySQL.')
      if (!response.ok) {
        throw new Error(data.message || 'Could not save academic changes to MySQL.')
      }
      if (state.syncError) {
        state = { ...state, syncError: '' }
        emit()
      }
    })
    .catch((error) => {
      state = { ...state, syncError: error?.message || 'Unable to save academic changes to MySQL.' }
      emit()
    })
}

function update(updater, { persist = true } = {}) {
  state = updater(state)
  emit()
  if (persist) {
    enqueuePersist(state)
  }
}

export function clearAcademicSyncError() {
  if (!state.syncError) return
  state = { ...state, syncError: '' }
  emit()
}

export function invalidateAcademicStore() {
  if (!state.loaded) return
  state = { ...state, loaded: false }
}

export async function loadAcademicStore({ force = false } = {}) {
  if (state.loaded && !force) return state
  if (inFlightLoad && !force) return inFlightLoad

  inFlightLoad = (async () => {
    try {
      const response = await fetch('/api/academic/bootstrap', { credentials: 'include' })
      const data = await parseJsonResponse(response, 'Failed to load academic records from MySQL.')
      if (!response.ok) {
        throw new Error(data.message || 'Failed to load academic records from MySQL.')
      }
      state = {
        ...state,
        branches: Array.isArray(data.branches) ? data.branches : state.branches,
        academicYears: Array.isArray(data.academicYears) ? data.academicYears : state.academicYears,
        teachers: Array.isArray(data.teachers) ? data.teachers : state.teachers,
        teacherDirectory: Array.isArray(data.teacherDirectory)
          ? data.teacherDirectory
          : (Array.isArray(data.teachers) ? data.teachers : state.teacherDirectory),
        classes: Array.isArray(data.classes) ? data.classes : state.classes,
        sections: Array.isArray(data.sections) ? data.sections : state.sections,
        subjects: Array.isArray(data.subjects) ? data.subjects : state.subjects,
        subjectAssignments: Array.isArray(data.subjectAssignments)
          ? data.subjectAssignments
          : state.subjectAssignments,
        teacherAllocations: Array.isArray(data.teacherAllocations)
          ? data.teacherAllocations
          : state.teacherAllocations,
        timetableEntries: Array.isArray(data.timetableEntries)
          ? data.timetableEntries
          : state.timetableEntries,
        syllabusItems: Array.isArray(data.syllabusItems)
          ? data.syllabusItems
          : state.syllabusItems,
        syllabusIntegrations: Array.isArray(data.syllabusIntegrations)
          ? data.syllabusIntegrations
          : state.syllabusIntegrations,
        loaded: true,
        syncError: '',
      }
      emit()
      return state
    } catch (error) {
      state = {
        ...state,
        syncError: error?.message || 'Unable to load academic data from backend.',
      }
      emit()
      throw error
    } finally {
      inFlightLoad = null
    }
  })()

  return inFlightLoad
}

function uid(prefix) {
  sequence += 1
  return `${prefix}-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}-${sequence}`
}

function subscribe(listener) {
  listeners.add(listener)
  return () => listeners.delete(listener)
}

function getSnapshot() {
  return state
}

export function syncAcademicBranches(branchesList) {
  if (!Array.isArray(branchesList)) return
  const normalized = branchesList
    .filter((branch) => branch && String(branch.id || '') !== 'all')
    .map((branch) => ({
      id: String(branch.id),
      name: String(branch.name || branch.shortName || branch.id),
      shortName: String(branch.shortName || branch.name || branch.id),
      code: String(branch.code || branch.id),
    }))
  const same =
    normalized.length === state.branches.length &&
    normalized.every(
      (b, idx) =>
        state.branches[idx] &&
        state.branches[idx].id === b.id &&
        state.branches[idx].name === b.name &&
        state.branches[idx].shortName === b.shortName &&
        state.branches[idx].code === b.code,
    )
  if (same) return
  state = { ...state, branches: normalized }
  emit()
}

export function useAcademicStore(branchesList) {
  const snapshot = useSyncExternalStore(subscribe, getSnapshot, getSnapshot)
  useEffect(() => {
    loadAcademicStore().catch(() => {})
  }, [])
  useEffect(() => {
    if (Array.isArray(branchesList) && branchesList.length > 0) {
      syncAcademicBranches(branchesList)
    }
  }, [branchesList])
  return snapshot
}

export function getAcademicState() {
  return state
}

export function getBranch(branchId) {
  return state.branches.find((branch) => branch.id === branchId)
}

export function getClassesForBranch(branchId) {
  return state.classes.filter((item) => item.branchId === branchId)
}

export function getSectionsForClass(classId) {
  return state.sections.filter((item) => item.classId === classId)
}

export function getClass(classId) {
  return state.classes.find((item) => item.id === classId)
}

export function getSection(sectionId) {
  return state.sections.find((item) => item.id === sectionId)
}

export function getTeacher(teacherId) {
  return (
    state.teachers.find((item) => item.id === teacherId) ||
    state.teacherDirectory.find((item) => item.id === teacherId)
  )
}

export function getSubject(subjectId) {
  return state.subjects.find((item) => item.id === subjectId)
}

export function getAssignedSubjectIds(classId, sectionId, academicYear) {
  const assignment = state.subjectAssignments.find(
    (item) =>
      item.classId === classId &&
      item.sectionId === sectionId &&
      (!academicYear || item.academicYear === academicYear),
  )
  return assignment ? assignment.subjectIds : []
}

export function getAssignedSubjects(classId, sectionId, academicYear) {
  const ids = getAssignedSubjectIds(classId, sectionId, academicYear)
  return state.subjects.filter((subject) => ids.includes(subject.id))
}

export function getSubjectTeacherAllocations(
  sectionId,
  subjectId,
  { activeOnly = true, academicYear } = {},
) {
  return state.teacherAllocations.filter(
    (item) =>
      item.sectionId === sectionId &&
      item.type === 'Subject Teacher' &&
      item.subjectId === subjectId &&
      (!activeOnly || item.status === 'Active') &&
      (!academicYear || item.academicYear === academicYear),
  )
}

export function getSectionAllocations(sectionId) {
  return state.teacherAllocations.filter((item) => item.sectionId === sectionId)
}

function normalizeSectionTeacher(sections, sectionId, teacherId) {
  return sections.map((section) =>
    section.id === sectionId ? { ...section, classTeacherId: teacherId } : section,
  )
}

/* ---------------------------------- Classes --------------------------------- */

export function addClass(payload) {
  const newClass = { id: uid('cls'), ...payload }
  update((prev) => ({ ...prev, classes: [...prev.classes, newClass] }))
  return newClass
}

export function updateClass(classId, payload) {
  update((prev) => ({
    ...prev,
    classes: prev.classes.map((item) => (item.id === classId ? { ...item, ...payload } : item)),
  }))
}

export function deleteClass(classId) {
  update((prev) => {
    const sectionIds = new Set(
      prev.sections.filter((section) => section.classId === classId).map((section) => section.id),
    )
    return {
      ...prev,
      classes: prev.classes.filter((item) => item.id !== classId),
      sections: prev.sections.filter((section) => section.classId !== classId),
      subjectAssignments: prev.subjectAssignments.filter(
        (item) => item.classId !== classId && !sectionIds.has(item.sectionId),
      ),
      teacherAllocations: prev.teacherAllocations.filter(
        (item) => item.classId !== classId && !sectionIds.has(item.sectionId),
      ),
      timetableEntries: prev.timetableEntries.filter(
        (item) => item.classId !== classId && !sectionIds.has(item.sectionId),
      ),
    }
  })
}

/* --------------------------------- Sections --------------------------------- */

export function addSection(payload) {
  const newSection = {
    id: uid('sec'),
    assignedStudents: 0,
    classTeacherId: payload.classTeacherId || null,
    ...payload,
  }
  update((prev) => ({ ...prev, sections: [...prev.sections, newSection] }))
  if (newSection.classTeacherId && newSection.status === 'Active') {
    upsertClassTeacherForSection(newSection.id, newSection.classTeacherId)
  }
  return newSection
}

export function updateSection(sectionId, payload) {
  update((prev) => ({
    ...prev,
    sections: prev.sections.map((item) =>
      item.id === sectionId ? { ...item, ...payload } : item,
    ),
  }))
  if (payload.classTeacherId && payload.status !== 'Inactive') {
    upsertClassTeacherForSection(sectionId, payload.classTeacherId)
  } else {
    update((prev) => ({
      ...prev,
      teacherAllocations: prev.teacherAllocations.map((item) =>
        item.sectionId === sectionId &&
        item.type === 'Class Teacher' &&
        item.status === 'Active'
          ? { ...item, status: 'Inactive' }
          : item,
      ),
    }))
  }
}

function upsertClassTeacherForSection(sectionId, teacherId) {
  const section = getSection(sectionId)
  if (!section) return
  const existing = state.teacherAllocations.find(
    (item) =>
      item.sectionId === sectionId && item.type === 'Class Teacher' && item.status === 'Active',
  )
  if (existing && existing.teacherId === teacherId) return
  update((prev) => ({
    ...prev,
    teacherAllocations: prev.teacherAllocations.map((item) =>
      item.sectionId === sectionId && item.type === 'Class Teacher' && item.status === 'Active'
        ? { ...item, status: 'Inactive' }
        : item,
    ),
  }))
  addTeacherAllocation({
    branchId: section.branchId,
    classId: section.classId,
    sectionId,
    teacherId,
    type: 'Class Teacher',
    subjectId: null,
    academicYear: section.academicYear || '2026-2027',
    effectiveFrom: new Date().toISOString().slice(0, 10),
    status: 'Active',
  })
}

export function deleteSection(sectionId) {
  update((prev) => ({
    ...prev,
    sections: prev.sections.filter((item) => item.id !== sectionId),
    subjectAssignments: prev.subjectAssignments.filter((item) => item.sectionId !== sectionId),
    teacherAllocations: prev.teacherAllocations.filter((item) => item.sectionId !== sectionId),
    timetableEntries: prev.timetableEntries.filter((item) => item.sectionId !== sectionId),
  }))
}

/* --------------------------------- Subjects --------------------------------- */

export function addSubject(payload) {
  const newSubject = { id: uid('sub'), ...payload }
  update((prev) => ({ ...prev, subjects: [...prev.subjects, newSubject] }))
  return newSubject
}

export function updateSubject(subjectId, payload) {
  update((prev) => ({
    ...prev,
    subjects: prev.subjects.map((item) =>
      item.id === subjectId ? { ...item, ...payload } : item,
    ),
  }))
}

export function deleteSubject(subjectId) {
  update((prev) => ({
    ...prev,
    subjects: prev.subjects.filter((item) => item.id !== subjectId),
    subjectAssignments: prev.subjectAssignments.map((item) => ({
      ...item,
      subjectIds: item.subjectIds.filter((id) => id !== subjectId),
    })),
    teacherAllocations: prev.teacherAllocations.filter(
      (item) => !(item.type === 'Subject Teacher' && item.subjectId === subjectId),
    ),
    timetableEntries: prev.timetableEntries.filter((item) => item.subjectId !== subjectId),
  }))
}

/* --------------------------- Subject assignments ---------------------------- */

export function saveSubjectAssignment({ branchId, academicYear, classId, sectionId, subjectIds }) {
  update((prev) => {
    const existing = prev.subjectAssignments.find(
      (item) =>
        item.branchId === branchId &&
        item.classId === classId &&
        item.sectionId === sectionId &&
        item.academicYear === academicYear,
    )
    const nextRecord = existing
      ? { ...existing, subjectIds: [...subjectIds] }
      : {
          id: uid('sa'),
          branchId,
          academicYear,
          classId,
          sectionId,
          subjectIds: [...subjectIds],
        }

    const usedSubjectIds = new Set(subjectIds)
    const teacherAllocations = prev.teacherAllocations.map((item) => {
      if (
        item.sectionId === sectionId &&
        item.type === 'Subject Teacher' &&
        item.subjectId &&
        !usedSubjectIds.has(item.subjectId) &&
        item.status === 'Active' &&
        item.academicYear === academicYear
      ) {
        return { ...item, status: 'Inactive' }
      }
      return item
    })

    const timetableEntries = prev.timetableEntries.filter(
      (item) =>
        !(
          item.sectionId === sectionId &&
          item.academicYear === academicYear &&
          !usedSubjectIds.has(item.subjectId)
        ),
    )

    return {
      ...prev,
      subjectAssignments: existing
        ? prev.subjectAssignments.map((item) => (item.id === existing.id ? nextRecord : item))
        : [...prev.subjectAssignments, nextRecord],
      teacherAllocations,
      timetableEntries,
    }
  })
}

/* ---------------------------- Teacher allocations --------------------------- */

function teacherConflictForSection(sectionId, teacherId, type, subjectId, ignoreId, academicYear) {
  return state.teacherAllocations.find(
    (item) =>
      item.id !== ignoreId &&
      item.sectionId === sectionId &&
      item.teacherId === teacherId &&
      item.type === type &&
      (type === 'Class Teacher' || item.subjectId === subjectId) &&
      item.status === 'Active' &&
      (!academicYear || item.academicYear === academicYear),
  )
}

export function findDuplicateAllocation({
  sectionId,
  teacherId,
  type,
  subjectId,
  ignoreId,
  academicYear,
}) {
  return teacherConflictForSection(
    sectionId,
    teacherId,
    type,
    subjectId,
    ignoreId,
    academicYear,
  )
}

export function findActiveClassTeacher(sectionId, ignoreId, academicYear) {
  return state.teacherAllocations.find(
    (item) =>
      item.id !== ignoreId &&
      item.sectionId === sectionId &&
      item.type === 'Class Teacher' &&
      item.status === 'Active' &&
      (!academicYear || item.academicYear === academicYear),
  )
}

export function addTeacherAllocation(payload) {
  const newAllocation = { id: uid('alloc'), ...payload }
  update((prev) => {
    let allocations = prev.teacherAllocations
    if (newAllocation.type === 'Class Teacher' && newAllocation.status === 'Active') {
      allocations = allocations.map((item) =>
        item.sectionId === newAllocation.sectionId &&
        item.type === 'Class Teacher' &&
        item.status === 'Active' &&
        (!newAllocation.academicYear || item.academicYear === newAllocation.academicYear)
          ? { ...item, status: 'Inactive' }
          : item,
      )
    }
    return {
      ...prev,
      teacherAllocations: [...allocations, newAllocation],
      sections:
        newAllocation.type === 'Class Teacher' && newAllocation.status === 'Active'
          ? normalizeSectionTeacher(prev.sections, newAllocation.sectionId, newAllocation.teacherId)
          : prev.sections,
    }
  })
  return newAllocation
}

export function updateTeacherAllocation(allocationId, payload) {
  update((prev) => {
    const existing = prev.teacherAllocations.find((item) => item.id === allocationId)
    if (!existing) return prev

    let allocations = prev.teacherAllocations.map((item) =>
      item.id === allocationId ? { ...item, ...payload } : item,
    )
    if (payload.type === 'Class Teacher' && payload.status === 'Active') {
      allocations = allocations.map((item) =>
        item.id !== allocationId &&
        item.sectionId === payload.sectionId &&
        item.type === 'Class Teacher' &&
        item.status === 'Active' &&
        (!payload.academicYear || item.academicYear === payload.academicYear)
          ? { ...item, status: 'Inactive' }
          : item,
      )
    }

    let sections = prev.sections
    if (existing.type === 'Class Teacher' && existing.status === 'Active') {
      const movedAway =
        payload.type !== 'Class Teacher' ||
        payload.status !== 'Active' ||
        payload.sectionId !== existing.sectionId ||
        payload.academicYear !== existing.academicYear
      if (movedAway) {
        const replacement = allocations.find(
          (item) =>
            item.id !== allocationId &&
            item.sectionId === existing.sectionId &&
            item.type === 'Class Teacher' &&
            item.status === 'Active',
        )
        sections = normalizeSectionTeacher(
          sections,
          existing.sectionId,
          replacement ? replacement.teacherId : null,
        )
      }
    }

    if (payload.type === 'Class Teacher' && payload.status === 'Active') {
      sections = normalizeSectionTeacher(sections, payload.sectionId, payload.teacherId)
    }

    return { ...prev, teacherAllocations: allocations, sections }
  })
}

export function deleteTeacherAllocation(allocationId) {
  update((prev) => {
    const target = prev.teacherAllocations.find((item) => item.id === allocationId)
    let sections = prev.sections
    if (target && target.type === 'Class Teacher') {
      const replacement = prev.teacherAllocations.find(
        (item) =>
          item.id !== allocationId &&
          item.sectionId === target.sectionId &&
          item.type === 'Class Teacher' &&
          item.status === 'Active',
      )
      sections = normalizeSectionTeacher(
        prev.sections,
        target.sectionId,
        replacement ? replacement.teacherId : null,
      )
    }
    return {
      ...prev,
      teacherAllocations: prev.teacherAllocations.filter((item) => item.id !== allocationId),
      sections,
    }
  })
}

/* -------------------------------- Timetable -------------------------------- */

export function addTimetableEntry(payload) {
  const newEntry = { id: uid('tt'), ...payload }
  update((prev) => ({ ...prev, timetableEntries: [...prev.timetableEntries, newEntry] }))
  return newEntry
}

export function updateTimetableEntry(entryId, payload) {
  update((prev) => ({
    ...prev,
    timetableEntries: prev.timetableEntries.map((item) =>
      item.id === entryId ? { ...item, ...payload } : item,
    ),
  }))
}

export function deleteTimetableEntry(entryId) {
  update((prev) => ({
    ...prev,
    timetableEntries: prev.timetableEntries.filter((item) => item.id !== entryId),
  }))
}

export function findClassSlotConflict({ sectionId, day, periodId, ignoreId, academicYear }) {
  return state.timetableEntries.find(
    (item) =>
      item.id !== ignoreId &&
      item.sectionId === sectionId &&
      item.day === day &&
      item.periodId === periodId &&
      (!academicYear || item.academicYear === academicYear),
  )
}

export function findTeacherTimeConflict({ teacherId, day, startTime, endTime, ignoreId, academicYear }) {
  const start = toMinutes(startTime)
  const end = toMinutes(endTime)
  return state.timetableEntries.find((item) => {
    if (item.id === ignoreId || item.teacherId !== teacherId || item.day !== day) return false
    if (academicYear && item.academicYear !== academicYear) return false
    return toMinutes(item.startTime) < end && start < toMinutes(item.endTime)
  })
}

export function getSectionEntries(classId, sectionId) {
  return state.timetableEntries.filter(
    (item) => item.classId === classId && item.sectionId === sectionId,
  )
}

export function getTeacherEntries(teacherId) {
  return state.timetableEntries.filter((item) => item.teacherId === teacherId)
}

export function getTeacherConflictInfo(teacherId) {
  const entries = getTeacherEntries(teacherId)
  const conflictingIds = new Set()
  const groups = []

  weekDays.forEach((day) => {
    const dayEntries = entries.filter((item) => item.day === day)
    dayEntries.forEach((first, index) => {
      dayEntries.slice(index + 1).forEach((second) => {
        const overlaps =
          toMinutes(first.startTime) < toMinutes(second.endTime) &&
          toMinutes(second.startTime) < toMinutes(first.endTime)
        if (overlaps) {
          conflictingIds.add(first.id)
          conflictingIds.add(second.id)
        }
      })
    })
  })

  return { entries, conflictingIds, groups }
}

export function copyTimetableToDay({ sectionId, fromDay, toDay, academicYear }) {
  const sourceEntries = state.timetableEntries.filter(
    (item) =>
      item.sectionId === sectionId &&
      item.day === fromDay &&
      (!academicYear || item.academicYear === academicYear),
  )
  if (!sourceEntries.length) return { copied: 0, skipped: 0 }

  const teacherBusy = new Set(
    state.timetableEntries
      .filter(
        (item) =>
          item.sectionId !== sectionId &&
          item.day === toDay &&
          (!academicYear || item.academicYear === academicYear),
      )
      .map((item) => `${item.periodId}-${item.teacherId}`),
  )

  let copied = 0
  let skipped = 0
  const copies = []
  sourceEntries.forEach((entry) => {
    const key = `${entry.periodId}-${entry.teacherId}`
    if (teacherBusy.has(key)) {
      skipped += 1
      return
    }
    teacherBusy.add(key)
    copied += 1
    copies.push({
      ...entry,
      id: uid('tt'),
      day: toDay,
    })
  })

  update((prev) => ({
    ...prev,
    timetableEntries: [
      ...prev.timetableEntries.filter(
        (item) =>
          !(
            item.sectionId === sectionId &&
            item.day === toDay &&
            (!academicYear || item.academicYear === academicYear)
          ),
      ),
      ...copies,
    ],
  }))

  return { copied, skipped }
}

export function copyTimetableToSection({ fromSectionId, targetClassId, targetSectionId, academicYear }) {
  const sourceEntries = state.timetableEntries.filter(
    (item) =>
      item.sectionId === fromSectionId &&
      (!academicYear || item.academicYear === academicYear),
  )
  if (!sourceEntries.length) return { copied: 0, skipped: 0 }

  const targetSubjectIds = new Set(
    getAssignedSubjectIds(targetClassId, targetSectionId, academicYear),
  )
  const targetAllocations = state.teacherAllocations.filter(
    (item) =>
      item.sectionId === targetSectionId &&
      item.type === 'Subject Teacher' &&
      item.status === 'Active' &&
      (!academicYear || item.academicYear === academicYear),
  )
  const teacherBusy = new Set(
    state.timetableEntries
      .filter(
        (item) =>
          item.sectionId !== targetSectionId &&
          (!academicYear || item.academicYear === academicYear),
      )
      .map((item) => `${item.day}-${item.periodId}-${item.teacherId}`),
  )

  let copied = 0
  let skipped = 0
  const copies = []
  sourceEntries.forEach((entry) => {
    if (!targetSubjectIds.has(entry.subjectId)) {
      skipped += 1
      return
    }

    let teacherId = entry.teacherId
    const isAllocated = targetAllocations.some(
      (allocation) =>
        allocation.subjectId === entry.subjectId && allocation.teacherId === teacherId,
    )
    if (!isAllocated) {
      const replacement = targetAllocations.find(
        (allocation) => allocation.subjectId === entry.subjectId,
      )
      if (!replacement) {
        skipped += 1
        return
      }
      teacherId = replacement.teacherId
    }

    const key = `${entry.day}-${entry.periodId}-${teacherId}`
    if (teacherBusy.has(key)) {
      skipped += 1
      return
    }
    teacherBusy.add(key)
    copied += 1
    copies.push({
      ...entry,
      id: uid('tt'),
      classId: targetClassId,
      sectionId: targetSectionId,
      teacherId,
      academicYear: academicYear || entry.academicYear,
    })
  })

  update((prev) => ({
    ...prev,
    timetableEntries: [
      ...prev.timetableEntries.filter(
        (item) =>
          !(
            item.sectionId === targetSectionId &&
            (!academicYear || item.academicYear === academicYear)
          ),
      ),
      ...copies,
    ],
  }))

  return { copied, skipped }
}

export function clearSectionTimetable(sectionId, academicYear) {
  update((prev) => ({
    ...prev,
    timetableEntries: prev.timetableEntries.filter(
      (item) =>
        !(
          item.sectionId === sectionId &&
          (!academicYear || item.academicYear === academicYear)
        ),
    ),
  }))
}

export function autoGenerateTimetable({
  branchId,
  classId,
  sectionId,
  academicYear,
  days = weekDays,
  periodIds = teachingPeriods.map((p) => p.id),
  mode = 'fill-empty',
}) {
  const targetDays = Array.isArray(days) && days.length ? days : weekDays
  const targetPeriods = teachingPeriods.filter((p) => periodIds.includes(p.id))
  const assignedSubjects = getAssignedSubjects(classId, sectionId, academicYear)
  if (!assignedSubjects.length) {
    return { created: 0, skipped: targetDays.length * targetPeriods.length, missingSubjects: true, missingAllocations: 0 }
  }

  const subjectPairs = []
  let missingAllocations = 0
  for (const subject of assignedSubjects) {
    const allocations = getSubjectTeacherAllocations(sectionId, subject.id, {
      activeOnly: true,
      academicYear,
    })
    if (!allocations.length) {
      missingAllocations += 1
      continue
    }
    subjectPairs.push({
      subject,
      teacherIds: allocations.map((a) => a.teacherId).filter(Boolean),
    })
  }

  if (!subjectPairs.length) {
    return { created: 0, skipped: targetDays.length * targetPeriods.length, missingSubjects: false, missingAllocations }
  }

  const existingOther = state.timetableEntries.filter(
    (item) =>
      !(
        item.sectionId === sectionId &&
        (!academicYear || item.academicYear === academicYear)
      ) &&
      (!academicYear || item.academicYear === academicYear),
  )

  const existingSame =
    mode === 'replace'
      ? []
      : state.timetableEntries.filter(
          (item) =>
            item.sectionId === sectionId &&
            (!academicYear || item.academicYear === academicYear),
        )

  const occupiedClassSlots = new Set(existingSame.map((item) => `${item.day}-${item.periodId}`))
  const allActiveEntries = [...existingOther, ...existingSame]

  const isTeacherFree = (teacherId, day, period) => {
    const pStart = toMinutes(period.start)
    const pEnd = toMinutes(period.end)
    return !allActiveEntries.some((entry) => {
      if (entry.teacherId !== teacherId || entry.day !== day) return false
      if (entry.periodId === period.id) return true
      return toMinutes(entry.startTime) < pEnd && pStart < toMinutes(entry.endTime)
    })
  }

  const weeklyCounts = new Map()
  const dailyCounts = new Map()
  existingSame.forEach((entry) => {
    weeklyCounts.set(entry.subjectId, (weeklyCounts.get(entry.subjectId) || 0) + 1)
    const dKey = `${entry.day}::${entry.subjectId}`
    dailyCounts.set(dKey, (dailyCounts.get(dKey) || 0) + 1)
  })

  const generated = []
  let skipped = 0

  targetDays.forEach((day, dayIdx) => {
    let lastSubjectId = ''
    targetPeriods.forEach((period, pIdx) => {
      if (occupiedClassSlots.has(`${day}-${period.id}`)) return

      const ranked = [...subjectPairs].sort((a, b) => {
        const aDaily = dailyCounts.get(`${day}::${a.subject.id}`) || 0
        const bDaily = dailyCounts.get(`${day}::${b.subject.id}`) || 0
        if (aDaily !== bDaily) return aDaily - bDaily
        const aConsec = a.subject.id === lastSubjectId ? 1 : 0
        const bConsec = b.subject.id === lastSubjectId ? 1 : 0
        if (aConsec !== bConsec && subjectPairs.length > 1) return aConsec - bConsec
        const aWeekly = weeklyCounts.get(a.subject.id) || 0
        const bWeekly = weeklyCounts.get(b.subject.id) || 0
        if (aWeekly !== bWeekly) return aWeekly - bWeekly
        const aRot = (subjectPairs.indexOf(a) - (dayIdx + pIdx) + subjectPairs.length * 10) % subjectPairs.length
        const bRot = (subjectPairs.indexOf(b) - (dayIdx + pIdx) + subjectPairs.length * 10) % subjectPairs.length
        return aRot - bRot
      })

      let chosen = null
      for (const candidate of ranked) {
        const freeTeacher = candidate.teacherIds.find((tId) => isTeacherFree(tId, day, period))
        if (freeTeacher) {
          chosen = { subjectId: candidate.subject.id, teacherId: freeTeacher }
          break
        }
      }

      if (!chosen) {
        skipped += 1
        return
      }

      const newEntry = {
        id: uid('tt'),
        branchId,
        academicYear,
        classId,
        sectionId,
        day,
        periodId: period.id,
        startTime: period.start,
        endTime: period.end,
        subjectId: chosen.subjectId,
        teacherId: chosen.teacherId,
      }
      generated.push(newEntry)
      allActiveEntries.push(newEntry)
      occupiedClassSlots.add(`${day}-${period.id}`)
      weeklyCounts.set(chosen.subjectId, (weeklyCounts.get(chosen.subjectId) || 0) + 1)
      dailyCounts.set(`${day}::${chosen.subjectId}`, (dailyCounts.get(`${day}::${chosen.subjectId}`) || 0) + 1)
      lastSubjectId = chosen.subjectId
    })
  })

  if (generated.length > 0 || mode === 'replace') {
    update((prev) => ({
      ...prev,
      timetableEntries:
        mode === 'replace'
          ? [
              ...prev.timetableEntries.filter(
                (item) =>
                  !(
                    item.sectionId === sectionId &&
                    (!academicYear || item.academicYear === academicYear)
                  ),
              ),
              ...generated,
            ]
          : [...prev.timetableEntries, ...generated],
    }))
  }

  return {
    created: generated.length,
    skipped,
    missingSubjects: false,
    missingAllocations,
  }
}

export function getTeacherWeeklyEntries(teacherId) {
  return weekDays.reduce((acc, day) => {
    acc[day] = teachingPeriods.reduce((periodAcc, period) => {
      periodAcc[period.id] =
        state.timetableEntries.find(
          (item) => item.teacherId === teacherId && item.day === day && item.periodId === period.id,
        ) || null
      return periodAcc
    }, {})
    return acc
  }, {})
}

export function addSyllabusItem(payload) {
  const pct = Math.max(0, Math.min(100, Math.round(Number(payload.completionPct || 0))))
  const item = {
    id: uid('SYL'),
    status: pct >= 100 ? 'Completed' : pct > 0 ? 'In Progress' : 'Not Started',
    updatedAt: new Date().toISOString(),
    ...payload,
    completionPct: pct,
  }
  update((prev) => ({ ...prev, syllabusItems: [item, ...prev.syllabusItems] }))
  return item
}

export function updateSyllabusItem(id, payload) {
  update((prev) => ({
    ...prev,
    syllabusItems: prev.syllabusItems.map((item) => (item.id === id ? { ...item, ...payload, updatedAt: new Date().toISOString() } : item)),
  }))
}

export function deleteSyllabusItem(id) {
  update((prev) => ({
    ...prev,
    syllabusItems: prev.syllabusItems.filter((item) => item.id !== id),
  }))
}

export async function importSyllabusExcelRows(rows) {
  const response = await fetch('/api/academic/syllabus/import', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    credentials: 'include',
    body: JSON.stringify({ rows }),
  })
  const data = await parseJsonResponse(response, 'Unable to import syllabus Excel rows.')
  if (!response.ok) {
    throw new Error(data.message || 'Unable to import syllabus Excel rows.')
  }
  if (Array.isArray(data.syllabusItems)) {
    state = { ...state, syllabusItems: data.syllabusItems }
    emit()
  }
  return data
}

export async function saveSyllabusIntegrationList(integrations) {
  const response = await fetch('/api/academic/syllabus/integrations', {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    credentials: 'include',
    body: JSON.stringify({ integrations }),
  })
  const data = await parseJsonResponse(response, 'Unable to save third-party integration links.')
  if (!response.ok) {
    throw new Error(data.message || 'Unable to save third-party integration links.')
  }
  if (Array.isArray(data.syllabusIntegrations)) {
    state = { ...state, syllabusIntegrations: data.syllabusIntegrations }
    emit()
  }
  return data
}
