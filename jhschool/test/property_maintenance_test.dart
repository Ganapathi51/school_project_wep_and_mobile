import 'package:flutter/material.dart';
import 'package:flutter_screenutil/flutter_screenutil.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:jhschool/modules/admin/screens/admin_property_maintenance_screen.dart';

Widget _wrap(Widget child) {
  return ScreenUtilInit(
    designSize: const Size(390, 844),
    builder: (context, _) => MaterialApp(home: child),
  );
}

Map<String, dynamic> _sampleBootstrap({required bool canManage}) {
  return {
    'records': [
      {
        'id': 'MNT-001',
        'propertyName': 'Main Science Lab Sink',
        'category': 'Plumbing & Water',
        'location': 'Block B - Lab 1',
        'issueTitle': 'Pipe Leakage Under Sink',
        'priority': 'High',
        'status': 'Reported',
        'actualCost': 0,
      },
      {
        'id': 'MNT-002',
        'propertyName': 'Auditorium Projector',
        'category': 'IT & Lab Equipment',
        'location': 'Main Hall',
        'issueTitle': 'Lamp Replaced',
        'priority': 'Medium',
        'status': 'Verified',
        'assignedToName': 'Kareem Tech',
        'actualCost': 4500,
      },
    ],
    'summary': {
      'total': 2,
      'reported': 1,
      'activeRepairs': 0,
      'completed': 1,
      'totalSpend': 4500,
    },
    'permissions': {
      'canReport': true,
      'canManage': canManage,
    },
  };
}

void main() {
  testWidgets('Teacher sees Property Maintenance register without Manage Workflow button', (tester) async {
    await tester.pumpWidget(_wrap(AdminPropertyMaintenanceScreen(initialData: _sampleBootstrap(canManage: false))));
    await tester.pumpAndSettle();

    expect(find.text('Main Science Lab Sink'), findsOneWidget);
    expect(find.text('Pipe Leakage Under Sink'), findsOneWidget);
    expect(find.text('Manage Workflow'), findsNothing);
  });

  testWidgets('Admin sees Manage Workflow button for unverified requests', (tester) async {
    await tester.pumpWidget(_wrap(AdminPropertyMaintenanceScreen(initialData: _sampleBootstrap(canManage: true))));
    await tester.pumpAndSettle();

    expect(find.text('Main Science Lab Sink'), findsOneWidget);
    expect(find.text('Manage Workflow'), findsOneWidget);
  });
}
