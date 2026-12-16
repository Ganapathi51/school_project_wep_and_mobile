import 'package:flutter/material.dart';
import 'package:flutter_screenutil/flutter_screenutil.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:jhschool/modules/admin/screens/admin_staff_salary_screen.dart';

Widget _wrap(Widget child) {
  return ScreenUtilInit(
    designSize: const Size(390, 844),
    builder: (context, _) => MaterialApp(home: child),
  );
}

Map<String, dynamic> _sampleSalaryBootstrap({required bool canManage}) {
  return {
    'month': '2026-12',
    'employees': canManage
        ? [
            {
              'id': 'emp-1',
              'employeeId': 'EMP-001',
              'name': 'Amina Teacher',
              'structure': {'grossSalary': 26000},
            },
          ]
        : [],
    'payslips': [
      {
        'id': 'PAY-2026-12-01',
        'employeeName': 'Amina Teacher',
        'presentDays': 23,
        'absentDays': 1,
        'leaveDays': 1,
        'lateDays': 3,
        'lopDays': 1.5,
        'lopDeduction': 1500,
        'grossSalary': 26000,
        'totalDeductions': 3500,
        'netPayable': 22500,
        'status': 'Draft',
      },
    ],
    'summary': {
      'totalGross': 26000,
      'totalDeductions': 3500,
      'totalNetPayable': 22500,
    },
    'permissions': {'canManage': canManage},
  };
}

void main() {
  testWidgets('Teacher sees read-only My Salary / Payslips without Adjust / Approve / Pay button', (tester) async {
    await tester.pumpWidget(_wrap(AdminStaffSalaryScreen(initialData: _sampleSalaryBootstrap(canManage: false))));
    await tester.pumpAndSettle();

    expect(find.text('My Salary & Payslips'), findsOneWidget);
    expect(find.text('Net Payable: ₹22500 (Gross ₹26000 - Ded ₹3500)'), findsOneWidget);
    expect(find.text('Adjust / Approve / Pay'), findsNothing);
    expect(find.text('Structures (0)'), findsNothing);
  });

  testWidgets('Admin sees Salary Structures tab and Adjust / Approve / Pay workflow control', (tester) async {
    await tester.pumpWidget(_wrap(AdminStaffSalaryScreen(initialData: _sampleSalaryBootstrap(canManage: true))));
    await tester.pumpAndSettle();

    expect(find.text('Staff Salary Calculation'), findsOneWidget);
    expect(find.text('Structures (1)'), findsOneWidget);
    expect(find.text('Adjust / Approve / Pay'), findsOneWidget);
  });
}
