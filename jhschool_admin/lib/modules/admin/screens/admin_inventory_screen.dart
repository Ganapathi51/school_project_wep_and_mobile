import 'package:flutter/material.dart';
import 'package:flutter/services.dart';
import 'package:flutter_screenutil/flutter_screenutil.dart';
import 'package:google_fonts/google_fonts.dart';
import 'package:jhschool_admin/state/app_state.dart';

class AdminInventoryScreen extends StatefulWidget {
  final AppState state;

  const AdminInventoryScreen({super.key, required this.state});

  @override
  State<AdminInventoryScreen> createState() => _AdminInventoryScreenState();
}

class _AdminInventoryScreenState extends State<AdminInventoryScreen> {
  int _activeTab = 0; // 0: Products, 1: Stores & Suppliers, 2: Purchase / Issue
  String _searchQuery = '';

  final List<String> _tabs = const [
    'Products',
    'Stores & Suppliers',
    'Purchase & Issue',
  ];

  final List<Map<String, dynamic>> _products = [
    {
      'name': 'School Uniform Set (Std I–V)',
      'code': 'UNI-001',
      'category': 'School Uniforms',
      'store': 'Central Store (JH-MAIN)',
      'stock': 140,
      'reorder': 20,
      'price': '₹ 850',
      'unit': 'Sets',
      'color': const Color(0xFF1D4ED8),
    },
    {
      'name': 'A4 Ruled Class Notebooks (200p)',
      'code': 'STN-014',
      'category': 'Stationery & Books',
      'store': 'Central Store (JH-MAIN)',
      'stock': 480,
      'reorder': 50,
      'price': '₹ 55',
      'unit': 'Pieces',
      'color': const Color(0xFF059669),
    },
    {
      'name': 'Student ID Card Lanyards & Holders',
      'code': 'ACC-009',
      'category': 'ID & Accessories',
      'store': 'Admin Office Store',
      'stock': 16,
      'reorder': 25,
      'price': '₹ 35',
      'unit': 'Pieces',
      'color': const Color(0xFFDC2626),
    },
    {
      'name': 'Whiteboard Markers (Pack of 10)',
      'code': 'CLS-022',
      'category': 'Classroom Supplies',
      'store': 'Academic Store',
      'stock': 64,
      'reorder': 15,
      'price': '₹ 240',
      'unit': 'Boxes',
      'color': const Color(0xFF7C3AED),
    },
  ];

  final List<Map<String, dynamic>> _stores = [
    {
      'name': 'Central Store (JH-MAIN)',
      'code': 'STR-01',
      'inCharge': 'Mr. Senthil Kumar',
      'itemsCount': 32,
      'location': 'Main Block Ground Floor',
      'status': 'Active',
    },
    {
      'name': 'Madarasa Book Depot',
      'code': 'STR-02',
      'inCharge': 'Moulavi Ismail',
      'itemsCount': 18,
      'location': 'IH Madarasa Wing',
      'status': 'Active',
    },
  ];

  final List<Map<String, dynamic>> _suppliers = [
    {
      'name': 'Al-Madina Textiles',
      'category': 'School Uniforms',
      'phone': '+91 98421 44556',
      'city': 'Erode',
    },
    {
      'name': 'Orient Paper & Stationery',
      'category': 'Books & Stationery',
      'phone': '+91 94432 11220',
      'city': 'Chennai',
    },
  ];

  final List<Map<String, dynamic>> _transactions = [
    {
      'type': 'Purchase',
      'title': 'Notebooks Bulk Restock (200 pcs)',
      'party': 'Orient Paper & Stationery',
      'date': '2026-11-28',
      'amount': '₹ 11,000',
      'color': const Color(0xFF059669),
    },
    {
      'type': 'Issue',
      'title': 'Whiteboard Markers (Classrooms 1–8)',
      'party': 'Academic Department',
      'date': '2026-11-26',
      'amount': '8 Boxes',
      'color': const Color(0xFF1D4ED8),
    },
    {
      'type': 'Sales',
      'title': 'Uniform Kits Issued to Students',
      'party': 'Main Campus Counter',
      'date': '2026-11-22',
      'amount': '₹ 21,250',
      'color': const Color(0xFF7C3AED),
    },
  ];

