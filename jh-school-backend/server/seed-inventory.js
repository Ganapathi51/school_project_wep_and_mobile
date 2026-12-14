import 'dotenv/config'
import { db } from './db.js'

const demoInventory = {
  categories: [
    { id: 'DEMO-CAT-01', name: 'School Uniforms', code: 'UNI', description: 'Uniforms and daily wear', itemCount: 2, status: 'Active' },
    { id: 'DEMO-CAT-02', name: 'Books & Learning', code: 'BOOK', description: 'Textbooks and classroom materials', itemCount: 2, status: 'Active' },
    { id: 'DEMO-CAT-03', name: 'Stationery', code: 'STAT', description: 'Notebooks and writing supplies', itemCount: 2, status: 'Active' },
    { id: 'DEMO-CAT-04', name: 'Sports Equipment', code: 'SPORT', description: 'Physical education supplies', itemCount: 1, status: 'Active' },
  ],
  stores: [
    { id: 'DEMO-STR-01', name: 'Central School Store', code: 'JH-CENTRAL', inCharge: 'A. Rahman', branch: 'JH-KUL (Main Campus)', phone: '+91 98765 43210', location: 'Ground Floor, Main Block', totalItems: 7, status: 'Active' },
    { id: 'DEMO-STR-02', name: 'Learning Resource Room', code: 'JH-LEARN', inCharge: 'Fathima S.', branch: 'JH-KUL (Main Campus)', phone: '+91 98765 43211', location: 'First Floor, Academic Block', totalItems: 2, status: 'Active' },
  ],
  suppliers: [
    { id: 'DEMO-SUP-01', name: 'Al Madina Uniforms', company: 'Al Madina School Wear', contactPerson: 'Mohammed Ismail', phone: '+91 98421 44551', email: 'sales@example.com', city: 'Erode, Tamil Nadu', gstin: '33DEMO1234A1Z1', suppliedCategories: 'School Uniforms', status: 'Verified' },
    { id: 'DEMO-SUP-02', name: 'South India Books', company: 'South India Educational Supplies', contactPerson: 'K. Prakash', phone: '+91 94440 12891', email: 'orders@example.com', city: 'Chennai, Tamil Nadu', gstin: '33DEMO5678B1Z2', suppliedCategories: 'Books & Learning', status: 'Verified' },
    { id: 'DEMO-SUP-03', name: 'Lalpet Stationery Mart', company: 'Lalpet Paper & Stationery', contactPerson: 'Zahir Hussain', phone: '+91 98432 99012', email: 'hello@example.com', city: 'Lalpet, Tamil Nadu', gstin: '33DEMO9012C1Z3', suppliedCategories: 'Stationery, Sports Equipment', status: 'Verified' },
  ],
  units: [
    { id: 'DEMO-UNT-01', name: 'Pieces', code: 'PCS', description: 'Individual items', status: 'Active' },
    { id: 'DEMO-UNT-02', name: 'Sets', code: 'SET', description: 'Items supplied as a set', status: 'Active' },
    { id: 'DEMO-UNT-03', name: 'Packs', code: 'PK', description: 'Items supplied in a pack', status: 'Active' },
    { id: 'DEMO-UNT-04', name: 'Copies', code: 'CPY', description: 'Books and printed materials', status: 'Active' },
  ],
  products: [
    { id: 'DEMO-PRD-01', code: 'UNI-BOY-01', name: 'Boys Uniform Set (Primary)', category: 'School Uniforms', store: 'Central School Store', unit: 'Sets', purchasePrice: 650, salesPrice: 850, stock: 42, reorderLevel: 10, supplier: 'Al Madina Uniforms', status: 'In Stock' },
    { id: 'DEMO-PRD-02', code: 'UNI-GIRL-01', name: 'Girls Uniform Set (Primary)', category: 'School Uniforms', store: 'Central School Store', unit: 'Sets', purchasePrice: 720, salesPrice: 950, stock: 8, reorderLevel: 10, supplier: 'Al Madina Uniforms', status: 'Low Stock' },
    { id: 'DEMO-PRD-03', code: 'BOOK-G1-01', name: 'Grade 1 Textbook Bundle', category: 'Books & Learning', store: 'Learning Resource Room', unit: 'Copies', purchasePrice: 950, salesPrice: 1200, stock: 28, reorderLevel: 8, supplier: 'South India Books', status: 'In Stock' },
    { id: 'DEMO-PRD-04', code: 'STAT-NB-01', name: 'Exercise Notebook Pack', category: 'Stationery', store: 'Central School Store', unit: 'Packs', purchasePrice: 240, salesPrice: 320, stock: 65, reorderLevel: 15, supplier: 'Lalpet Stationery Mart', status: 'In Stock' },
    { id: 'DEMO-PRD-05', code: 'STAT-PEN-01', name: 'Blue Ballpoint Pens (Pack of 10)', category: 'Stationery', store: 'Central School Store', unit: 'Packs', purchasePrice: 80, salesPrice: 120, stock: 4, reorderLevel: 12, supplier: 'Lalpet Stationery Mart', status: 'Low Stock' },
    { id: 'DEMO-PRD-06', code: 'SPORT-BAD-01', name: 'Badminton Racket', category: 'Sports Equipment', store: 'Central School Store', unit: 'Pieces', purchasePrice: 700, salesPrice: 950, stock: 12, reorderLevel: 4, supplier: 'Lalpet Stationery Mart', status: 'In Stock' },
  ],
  purchases: [
    { id: 'DEMO-PUR-01', invoiceNo: 'INV-ALM-2041', supplier: 'Al Madina Uniforms', store: 'Central School Store', purchaseDate: '2026-11-05', totalItems: 30, grandTotal: 19500, paidAmount: 19500, paymentStatus: 'Paid', status: 'Received' },
    { id: 'DEMO-PUR-02', invoiceNo: 'INV-SIB-1188', supplier: 'South India Books', store: 'Learning Resource Room', purchaseDate: '2026-11-12', totalItems: 24, grandTotal: 22800, paidAmount: 15000, paymentStatus: 'Partial', status: 'Received' },
    { id: 'DEMO-PUR-03', invoiceNo: 'INV-LSM-3057', supplier: 'Lalpet Stationery Mart', store: 'Central School Store', purchaseDate: '2026-11-18', totalItems: 40, grandTotal: 9600, paidAmount: 0, paymentStatus: 'Unpaid', status: 'Order Placed' },
  ],
  sales: [
    { id: 'DEMO-SAL-01', billNo: 'JH-POS-2101', studentName: 'Ayaan Rahman', classGrade: 'Grade 1 - A', store: 'Central School Store', saleDate: '2026-11-20', itemsSummary: 'Boys Uniform Set (1)', totalAmount: 850, paymentMode: 'UPI', status: 'Completed' },
    { id: 'DEMO-SAL-02', billNo: 'JH-POS-2102', studentName: 'Ayesha Noor', classGrade: 'Grade 2 - B', store: 'Central School Store', saleDate: '2026-11-21', itemsSummary: 'Exercise Notebook Pack (2)', totalAmount: 640, paymentMode: 'Cash', status: 'Completed' },
    { id: 'DEMO-SAL-03', billNo: 'JH-POS-2103', studentName: 'Ibrahim Ali', classGrade: 'Grade 1 - A', store: 'Learning Resource Room', saleDate: '2026-11-22', itemsSummary: 'Grade 1 Textbook Bundle (1)', totalAmount: 1200, paymentMode: 'Card', status: 'Completed' },
  ],
  issues: [
    { id: 'DEMO-ISS-01', issueSlipNo: 'ISS-5101', issuedTo: 'Fathima S.', role: 'Class Teacher', department: 'Primary', issueDate: '2026-11-18', itemIssued: 'Exercise Notebook Pack', qty: 5, returnable: 'No', status: 'Issued' },
    { id: 'DEMO-ISS-02', issueSlipNo: 'ISS-5102', issuedTo: 'A. Rahman', role: 'Store In-charge', department: 'Administration', issueDate: '2026-11-19', itemIssued: 'Badminton Racket', qty: 2, returnable: 'Yes', status: 'Issued' },
    { id: 'DEMO-ISS-03', issueSlipNo: 'ISS-5103', issuedTo: 'N. Kareem', role: 'Sports Teacher', department: 'Sports', issueDate: '2026-11-14', itemIssued: 'Badminton Racket', qty: 1, returnable: 'Yes', status: 'Returned' },
  ],
}

const connection = await db.getConnection()
try {
  await connection.beginTransaction()
  const [existing] = await connection.query('SELECT COUNT(*) AS count FROM inventory_records')
  if (Number(existing[0].count) > 0) {
    console.log('Inventory already has records; demo data was not added.')
    await connection.rollback()
  } else {
    for (const [collection, records] of Object.entries(demoInventory)) {
      for (const record of records) {
        await connection.execute(
          'INSERT INTO inventory_records (branch_id, collection_name, record_id, record_data) VALUES (?, ?, ?, ?)',
          ['all', collection, record.id, JSON.stringify(record)],
        )
      }
    }
    await connection.commit()
    const counts = Object.entries(demoInventory).map(([collection, records]) => `${collection}: ${records.length}`).join(', ')
    console.log(`Added demo inventory records (${counts}).`)
  }
} catch (error) {
  await connection.rollback()
  throw error
} finally {
  connection.release()
  await db.end()
}
