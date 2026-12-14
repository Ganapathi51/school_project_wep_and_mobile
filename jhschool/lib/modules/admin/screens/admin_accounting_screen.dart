import 'package:flutter/material.dart';

class AdminAccountingScreen extends StatefulWidget {
  const AdminAccountingScreen({super.key});

  @override
  State<AdminAccountingScreen> createState() => _AdminAccountingScreenState();
}

class _AdminAccountingScreenState extends State<AdminAccountingScreen> {
  int _selectedTab = 0;

  final List<Map<String, String>> _studentFees = [
    {'name': 'THALHA', 'class': 'UKG - ZAHRA', 'total': '₹ 18,000', 'paid': '₹ 18,000', 'status': 'Paid'},
    {'name': 'FAZULLAH', 'class': 'UKG - ZAHRA', 'total': '₹ 18,000', 'paid': '₹ 12,000', 'status': 'Partial'},
    {'name': 'AALIYAH MARIYAM', 'class': 'UKG - ZAHRA', 'total': '₹ 18,000', 'paid': '₹ 18,000', 'status': 'Paid'},
    {'name': 'MOHAMED BILAL', 'class': 'UKG - MARYAM', 'total': '₹ 18,000', 'paid': '₹ 0', 'status': 'Due'},
  ];

  final List<Map<String, String>> _officeExpenses = [
    {'title': 'Faculty & Staff Monthly Payroll', 'amount': '₹ 4,80,000', 'date': '25 May', 'status': 'Paid'},
    {'title': 'School Bus Fuel & Maintenance', 'amount': '₹ 45,000', 'date': '22 May', 'status': 'Paid'},
    {'title': 'Electricity & Campus Utilities', 'amount': '₹ 28,500', 'date': '18 May', 'status': 'Paid'},
    {'title': 'Library New Books & Materials', 'amount': '₹ 32,000', 'date': '12 May', 'status': 'Paid'},
  ];

  @override
  Widget build(BuildContext context) {
    return SingleChildScrollView(
      padding: const EdgeInsets.all(16),
      child: Column(
        children: [
          // Tab Switcher
          Container(
            padding: const EdgeInsets.all(4),
            decoration: BoxDecoration(
              color: Colors.white,
              borderRadius: BorderRadius.circular(16),
              border: Border.all(color: const Color(0xFFE2E8F0)),
            ),
            child: Row(
              children: [
                Expanded(
                  child: GestureDetector(
                    onTap: () => setState(() => _selectedTab = 0),
                    child: Container(
                      padding: const EdgeInsets.symmetric(vertical: 10),
                      decoration: BoxDecoration(
                        color: _selectedTab == 0 ? const Color(0xFF1765B5) : Colors.transparent,
                        borderRadius: BorderRadius.circular(12),
                      ),
                      child: Center(
                        child: Text(
                          'Student Fees',
                          style: TextStyle(
                            color: _selectedTab == 0 ? Colors.white : const Color(0xFF64748B),
                            fontWeight: FontWeight.bold,
                          ),
                        ),
                      ),
                    ),
                  ),
                ),
                Expanded(
                  child: GestureDetector(
                    onTap: () => setState(() => _selectedTab = 1),
                    child: Container(
                      padding: const EdgeInsets.symmetric(vertical: 10),
                      decoration: BoxDecoration(
                        color: _selectedTab == 1 ? const Color(0xFF1765B5) : Colors.transparent,
                        borderRadius: BorderRadius.circular(12),
                      ),
                      child: Center(
                        child: Text(
                          'Office Expenses',
                          style: TextStyle(
                            color: _selectedTab == 1 ? Colors.white : const Color(0xFF64748B),
                            fontWeight: FontWeight.bold,
                          ),
                        ),
                      ),
                    ),
                  ),
                ),
              ],
            ),
          ),
          const SizedBox(height: 16),
          // List
          if (_selectedTab == 0)
            ListView.separated(
              shrinkWrap: true,
              physics: const NeverScrollableScrollPhysics(),
              itemCount: _studentFees.length,
              separatorBuilder: (ctx, idx) => const SizedBox(height: 12),
              itemBuilder: (context, index) {
                final f = _studentFees[index];
                final isPaid = f['status'] == 'Paid';
                return Container(
                  padding: const EdgeInsets.all(16),
                  decoration: BoxDecoration(
                    color: Colors.white,
                    borderRadius: BorderRadius.circular(20),
                    border: Border.all(color: const Color(0xFFE2E8F0)),
                  ),
                  child: Row(
                    children: [
                      Expanded(
                        child: Column(
                          crossAxisAlignment: CrossAxisAlignment.start,
                          children: [
                            Text(f['name']!, style: const TextStyle(fontWeight: FontWeight.w900, fontSize: 15)),
                            Text(f['class']!, style: const TextStyle(fontSize: 12, color: Color(0xFF64748B))),
                          ],
                        ),
                      ),
                      Column(
                        crossAxisAlignment: CrossAxisAlignment.end,
                        children: [
                          Text(f['paid']!, style: const TextStyle(fontWeight: FontWeight.w900, fontSize: 15)),
                          Text(
                            f['status']!,
                            style: TextStyle(
                              fontSize: 11,
                              fontWeight: FontWeight.bold,
                              color: isPaid ? const Color(0xFF10B981) : const Color(0xFFEF4444),
                            ),
                          ),
                        ],
                      ),
                    ],
                  ),
                );
              },
            )
          else
            ListView.separated(
              shrinkWrap: true,
              physics: const NeverScrollableScrollPhysics(),
              itemCount: _officeExpenses.length,
              separatorBuilder: (ctx, idx) => const SizedBox(height: 12),
              itemBuilder: (context, index) {
                final e = _officeExpenses[index];
                return Container(
                  padding: const EdgeInsets.all(16),
                  decoration: BoxDecoration(
                    color: Colors.white,
                    borderRadius: BorderRadius.circular(20),
                    border: Border.all(color: const Color(0xFFE2E8F0)),
                  ),
                  child: Row(
                    mainAxisAlignment: MainAxisAlignment.spaceBetween,
                    children: [
                      Expanded(
                        child: Column(
                          crossAxisAlignment: CrossAxisAlignment.start,
                          children: [
                            Text(e['title']!, style: const TextStyle(fontWeight: FontWeight.bold, fontSize: 14)),
                            Text(e['date']!, style: const TextStyle(fontSize: 11, color: Color(0xFF64748B))),
                          ],
                        ),
                      ),
                      Text(
                        e['amount']!,
                        style: const TextStyle(fontWeight: FontWeight.w900, fontSize: 15, color: Color(0xFF0F172A)),
                      ),
                    ],
                  ),
                );
              },
            ),
        ],
      ),
    );
  }
}