  @override
  Widget build(BuildContext context) {
    final lowStockCount = _products
        .where((p) => (p['stock'] as int) <= (p['reorder'] as int))
        .length;

    return Scaffold(
      backgroundColor: const Color(0xFFF8FAFC),
      body: SafeArea(
        top: false,
        child: Column(
          children: [
            _buildHeader(context),
            _buildTabBar(),
            Expanded(
              child: SingleChildScrollView(
                physics: const BouncingScrollPhysics(),
                padding: EdgeInsets.symmetric(horizontal: 16.w, vertical: 14.h),
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    _buildSummaryRow(lowStockCount),
                    SizedBox(height: 14.h),
                    if (_activeTab == 0) _buildProductsView(),
                    if (_activeTab == 1) _buildStoresAndSuppliersView(),
                    if (_activeTab == 2) _buildTransactionsView(),
                    SizedBox(height: 24.h),
                  ],
                ),
              ),
            ),
          ],
        ),
      ),
      floatingActionButton: FloatingActionButton.extended(
        onPressed: _showAddProductDialog,
        backgroundColor: const Color(0xFF1D4ED8),
        foregroundColor: Colors.white,
        icon: const Icon(Icons.add_box_rounded),
        label: Text(
          'Add Stock',
          style: GoogleFonts.inter(fontWeight: FontWeight.w800, fontSize: 13.sp),
        ),
      ),
    );
  }

  Widget _buildHeader(BuildContext context) {
    return Container(
      width: double.infinity,
      padding: EdgeInsets.fromLTRB(16.w, 42.h, 16.w, 18.h),
      decoration: const BoxDecoration(
        gradient: LinearGradient(
          colors: [Color(0xFF0B53A8), Color(0xFF1D4ED8), Color(0xFF2563EB)],
          begin: Alignment.topLeft,
          end: Alignment.bottomRight,
        ),
        borderRadius: BorderRadius.only(
          bottomLeft: Radius.circular(26),
          bottomRight: Radius.circular(26),
        ),
      ),
      child: Row(
        children: [
          IconButton(
            onPressed: () {
              HapticFeedback.lightImpact();
              if (Navigator.canPop(context)) {
                Navigator.pop(context);
              } else {
                widget.state.navigate('dashboard');
              }
            },
            icon: const Icon(Icons.arrow_back_ios_new_rounded, color: Colors.white, size: 20),
          ),
          SizedBox(width: 4.w),
          Expanded(
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                Text(
                  'Inventory & Store',
                  style: GoogleFonts.inter(
                    fontSize: 18.sp,
                    fontWeight: FontWeight.w800,
                    color: Colors.white,
                  ),
                ),
                Text(
                  'Products, Categories, Stores, Suppliers & Issue',
                  maxLines: 1,
                  overflow: TextOverflow.ellipsis,
                  style: GoogleFonts.inter(
                    fontSize: 11.5.sp,
                    color: Colors.white.withValues(alpha: 0.85),
                  ),
                ),
              ],
            ),
          ),
        ],
      ),
    );
  }

  Widget _buildTabBar() {
    return Container(
      margin: EdgeInsets.fromLTRB(16.w, 12.h, 16.w, 0),
      padding: EdgeInsets.all(4.w),
      decoration: BoxDecoration(
        color: Colors.white,
        borderRadius: BorderRadius.circular(14.r),
        border: Border.all(color: const Color(0xFFE2E8F0)),
      ),
      child: Row(
        children: List.generate(_tabs.length, (i) {
          final selected = _activeTab == i;
          return Expanded(
            child: GestureDetector(
              onTap: () => setState(() => _activeTab = i),
              child: Container(
                padding: EdgeInsets.symmetric(vertical: 8.h, horizontal: 4.w),
                decoration: BoxDecoration(
                  color: selected ? const Color(0xFF1D4ED8) : Colors.transparent,
                  borderRadius: BorderRadius.circular(10.r),
                ),
                child: Text(
                  _tabs[i],
                  textAlign: TextAlign.center,
                  maxLines: 1,
                  overflow: TextOverflow.ellipsis,
                  style: GoogleFonts.inter(
                    fontSize: 11.sp,
                    fontWeight: selected ? FontWeight.w800 : FontWeight.w600,
                    color: selected ? Colors.white : const Color(0xFF475569),
                  ),
                ),
              ),
            ),
          );
        }),
      ),
    );
  }

  Widget _buildSummaryRow(int lowStockCount) {
    return Row(
      children: [
        Expanded(
          child: _statCard('Products', '${_products.length}', Icons.inventory_2_rounded, const Color(0xFF1D4ED8)),
        ),
        SizedBox(width: 8.w),
        Expanded(
          child: _statCard('Stores', '${_stores.length}', Icons.store_rounded, const Color(0xFF059669)),
        ),
        SizedBox(width: 8.w),
        Expanded(
          child: _statCard('Low Stock', '$lowStockCount', Icons.warning_amber_rounded, const Color(0xFFDC2626)),
        ),
      ],
    );
  }

  Widget _statCard(String label, String value, IconData icon, Color color) {
    return Container(
      padding: EdgeInsets.symmetric(horizontal: 10.w, vertical: 10.h),
      decoration: BoxDecoration(
        color: Colors.white,
        borderRadius: BorderRadius.circular(14.r),
        border: Border.all(color: const Color(0xFFE2E8F0)),
      ),
      child: Row(
        children: [
          Container(
            padding: EdgeInsets.all(6.w),
            decoration: BoxDecoration(
              color: color.withValues(alpha: 0.12),
              borderRadius: BorderRadius.circular(8.r),
            ),
            child: Icon(icon, color: color, size: 16.sp),
          ),
          SizedBox(width: 8.w),
          Expanded(
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                Text(
                  value,
                  style: GoogleFonts.inter(fontSize: 15.sp, fontWeight: FontWeight.w900, color: const Color(0xFF0F172A)),
                ),
                Text(
                  label,
                  maxLines: 1,
                  overflow: TextOverflow.ellipsis,
                  style: GoogleFonts.inter(fontSize: 10.sp, color: const Color(0xFF64748B), fontWeight: FontWeight.w600),
                ),
              ],
            ),
          ),
        ],
      ),
    );
  }

  Widget _buildProductsView() {
    final filtered = _products.where((p) {
      if (_searchQuery.trim().isEmpty) return true;
      final q = _searchQuery.toLowerCase();
      return p['name'].toString().toLowerCase().contains(q) ||
          p['code'].toString().toLowerCase().contains(q) ||
          p['category'].toString().toLowerCase().contains(q);
    }).toList();

    return Column(
      crossAxisAlignment: CrossAxisAlignment.start,
      children: [
        TextField(
          onChanged: (v) => setState(() => _searchQuery = v),
          decoration: InputDecoration(
            hintText: 'Search products, SKU code or category...',
            hintStyle: GoogleFonts.inter(fontSize: 12.5.sp, color: const Color(0xFF94A3B8)),
            prefixIcon: const Icon(Icons.search_rounded, color: Color(0xFF64748B)),
            filled: true,
            fillColor: Colors.white,
            contentPadding: EdgeInsets.symmetric(vertical: 10.h),
            border: OutlineInputBorder(
              borderRadius: BorderRadius.circular(14.r),
              borderSide: const BorderSide(color: Color(0xFFE2E8F0)),
            ),
          ),
        ),
        SizedBox(height: 12.h),
        ...filtered.map((p) {
          final isLow = (p['stock'] as int) <= (p['reorder'] as int);
          final color = p['color'] as Color;
          return Container(
            margin: EdgeInsets.only(bottom: 10.h),
            padding: EdgeInsets.all(14.w),
            decoration: BoxDecoration(
              color: Colors.white,
              borderRadius: BorderRadius.circular(16.r),
              border: Border.all(color: const Color(0xFFE2E8F0)),
            ),
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                Row(
                  mainAxisAlignment: MainAxisAlignment.spaceBetween,
                  children: [
                    Flexible(
                      child: Container(
                        padding: EdgeInsets.symmetric(horizontal: 8.w, vertical: 3.h),
                        decoration: BoxDecoration(
                          color: color.withValues(alpha: 0.1),
                          borderRadius: BorderRadius.circular(8.r),
                        ),
                        child: Text(
                          p['category'].toString(),
                          maxLines: 1,
                          overflow: TextOverflow.ellipsis,
                          style: GoogleFonts.inter(fontSize: 10.sp, fontWeight: FontWeight.w800, color: color),
                        ),
                      ),
                    ),
                    SizedBox(width: 8.w),
                    Text(
                      p['price'].toString(),
                      style: GoogleFonts.inter(fontSize: 14.sp, fontWeight: FontWeight.w900, color: const Color(0xFF0F172A)),
                    ),
                  ],
                ),
                SizedBox(height: 8.h),
                Text(
                  p['name'].toString(),
                  style: GoogleFonts.inter(fontSize: 14.sp, fontWeight: FontWeight.w800, color: const Color(0xFF0F172A)),
                ),
                SizedBox(height: 4.h),
                Row(
                  mainAxisAlignment: MainAxisAlignment.spaceBetween,
                  children: [
                    Expanded(
                      child: Text(
                        '${p['code']} • ${p['store']}',
                        maxLines: 1,
                        overflow: TextOverflow.ellipsis,
                        style: GoogleFonts.inter(fontSize: 11.sp, color: const Color(0xFF64748B)),
                      ),
                    ),
                    SizedBox(width: 8.w),
                    Container(
                      padding: EdgeInsets.symmetric(horizontal: 8.w, vertical: 2.h),
                      decoration: BoxDecoration(
                        color: isLow ? const Color(0xFFFEE2E2) : const Color(0xFFDCFCE7),
                        borderRadius: BorderRadius.circular(6.r),
                      ),
                      child: Text(
                        'Stock: ${p['stock']} ${p['unit']}',
                        style: GoogleFonts.inter(
                          fontSize: 10.sp,
                          fontWeight: FontWeight.w800,
                          color: isLow ? const Color(0xFFDC2626) : const Color(0xFF15803D),
                        ),
                      ),
                    ),
                  ],
                ),
              ],
            ),
          );
        }),
      ],
    );
  }

  Widget _buildStoresAndSuppliersView() {
    return Column(
      crossAxisAlignment: CrossAxisAlignment.start,
      children: [
        Text('Stores & Warehouses', style: GoogleFonts.inter(fontSize: 14.5.sp, fontWeight: FontWeight.w800)),
        SizedBox(height: 8.h),
        ..._stores.map((s) => Container(
              margin: EdgeInsets.only(bottom: 10.h),
              padding: EdgeInsets.all(14.w),
              decoration: BoxDecoration(
                color: Colors.white,
                borderRadius: BorderRadius.circular(16.r),
                border: Border.all(color: const Color(0xFFE2E8F0)),
              ),
              child: Row(
                children: [
                  Container(
                    padding: EdgeInsets.all(8.w),
                    decoration: BoxDecoration(color: const Color(0xFFEFF6FF), borderRadius: BorderRadius.circular(10.r)),
                    child: const Icon(Icons.storefront_rounded, color: Color(0xFF1D4ED8)),
                  ),
                  SizedBox(width: 10.w),
                  Expanded(
                    child: Column(
                      crossAxisAlignment: CrossAxisAlignment.start,
                      children: [
                        Text(s['name'].toString(), style: GoogleFonts.inter(fontSize: 13.5.sp, fontWeight: FontWeight.w800)),
                        Text('${s['inCharge']} • ${s['location']}', style: GoogleFonts.inter(fontSize: 11.sp, color: const Color(0xFF64748B))),
                      ],
                    ),
                  ),
                  Text('${s['itemsCount']} SKUs', style: GoogleFonts.inter(fontSize: 11.5.sp, fontWeight: FontWeight.w700, color: const Color(0xFF059669))),
                ],
              ),
            )),
        SizedBox(height: 12.h),
        Text('Registered Suppliers', style: GoogleFonts.inter(fontSize: 14.5.sp, fontWeight: FontWeight.w800)),
        SizedBox(height: 8.h),
        ..._suppliers.map((sup) => Container(
              margin: EdgeInsets.only(bottom: 10.h),
              padding: EdgeInsets.all(14.w),
              decoration: BoxDecoration(
                color: Colors.white,
                borderRadius: BorderRadius.circular(16.r),
                border: Border.all(color: const Color(0xFFE2E8F0)),
              ),
              child: Row(
                children: [
                  const Icon(Icons.local_shipping_rounded, color: Color(0xFF7C3AED)),
                  SizedBox(width: 10.w),
                  Expanded(
                    child: Column(
                      crossAxisAlignment: CrossAxisAlignment.start,
                      children: [
                        Text(sup['name'].toString(), style: GoogleFonts.inter(fontSize: 13.5.sp, fontWeight: FontWeight.w800)),
                        Text('${sup['category']} • ${sup['city']}', style: GoogleFonts.inter(fontSize: 11.sp, color: const Color(0xFF64748B))),
                      ],
                    ),
                  ),
                  Text(sup['phone'].toString(), style: GoogleFonts.inter(fontSize: 11.sp, fontWeight: FontWeight.w700, color: const Color(0xFF1D4ED8))),
                ],
              ),
            )),
      ],
    );
  }

  Widget _buildTransactionsView() {
    return Column(
      crossAxisAlignment: CrossAxisAlignment.start,
      children: _transactions.map((t) {
        final color = t['color'] as Color;
        return Container(
          margin: EdgeInsets.only(bottom: 10.h),
          padding: EdgeInsets.all(14.w),
          decoration: BoxDecoration(
            color: Colors.white,
            borderRadius: BorderRadius.circular(16.r),
            border: Border.all(color: const Color(0xFFE2E8F0)),
          ),
          child: Row(
            children: [
              Container(
                padding: EdgeInsets.symmetric(horizontal: 8.w, vertical: 4.h),
                decoration: BoxDecoration(color: color.withValues(alpha: 0.12), borderRadius: BorderRadius.circular(8.r)),
                child: Text(t['type'].toString(), style: GoogleFonts.inter(fontSize: 10.sp, fontWeight: FontWeight.w800, color: color)),
              ),
              SizedBox(width: 10.w),
              Expanded(
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    Text(t['title'].toString(), style: GoogleFonts.inter(fontSize: 13.sp, fontWeight: FontWeight.w800)),
                    Text('${t['party']} • ${t['date']}', style: GoogleFonts.inter(fontSize: 11.sp, color: const Color(0xFF64748B))),
                  ],
                ),
              ),
              Text(t['amount'].toString(), style: GoogleFonts.inter(fontSize: 12.5.sp, fontWeight: FontWeight.w800, color: const Color(0xFF0F172A))),
            ],
          ),
        );
      }).toList(),
    );
  }

  void _showAddProductDialog() {
    final nameCtrl = TextEditingController();
    final qtyCtrl = TextEditingController(text: '25');
    showModalBottomSheet(
      context: context,
      isScrollControlled: true,
      backgroundColor: Colors.transparent,
      builder: (ctx) => Container(
        padding: EdgeInsets.fromLTRB(20.w, 18.h, 20.w, 24.h + MediaQuery.of(ctx).viewInsets.bottom),
        decoration: BoxDecoration(
          color: Colors.white,
          borderRadius: BorderRadius.vertical(top: Radius.circular(24.r)),
        ),
        child: Column(
          mainAxisSize: MainAxisSize.min,
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            Text('Add Inventory Item', style: GoogleFonts.inter(fontSize: 17.sp, fontWeight: FontWeight.w900)),
            SizedBox(height: 12.h),
            TextField(
              controller: nameCtrl,
              decoration: const InputDecoration(labelText: 'Item Name', border: OutlineInputBorder()),
            ),
            SizedBox(height: 10.h),
            TextField(
              controller: qtyCtrl,
              keyboardType: TextInputType.number,
              decoration: const InputDecoration(labelText: 'Opening Stock Qty', border: OutlineInputBorder()),
            ),
            SizedBox(height: 14.h),
            SizedBox(
              width: double.infinity,
              child: ElevatedButton(
                style: ElevatedButton.styleFrom(
                  backgroundColor: const Color(0xFF1D4ED8),
                  foregroundColor: Colors.white,
                  padding: EdgeInsets.symmetric(vertical: 13.h),
                ),
                onPressed: () {
                  final name = nameCtrl.text.trim();
                  if (name.isNotEmpty) {
                    setState(() {
                      _products.insert(0, {
                        'name': name,
                        'code': 'SKU-${100 + _products.length}',
                        'category': 'General Store',
                        'store': 'Central Store (JH-MAIN)',
                        'stock': int.tryParse(qtyCtrl.text.trim()) ?? 25,
                        'reorder': 10,
                        'price': '₹ 150',
                        'unit': 'Pieces',
                        'color': const Color(0xFF1D4ED8),
                      });
                    });
                  }
                  Navigator.pop(ctx);
                },
                child: const Text('Save Item'),
              ),
            ),
          ],
        ),
      ),
    );
  }
}
