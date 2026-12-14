import { useState } from 'react'
import { Bell, Edit2, Plus, RotateCcw, Save, Settings2, Tags, Trash2, ToggleLeft } from 'lucide-react'
import { cn } from '../../../lib/utils'
import { participantTypes, reminderOptions, statusColorOptions } from '../../../data/dailyActivitiesData'
import {
  useDailyActivitiesStore, addCategory, updateCategory, deleteCategory,
  addStatus, updateStatusDef, deleteStatusDef, saveSettings, resetSettings, resetAllToDefaults,
} from '../../../data/dailyActivitiesStore'
import { PageHeader, Panel, Field, Modal, ConfirmDialog, ToastHost, useToast, inputClass, selectClass } from '../academic/AcademicUI'

const colorDot = { emerald:'bg-emerald-500', blue:'bg-blue-500', amber:'bg-amber-500', rose:'bg-rose-500', slate:'bg-slate-500', violet:'bg-violet-500', gold:'bg-yellow-500' }

export function DailyActivitiesSettings() {
  const store = useDailyActivitiesStore()
  const { categories, statuses, settings } = store
  const { toast, notify, clearToast } = useToast()
  const [tab, setTab] = useState('categories')
  const [catForm, setCatForm] = useState({ name:'', description:'', status:'Active' })
  const [editingCat, setEditingCat] = useState(null)
  const [catModal, setCatModal] = useState(false)
  const [delCat, setDelCat] = useState(null)
  const [stForm, setStForm] = useState({ name:'', color:'slate', active:true })
  const [editingSt, setEditingSt] = useState(null)
  const [stModal, setStModal] = useState(false)
  const [delSt, setDelSt] = useState(null)
  const [localSettings, setLocalSettings] = useState(settings)
  const [confirmReset, setConfirmReset] = useState(null)

  // keep local settings in sync when store resets externally
  const [lastSettings, setLastSettings] = useState(settings)
  if (settings !== lastSettings) { setLastSettings(settings); setLocalSettings(settings) }

  const tabs = [
    { key:'categories', label:'Activity Categories', icon: Tags },
    { key:'participants', label:'Participant Settings', icon: Settings2 },
    { key:'config', label:'Activity Configuration', icon: ToggleLeft },
    { key:'notifications', label:'Notification Settings', icon: Bell },
    { key:'statuses', label:'Activity Status Settings', icon: Tags },
  ]

  const openAddCat = () => { setCatForm({name:'',description:'',status:'Active'}); setEditingCat(null); setCatModal(true) }
  const openEditCat = (c) => { setCatForm({name:c.name,description:c.description||'',status:c.status||'Active'}); setEditingCat(c); setCatModal(true) }
  const saveCat = () => {
    if (!catForm.name.trim()) return notify('Category name is required.', 'error')
    if (editingCat) updateCategory(editingCat.id, catForm); else addCategory(catForm)
    notify(editingCat ? 'Category updated.' : 'Category added.'); setCatModal(false)
  }
  const confirmDelCat = () => {
    if (!delCat) return
    const res = deleteCategory(delCat.id)
    if (res.ok) notify('Category deleted.'); else notify(res.reason || 'Cannot delete category.', 'error')
    setDelCat(null)
  }

  const openAddSt = () => { setStForm({name:'',color:'slate',active:true}); setEditingSt(null); setStModal(true) }
  const openEditSt = (s) => { setStForm({name:s.name,color:s.color||'slate',active:s.active!==false}); setEditingSt(s); setStModal(true) }
  const saveSt = () => {
    if (!stForm.name.trim()) return notify('Status name is required.', 'error')
    if (editingSt) updateStatusDef(editingSt.id, stForm); else addStatus(stForm)
    notify(editingSt ? 'Status updated.' : 'Status added.'); setStModal(false)
  }
  const confirmDelSt = () => {
    if (!delSt) return
    const res = deleteStatusDef(delSt.id)
    if (res.ok) notify('Status deleted.'); else notify(res.reason || 'Cannot delete status.', 'error')
    setDelSt(null)
  }

  const setP = (key, val) => setLocalSettings(s=>({...s, participant:{...s.participant, [key]:val}}))
  const setC = (key, val) => setLocalSettings(s=>({...s, config:{...s.config, [key]:val}}))
  const setN = (key, val) => setLocalSettings(s=>({...s, notifications:{...s.notifications, [key]:val}}))

  const persistSettings = () => { saveSettings(localSettings); notify('Settings saved and applied.') }
  const doResetSettings = () => { resetSettings(); setLocalSettings(store.settings); notify('Settings reset to defaults.'); setConfirmReset(null) }
  const doResetAll = () => { resetAllToDefaults(); notify('Module data reset to defaults.'); setConfirmReset(null) }

  const Toggle = ({ checked, onChange, label }) => (
    <label className="flex items-center justify-between gap-3 rounded-xl border border-slate-200 p-3 text-xs">
      <span className="font-medium text-slate-700">{label}</span>
      <button type="button" onClick={()=>onChange(!checked)} className={cn('relative h-6 w-11 rounded-full transition-colors', checked?'bg-emerald-600':'bg-slate-300')}>
        <span className={cn('absolute top-0.5 h-5 w-5 rounded-full bg-white shadow transition-transform', checked?'left-[22px]':'left-0.5')} />
      </button>
    </label>
  )

  return (
    <div className="space-y-5">
      <ToastHost toast={toast} onClose={clearToast} />
      <PageHeader icon={Settings2} title="Daily Activities Settings" subtitle="Configure categories, participants, behavior and notifications.">
        <button onClick={()=>setConfirmReset('settings')} className="inline-flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50"><RotateCcw className="h-3.5 w-3.5"/>Reset Settings</button>
        <button onClick={persistSettings} className="inline-flex items-center gap-2 rounded-xl bg-emerald-800 px-4 py-2 text-xs font-bold text-white hover:bg-emerald-900"><Save className="h-4 w-4"/>Save Settings</button>
      </PageHeader>

      <div className="flex flex-wrap gap-2">
        {tabs.map(t=>{ const Icon=t.icon; return <button key={t.key} onClick={()=>setTab(t.key)} className={cn('flex items-center gap-2 rounded-xl px-3.5 py-2 text-xs font-bold transition-colors', tab===t.key?'bg-emerald-800 text-white':'bg-white border border-slate-200 text-slate-600 hover:bg-slate-50')}><Icon className="h-3.5 w-3.5"/>{t.label}</button> })}
      </div>

      {tab==='categories' && (
        <Panel className="p-4 space-y-4">
          <div className="flex items-center justify-between"><div className="text-sm font-bold text-slate-900">Activity Categories</div>
            <button onClick={openAddCat} className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-800 px-3 py-2 text-xs font-bold text-white"><Plus className="h-3.5 w-3.5"/>Add Category</button></div>
          <div className="overflow-x-auto"><table className="w-full text-left text-xs min-w-[600px]">
            <thead className="bg-slate-50 text-slate-600 border-b"><tr><th className="p-3">Name</th><th className="p-3">Description</th><th className="p-3">Status</th><th className="p-3 text-right">Actions</th></tr></thead>
            <tbody className="divide-y divide-slate-100">
              {categories.map(c=>(
                <tr key={c.id}><td className="p-3 font-semibold text-slate-800">{c.name}</td><td className="p-3 text-slate-600">{c.description||'-'}</td>
                  <td className="p-3"><span className={cn('rounded-full px-2 py-0.5 text-[10px] font-bold', c.status==='Active'?'bg-emerald-50 text-emerald-700':'bg-slate-100 text-slate-600')}>{c.status}</span></td>
                  <td className="p-3 text-right"><div className="flex justify-end gap-1"><button onClick={()=>openEditCat(c)} className="p-1.5 rounded-lg hover:bg-emerald-50 text-emerald-700"><Edit2 className="h-4 w-4"/></button><button onClick={()=>setDelCat(c)} className="p-1.5 rounded-lg hover:bg-rose-50 text-rose-600"><Trash2 className="h-4 w-4"/></button></div></td>
                </tr>
              ))}
              {categories.length===0 && <tr><td colSpan={4} className="p-6 text-center text-slate-500">No categories yet.</td></tr>}
            </tbody>
          </table></div>
        </Panel>
      )}

      {tab==='participants' && (
        <Panel className="p-4 space-y-3">
          <div className="text-sm font-bold text-slate-900 mb-1">Participant Settings</div>
          <Field label="Default Participant Type"><select value={localSettings.participant.defaultParticipantType} onChange={e=>setP('defaultParticipantType',e.target.value)} className={selectClass}>{participantTypes.map(p=><option key={p} value={p}>{p}</option>)}</select></Field>
          <Toggle label="Allow Individual Student Selection" checked={!!localSettings.participant.allowIndividualStudentSelection} onChange={v=>setP('allowIndividualStudentSelection',v)} />
          <Toggle label="Allow Multiple Class Selection" checked={!!localSettings.participant.allowMultipleClassSelection} onChange={v=>setP('allowMultipleClassSelection',v)} />
          <Toggle label="Allow Multiple Section Selection" checked={!!localSettings.participant.allowMultipleSectionSelection} onChange={v=>setP('allowMultipleSectionSelection',v)} />
          <Toggle label="Allow Teacher Assignment" checked={!!localSettings.participant.allowTeacherAssignment} onChange={v=>setP('allowTeacherAssignment',v)} />
          <Toggle label="Allow Supporting Staff Assignment" checked={!!localSettings.participant.allowSupportingStaffAssignment} onChange={v=>setP('allowSupportingStaffAssignment',v)} />
        </Panel>
      )}

      {tab==='config' && (
        <Panel className="p-4 space-y-3">
          <div className="text-sm font-bold text-slate-900 mb-1">Activity Configuration</div>
          <div className="grid gap-3 sm:grid-cols-2">
            <Field label="Default Activity Duration (minutes)"><input type="number" min="5" value={localSettings.config.defaultActivityDurationMins} onChange={e=>setC('defaultActivityDurationMins',Number(e.target.value||60))} className={inputClass} /></Field>
            <Field label="Default Activity Status"><select value={localSettings.config.defaultActivityStatus} onChange={e=>setC('defaultActivityStatus',e.target.value)} className={selectClass}>{statuses.filter(s=>s.active).map(s=><option key={s.id} value={s.name}>{s.name}</option>)}</select></Field>
          </div>
          <Toggle label="Allow Activity Image Attachments" checked={!!localSettings.config.allowImageAttachments} onChange={v=>setC('allowImageAttachments',v)} />
          <Toggle label="Require Activity Description" checked={!!localSettings.config.requireActivityDescription} onChange={v=>setC('requireActivityDescription',v)} />
          <Toggle label="Require Venue" checked={!!localSettings.config.requireVenue} onChange={v=>setC('requireVenue',v)} />
          <Toggle label="Require Assigned Teacher" checked={!!localSettings.config.requireAssignedTeacher} onChange={v=>setC('requireAssignedTeacher',v)} />
          <Toggle label="Allow Overlapping Activities" checked={!!localSettings.config.allowOverlappingActivities} onChange={v=>setC('allowOverlappingActivities',v)} />
        </Panel>
      )}

      {tab==='notifications' && (
        <Panel className="p-4 space-y-3">
          <div className="text-sm font-bold text-slate-900 mb-1">Notification Settings</div>
          <Toggle label="Notify on Activity Creation" checked={!!localSettings.notifications.onCreate} onChange={v=>setN('onCreate',v)} />
          <Toggle label="Notify on Activity Update" checked={!!localSettings.notifications.onUpdate} onChange={v=>setN('onUpdate',v)} />
          <Toggle label="Notify on Activity Cancellation" checked={!!localSettings.notifications.onCancel} onChange={v=>setN('onCancel',v)} />
          <Toggle label="Activity Reminder Notification" checked={!!localSettings.notifications.onReminder} onChange={v=>setN('onReminder',v)} />
          <Field label="Reminder Timing"><select value={localSettings.notifications.reminderTiming} onChange={e=>setN('reminderTiming',e.target.value)} className={selectClass}>{reminderOptions.map(o=><option key={o} value={o}>{o}</option>)}</select></Field>
        </Panel>
      )}

      {tab==='statuses' && (
        <Panel className="p-4 space-y-4">
          <div className="flex items-center justify-between"><div className="text-sm font-bold text-slate-900">Activity Status Settings</div>
            <button onClick={openAddSt} className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-800 px-3 py-2 text-xs font-bold text-white"><Plus className="h-3.5 w-3.5"/>Add Status</button></div>
          <div className="overflow-x-auto"><table className="w-full text-left text-xs min-w-[550px]">
            <thead className="bg-slate-50 text-slate-600 border-b"><tr><th className="p-3">Status</th><th className="p-3">Color</th><th className="p-3">Active</th><th className="p-3">Type</th><th className="p-3 text-right">Actions</th></tr></thead>
            <tbody className="divide-y divide-slate-100">
              {statuses.map(s=>(
                <tr key={s.id}><td className="p-3 font-semibold text-slate-800">{s.name}</td>
                  <td className="p-3"><span className="inline-flex items-center gap-2"><span className={cn('h-3 w-3 rounded-full', colorDot[s.color]||'bg-slate-400')} />{s.color}</span></td>
                  <td className="p-3">{s.active ? <span className="text-emerald-700 font-bold">Yes</span> : <span className="text-slate-500">No</span>}</td>
                  <td className="p-3">{s.system ? 'Default' : 'Custom'}</td>
                  <td className="p-3 text-right"><div className="flex justify-end gap-1"><button onClick={()=>openEditSt(s)} className="p-1.5 rounded-lg hover:bg-emerald-50 text-emerald-700"><Edit2 className="h-4 w-4"/></button><button onClick={()=>setDelSt(s)} disabled={s.system} className="p-1.5 rounded-lg hover:bg-rose-50 text-rose-600 disabled:opacity-30"><Trash2 className="h-4 w-4"/></button></div></td>
                </tr>
              ))}
            </tbody>
          </table></div>
          <div className="pt-2"><button onClick={()=>setConfirmReset('all')} className="rounded-xl border border-rose-200 px-3 py-2 text-xs font-bold text-rose-700 hover:bg-rose-50">Reset Module Data (categories, statuses, activities, settings)</button></div>
        </Panel>
      )}

      <Modal open={catModal} onClose={()=>setCatModal(false)} title={editingCat?'Edit Category':'Add Category'} icon={Tags} size="sm"
        footer={<><button onClick={()=>setCatModal(false)} className="rounded-xl border border-slate-200 px-4 py-2 text-xs font-bold text-slate-600">Cancel</button><button onClick={saveCat} className="rounded-xl bg-emerald-800 px-4 py-2 text-xs font-bold text-white">Save</button></>}>
        <div className="space-y-3"><Field label="Name" required><input value={catForm.name} onChange={e=>setCatForm(f=>({...f,name:e.target.value}))} className={inputClass} /></Field>
          <Field label="Description"><textarea value={catForm.description} onChange={e=>setCatForm(f=>({...f,description:e.target.value}))} rows={2} className={inputClass} /></Field>
          <Field label="Status"><select value={catForm.status} onChange={e=>setCatForm(f=>({...f,status:e.target.value}))} className={selectClass}><option>Active</option><option>Inactive</option></select></Field></div>
      </Modal>

      <Modal open={stModal} onClose={()=>setStModal(false)} title={editingSt?'Edit Status':'Add Status'} icon={Tags} size="sm"
        footer={<><button onClick={()=>setStModal(false)} className="rounded-xl border border-slate-200 px-4 py-2 text-xs font-bold text-slate-600">Cancel</button><button onClick={saveSt} className="rounded-xl bg-emerald-800 px-4 py-2 text-xs font-bold text-white">Save</button></>}>
        <div className="space-y-3"><Field label="Status Name" required><input value={stForm.name} onChange={e=>setStForm(f=>({...f,name:e.target.value}))} className={inputClass} disabled={editingSt?.system} /></Field>
          <Field label="Color"><select value={stForm.color} onChange={e=>setStForm(f=>({...f,color:e.target.value}))} className={selectClass}>{statusColorOptions.map(c=><option key={c} value={c}>{c}</option>)}</select></Field>
          <Toggle label="Active" checked={!!stForm.active} onChange={v=>setStForm(f=>({...f,active:v}))} /></div>
      </Modal>

      <ConfirmDialog open={!!delCat} onClose={()=>setDelCat(null)} onConfirm={confirmDelCat} title="Delete category?" message={delCat?`Delete "${delCat.name}"? (Not allowed if used by activities)` : ''} confirmLabel="Delete" tone="danger" />
      <ConfirmDialog open={!!delSt} onClose={()=>setDelSt(null)} onConfirm={confirmDelSt} title="Delete status?" message={delSt?`Delete "${delSt.name}"?` : ''} confirmLabel="Delete" tone="danger" />
      <ConfirmDialog open={confirmReset==='settings'} onClose={()=>setConfirmReset(null)} onConfirm={doResetSettings} title="Reset settings?" message="Restore all settings to defaults?" confirmLabel="Reset" tone="warn" />
      <ConfirmDialog open={confirmReset==='all'} onClose={()=>setConfirmReset(null)} onConfirm={doResetAll} title="Reset all module data?" message="This resets categories, statuses, activities and settings to defaults." confirmLabel="Reset All" tone="danger" />
    </div>
  )
}
