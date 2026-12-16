import 'package:flutter/material.dart';
import 'package:flutter_screenutil/flutter_screenutil.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:jhschool/modules/admin/screens/admin_staff_admission_screen.dart';

Widget _wrap(Widget child) {
  return ScreenUtilInit(
    designSize: const Size(390, 844),
    builder: (context, _) => MaterialApp(home: child),
  );
}

void main() {
  testWidgets('AdminStaffAdmissionScreen shows incomplete vs complete document checklists and review button', (tester) async {
    final bootstrapData = {
      'admissions': [
        {
          'id': 'SADM-1',
          'applicationNo': 'STF-20261216-AA01',
          'name': 'Imran Khan',
          'mobile': '9840123456',
          'role': 'Teacher',
          'status': 'Pending Review',
          'documents': [
            {'docType': 'Aadhar / PAN Card', 'title': 'Aadhar'},
          ],
          'checklist': {
            'isChecklistComplete': false,
            'requiredDocTypes': ['Aadhar / PAN Card', 'Qualification Certificate', 'Appointment Letter'],
            'presentDocTypes': ['Aadhar / PAN Card'],
            'missingDocTypes': ['Qualification Certificate', 'Appointment Letter'],
          },
        },
        {
          'id': 'SADM-2',
          'applicationNo': 'STF-20261216-BB02',
          'name': 'Safiya Teacher',
          'mobile': '9840987654',
          'role': 'Teacher',
          'status': 'Approved',
          'documents': [
            {'docType': 'Aadhar / PAN Card'},
            {'docType': 'Qualification Certificate'},
            {'docType': 'Appointment Letter'},
          ],
          'checklist': {
            'isChecklistComplete': true,
            'requiredDocTypes': ['Aadhar / PAN Card', 'Qualification Certificate', 'Appointment Letter'],
            'presentDocTypes': ['Aadhar / PAN Card', 'Qualification Certificate', 'Appointment Letter'],
            'missingDocTypes': [],
          },
        },
      ],
      'summary': {
        'total': 2,
        'pendingReview': 1,
        'approved': 1,
        'rejected': 0,
      },
    };

    await tester.pumpWidget(_wrap(AdminStaffAdmissionScreen(initialData: bootstrapData)));
    await tester.pumpAndSettle();

    expect(find.text('Imran Khan'), findsOneWidget);
    expect(find.text('Safiya Teacher'), findsOneWidget);
    expect(find.text('Missing Required: Qualification Certificate, Appointment Letter'), findsOneWidget);
    expect(find.text('Documents Complete (3 uploaded)'), findsOneWidget);
    expect(find.text('Review & Approve Staff'), findsOneWidget);
  });
}
