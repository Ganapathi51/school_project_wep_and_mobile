import 'package:flutter/material.dart';
import 'package:flutter_screenutil/flutter_screenutil.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:jhschool/widgets/student_details_popup.dart';

Widget _wrap(Widget child) {
  return ScreenUtilInit(
    designSize: const Size(390, 844),
    builder: (context, _) => MaterialApp(
      home: Scaffold(body: child),
    ),
  );
}

Map<String, dynamic> _payloadForRole(String role) {
  final isSuperOrAdmin = role == 'super_admin' || role == 'admin';
  final isTeacher = role == 'teacher';
  final isStudent = role == 'student';

  return {
    'viewerRole': role,
    'visibility': {
      'profile': true,
      'contactFull': true,
      'guardians': true,
      'academics': true,
      'arabic': true,
      'attendance': true,
      'homework': true,
      'exams': true,
      'transport': true,
      'transportFinance': isSuperOrAdmin,
      'fees': isSuperOrAdmin || isStudent,
      'documents': isSuperOrAdmin,
      'dailyActivities': true,
      'idCard': true,
      'adminMeta': isSuperOrAdmin,
    },
    'student': {
      'id': 'stu-01',
      'admissionNo': 'JH-2026-001',
      'rollNo': '01',
      'name': 'Mohammed Zayan',
      'class': 'Standard I',
      'section': 'A',
      'gender': 'Male',
      'branchName': 'Lalpet Main Campus',
      'status': 'Active',
      if (isSuperOrAdmin) 'accountStatus': 'Active',
      'contact': '9840123456',
    },
    'sections': {
      'guardians': {
        'fatherName': 'Ibrahim Ali',
        'motherName': 'Safiya Begum',
        'primaryGuardian': 'Ibrahim Ali',
        'guardianRelation': 'Father',
        'emergencyPhone': '9840123456',
      },
      'academics': {
        'academicYear': '2026-2027',
        'className': 'Standard I',
        'section': 'A',
        'rollNo': '01',
        'classTeacherName': 'Amina Teacher',
        'subjects': [
          {'name': 'English', 'code': 'ENG'},
          {'name': 'Mathematics', 'code': 'MATH'},
        ],
      },
      'attendance': {
        'totalWorkingDays': 20,
        'daysPresent': 19,
        'daysAbsent': 1,
        'leaveDays': 0,
        'percentage': 95.0,
        'recentRecords': [
          {'date': '2026-12-10', 'status': 'Present', 'source': 'Register'},
        ],
      },
      'homework': {
        'totalAssigned': 2,
        'submittedCount': 1,
        'pendingCount': 1,
        'recentItems': [
          {'title': 'Worksheet 1', 'subject': 'English', 'submissionStatus': 'Submitted'},
        ],
      },
      'exams': {
        'totalEntries': 1,
        'averagePercentage': 92.0,
        'marks': [
          {'subjectName': 'Mathematics', 'obtainedMarks': 92, 'maxMarks': 100, 'examName': 'Midterm'},
        ],
      },
      'transport': {
        'hasTransportAllocation': true,
        'canUseTransport': !isTeacher ? true : true,
        'accessStatus': 'Allowed (Fees Paid)',
        'routeName': 'Route A - Lalpet',
        'vehicleNumber': 'TN-31-AB-1001',
        if (isSuperOrAdmin) 'manualOverride': 'auto',
      },
      if (isSuperOrAdmin || isStudent)
        'fees': {
          'feeStatus': 'Pending',
          'totalFees': 12000,
          'totalDiscount': 0,
          'paidAmount': 8000,
          'pendingAmount': 4000,
        },
      if (isSuperOrAdmin)
        'documents': {
          'totalDocuments': 1,
          'items': [
            {'docType': 'Birth Certificate', 'title': 'Birth Cert Zayan', 'status': 'Active'},
          ],
        },
    },
  };
}

void main() {
  testWidgets('Super Admin sees Fees and Documents sections inside StudentDetailsPopup', (tester) async {
    await tester.pumpWidget(
      _wrap(
        StudentDetailsPopupSheet(
          loadDetails: () async => _payloadForRole('super_admin'),
          initialData: _payloadForRole('super_admin'),
        ),
      ),
    );
    await tester.pumpAndSettle();

    expect(find.text('Mohammed Zayan'), findsWidgets);
    expect(find.text('Fees'), findsOneWidget);
    expect(find.text('Documents'), findsOneWidget);
    expect(find.text('Fee Snapshot'), findsOneWidget);
  });

  testWidgets('Teacher sees Academics & Transport but NOT Fees or Documents', (tester) async {
    await tester.pumpWidget(
      _wrap(
        StudentDetailsPopupSheet(
          loadDetails: () async => _payloadForRole('teacher'),
          initialData: _payloadForRole('teacher'),
        ),
      ),
    );
    await tester.pumpAndSettle();

    expect(find.text('Mohammed Zayan'), findsWidgets);
    expect(find.text('Parents'), findsOneWidget);
    expect(find.text('Academics'), findsOneWidget);
    expect(find.text('Transport'), findsOneWidget);
    expect(find.text('Fees'), findsNothing);
    expect(find.text('Documents'), findsNothing);
  });

  testWidgets('Student sees own Fees tab but NOT Documents tab', (tester) async {
    await tester.pumpWidget(
      _wrap(
        StudentDetailsPopupSheet(
          loadDetails: () async => _payloadForRole('student'),
          initialData: _payloadForRole('student'),
        ),
      ),
    );
    await tester.pumpAndSettle();

    expect(find.text('Fees'), findsOneWidget);
    expect(find.text('Documents'), findsNothing);
  });
}
