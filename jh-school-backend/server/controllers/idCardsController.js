import { db, run } from '../db.js'
import { parseAdmissionData, validBranchId, validImageDataUrl } from '../utils/helpers.js'

function validIdCardTemplate(record) {
  return (
    record &&
    typeof record === 'object' &&
    !Array.isArray(record) &&
    typeof record.id === 'string' &&
    /^[a-zA-Z0-9_-]{1,80}$/.test(record.id) &&
    typeof record.name === 'string' &&
    record.name.trim().length > 0 &&
    record.name.length <= 160 &&
    (record.applicableUser === 'Student' || record.applicableUser === 'Employee') &&
    validBranchId(record.branchId || '1') &&
    Number(record.widthMm) >= 30 &&
    Number(record.widthMm) <= 120 &&
    Number(record.heightMm) >= 30 &&
    Number(record.heightMm) <= 120 &&
    Array.isArray(record.front) &&
    Array.isArray(record.back) &&
    validImageDataUrl(record.backgroundImage) &&
    validImageDataUrl(record.logo)
  )
}

export async function listTemplates(_req, res) {
  const [rows] = await db.query(
    'SELECT record_data, background_data, logo_data FROM id_card_templates ORDER BY created_at DESC',
  )
  return res.json({
    templates: rows.map((row) => ({
      ...parseAdmissionData(row.record_data),
      backgroundImage: row.background_data || '',
      logo: row.logo_data || '',
    })),
  })
}

export async function createTemplate(req, res) {
  const tpl = req.body
  if (!validIdCardTemplate(tpl)) {
    return res.status(400).json({ message: 'Template name, user type, branch, dimensions, and valid artwork are required.' })
  }
  const background = tpl.backgroundImage || ''
  const logo = tpl.logo || ''
  const record = {
    ...tpl,
    branchId: String(tpl.branchId || '1'),
    name: tpl.name.trim(),
    widthMm: Number(tpl.widthMm),
    heightMm: Number(tpl.heightMm),
    createdAt: tpl.createdAt || new Date().toISOString(),
    backgroundImage: '',
    logo: '',
  }
  try {
    await run(
      'INSERT INTO id_card_templates (id, branch_id, applicable_user, record_data, background_data, logo_data) VALUES (?, ?, ?, ?, ?, ?)',
      [record.id, record.branchId, record.applicableUser, JSON.stringify(record), background, logo],
    )
  } catch (error) {
    if (error.code === 'ER_DUP_ENTRY') return res.status(409).json({ message: 'This template ID already exists.' })
    throw error
  }
  return res.status(201).json({ template: { ...record, backgroundImage: background, logo } })
}

export async function updateTemplate(req, res) {
  const tpl = req.body
  if (!validIdCardTemplate(tpl) || tpl.id !== req.params.id) {
    return res.status(400).json({ message: 'Valid template ID, name, user type, dimensions, and artwork are required.' })
  }
  const background = tpl.backgroundImage || ''
  const logo = tpl.logo || ''
  const record = {
    ...tpl,
    branchId: String(tpl.branchId || '1'),
    name: tpl.name.trim(),
    widthMm: Number(tpl.widthMm),
    heightMm: Number(tpl.heightMm),
    backgroundImage: '',
    logo: '',
  }
  const result = await run(
    'UPDATE id_card_templates SET branch_id = ?, applicable_user = ?, record_data = ?, background_data = ?, logo_data = ? WHERE id = ?',
    [record.branchId, record.applicableUser, JSON.stringify(record), background, logo, record.id],
  )
  if (!result.affectedRows) return res.status(404).json({ message: 'ID card template not found.' })
  return res.json({ template: { ...record, backgroundImage: background, logo } })
}

export async function removeTemplate(req, res) {
  const result = await run('DELETE FROM id_card_templates WHERE id = ?', [req.params.id])
  if (!result.affectedRows) return res.status(404).json({ message: 'ID card template not found.' })
  return res.status(204).end()
}

export async function listIssuedCards(req, res) {
  const userType = req.query.userType === 'Student' || req.query.userType === 'Employee' ? req.query.userType : null
  const [rows] = userType
    ? await db.execute(
        'SELECT id, card_no, user_type, holder_id, template_id, branch_id, status, record_data, created_at FROM issued_id_cards WHERE user_type = ? ORDER BY created_at DESC',
        [userType],
      )
    : await db.query(
        'SELECT id, card_no, user_type, holder_id, template_id, branch_id, status, record_data, created_at FROM issued_id_cards ORDER BY created_at DESC',
      )
  return res.json({
    cards: rows.map((row) => ({
      ...parseAdmissionData(row.record_data),
      id: row.id,
      cardNo: row.card_no,
      userType: row.user_type,
      holderId: row.holder_id,
      templateId: row.template_id,
      branchId: row.branch_id,
      status: row.status,
      createdAt: row.created_at,
    })),
  })
}

export async function batchIssueCards(req, res) {
  const { userType, branchId, templateId, templateName, printDate, expiryDate, holders } = req.body || {}
  if ((userType !== 'Student' && userType !== 'Employee') || !validBranchId(branchId) || !templateId || !Array.isArray(holders) || holders.length === 0) {
    return res.status(400).json({ message: 'User type, branch, template, and at least one holder are required.' })
  }
  const [existingRows] = await db.execute('SELECT card_no FROM issued_id_cards WHERE user_type = ?', [userType])
  let maxNum = existingRows.reduce((max, row) => {
    const num = Number.parseInt(String(row.card_no || '').replace(/\D+/g, ''), 10)
    return Number.isNaN(num) ? max : Math.max(max, num)
  }, 1000)
  const prefix = userType === 'Student' ? 'JH-STU' : 'JH-EMP'
  const inserted = []
  for (const holder of holders) {
    maxNum += 1
    const id = `ic_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`
    const cardNo = `${prefix}-${maxNum}`
    const record = {
      holderName: String(holder.name || ''),
      holderCode: String(holder.code || ''),
      holderMeta: String(holder.meta || ''),
      templateName: String(templateName || ''),
      printDate: String(printDate || ''),
      expiryDate: String(expiryDate || ''),
    }
    await run(
      'INSERT INTO issued_id_cards (id, card_no, user_type, holder_id, template_id, branch_id, status, record_data) VALUES (?, ?, ?, ?, ?, ?, ?, ?)',
      [id, cardNo, userType, String(holder.id || ''), String(templateId), String(branchId), 'Issued', JSON.stringify(record)],
    )
    inserted.push({
      id,
      cardNo,
      userType,
      holderId: String(holder.id || ''),
      templateId: String(templateId),
      branchId: String(branchId),
      status: 'Issued',
      ...record,
      createdAt: new Date().toISOString(),
    })
  }
  return res.status(201).json({ cards: inserted })
}

export async function updateIssuedCardStatus(req, res) {
  const status = req.body?.status === 'Revoked' ? 'Revoked' : req.body?.status === 'Issued' ? 'Issued' : null
  if (!status) return res.status(400).json({ message: 'Invalid card status.' })
  const result = await run('UPDATE issued_id_cards SET status = ? WHERE id = ?', [status, req.params.id])
  if (!result.affectedRows) return res.status(404).json({ message: 'Issued card record not found.' })
  return res.json({ id: req.params.id, status })
}

export async function removeIssuedCard(req, res) {
  const result = await run('DELETE FROM issued_id_cards WHERE id = ?', [req.params.id])
  if (!result.affectedRows) return res.status(404).json({ message: 'Issued card record not found.' })
  return res.status(204).end()
}
