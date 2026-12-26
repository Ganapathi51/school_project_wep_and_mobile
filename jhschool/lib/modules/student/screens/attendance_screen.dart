import 'package:flutter/material.dart';
import 'package:flutter/services.dart';
import 'package:flutter_screenutil/flutter_screenutil.dart';
import 'package:google_fonts/google_fonts.dart';
import 'package:jhschool/state/app_state.dart';
import 'package:jhschool/widgets/notification_sheet.dart';
import 'package:jhschool/widgets/qr_barcode_widgets.dart';

enum DayStatus {
  inactive,
  present,
  absent,
  leave,
  holiday,
  rainIssue,
  saturday,
}

class AttendanceScreen extends StatefulWidget {
  final AppState? state;

  const AttendanceScreen({super.key, this.state});

  @override
  State<AttendanceScreen> createState() => _AttendanceScreenState();
}

class _AttendanceScreenState extends State<AttendanceScreen> {
  int _refreshKey = 0;

  // Selected month for viewing history (Defaulting to 'May 2026' to preserve mock alignment)
  int _currentMonthIndex = 1; // 0: April 2026, 1: May 2026, 2: June 2026, 3: July 2026, 4: August 2026, 5: September 2026, 6: October 2026
  final List<String> _months = [
    'April 2026',
    'May 2026',
    'June 2026',
    'July 2026',
    'August 2026',
    'September 2026',
    'October 2026',
  ];

  String get _selectedMonth => _months[_currentMonthIndex];

  // Selected date attendance state (defaults to today / current active school date)
  late Map<String, dynamic> _selectedDateRecord;

  // Semester Overall Attendance Metrics (Calculated across the entire semester, all months combined)
  Map<String, dynamic> _semesterOverall = {
    'semesterName': 'Semester 1 (Academic 2026 - 2027)',
    'period': 'Jun 2026 - Oct 2026',
    'totalWorkingDays': 112,
    'daysPresent': 104,
    'daysAbsent': 3,
    'leaveDays': 5,
    'percentage': 92.9, // (104 / 112) * 100 = 92.86%
  };

  String _schoolQrCode = '';
  String _vanBarcode = '';
  Map<String, dynamic>? _todaySchoolScan;
  List<Map<String, dynamic>> _todayVanScans = const [];
  Map<String, dynamic>? _transportAccess;
  Map<String, dynamic>? _transportAllocation;

  // Month-wise detailed data
  final Map<String, Map<String, dynamic>> _monthlyData = {
    'April 2026': {
      'present': 21,
      'absent': 1,
      'leave': 0,
      'holiday': 5,
      'rain': 1,
      'workingDays': 22,
      'subjects': [
        {'name': 'Maths', 'icon': Icons.calculate_rounded, 'color': Color(0xFFEF4444), 'attended': 20, 'total': 22, 'pct': 91},
        {'name': 'Science', 'icon': Icons.science_rounded, 'color': Color(0xFF10B981), 'attended': 21, 'total': 22, 'pct': 95},
        {'name': 'English', 'icon': Icons.menu_book_rounded, 'color': Color(0xFF8B5CF6), 'attended': 21, 'total': 22, 'pct': 95},
        {'name': 'Social Science', 'icon': Icons.public_rounded, 'color': Color(0xFFF97316), 'attended': 19, 'total': 22, 'pct': 86},
        {'name': 'Hindi', 'icon': Icons.translate_rounded, 'color': Color(0xFFEC4899), 'attended': 21, 'total': 22, 'pct': 95},
      ],
    },
    'May 2026': {
      'present': 20,
      'absent': 2,
      'leave': 1,
      'holiday': 4,
      'rain': 3,
      'workingDays': 23,
      'subjects': [
        {'name': 'Maths', 'icon': Icons.calculate_rounded, 'color': Color(0xFFEF4444), 'attended': 19, 'total': 22, 'pct': 86},
        {'name': 'Science', 'icon': Icons.science_rounded, 'color': Color(0xFF10B981), 'attended': 20, 'total': 22, 'pct': 91},
        {'name': 'English', 'icon': Icons.menu_book_rounded, 'color': Color(0xFF8B5CF6), 'attended': 20, 'total': 22, 'pct': 91},
        {'name': 'Social Science', 'icon': Icons.public_rounded, 'color': Color(0xFFF97316), 'attended': 18, 'total': 22, 'pct': 82},
        {'name': 'Hindi', 'icon': Icons.translate_rounded, 'color': Color(0xFFEC4899), 'attended': 20, 'total': 22, 'pct': 91},
      ],
    },
    'June 2026': {
      'present': 18,
      'absent': 1,
      'leave': 2,
      'holiday': 4,
      'rain': 2,
      'workingDays': 21,
      'subjects': [
        {'name': 'Maths', 'icon': Icons.calculate_rounded, 'color': Color(0xFFEF4444), 'attended': 18, 'total': 21, 'pct': 86},
        {'name': 'Science', 'icon': Icons.science_rounded, 'color': Color(0xFF10B981), 'attended': 19, 'total': 21, 'pct': 90},
        {'name': 'English', 'icon': Icons.menu_book_rounded, 'color': Color(0xFF8B5CF6), 'attended': 19, 'total': 21, 'pct': 90},
        {'name': 'Social Science', 'icon': Icons.public_rounded, 'color': Color(0xFFF97316), 'attended': 18, 'total': 21, 'pct': 86},
        {'name': 'Hindi', 'icon': Icons.translate_rounded, 'color': Color(0xFFEC4899), 'attended': 19, 'total': 21, 'pct': 90},
      ],
    },
    'July 2026': {
      'present': 23,
      'absent': 0,
      'leave': 1,
      'holiday': 4,
      'rain': 1,
      'workingDays': 24,
      'subjects': [
        {'name': 'Maths', 'icon': Icons.calculate_rounded, 'color': Color(0xFFEF4444), 'attended': 23, 'total': 24, 'pct': 96},
        {'name': 'Science', 'icon': Icons.science_rounded, 'color': Color(0xFF10B981), 'attended': 24, 'total': 24, 'pct': 100},
        {'name': 'English', 'icon': Icons.menu_book_rounded, 'color': Color(0xFF8B5CF6), 'attended': 23, 'total': 24, 'pct': 96},
        {'name': 'Social Science', 'icon': Icons.public_rounded, 'color': Color(0xFFF97316), 'attended': 22, 'total': 24, 'pct': 92},
        {'name': 'Hindi', 'icon': Icons.translate_rounded, 'color': Color(0xFFEC4899), 'attended': 23, 'total': 24, 'pct': 96},
      ],
    },
    'August 2026': {
      'present': 21,
      'absent': 1,
      'leave': 0,
      'holiday': 5,
      'rain': 1,
      'workingDays': 22,
      'subjects': [
        {'name': 'Maths', 'icon': Icons.calculate_rounded, 'color': Color(0xFFEF4444), 'attended': 21, 'total': 22, 'pct': 95},
        {'name': 'Science', 'icon': Icons.science_rounded, 'color': Color(0xFF10B981), 'attended': 21, 'total': 22, 'pct': 95},
        {'name': 'English', 'icon': Icons.menu_book_rounded, 'color': Color(0xFF8B5CF6), 'attended': 22, 'total': 22, 'pct': 100},
        {'name': 'Social Science', 'icon': Icons.public_rounded, 'color': Color(0xFFF97316), 'attended': 20, 'total': 22, 'pct': 91},
        {'name': 'Hindi', 'icon': Icons.translate_rounded, 'color': Color(0xFFEC4899), 'attended': 21, 'total': 22, 'pct': 95},
      ],
    },
    'September 2026': {
      'present': 21,
      'absent': 1,
      'leave': 1,
      'holiday': 4,
      'rain': 0,
      'workingDays': 23,
      'subjects': [
        {'name': 'Maths', 'icon': Icons.calculate_rounded, 'color': Color(0xFFEF4444), 'attended': 21, 'total': 23, 'pct': 91},
        {'name': 'Science', 'icon': Icons.science_rounded, 'color': Color(0xFF10B981), 'attended': 22, 'total': 23, 'pct': 96},
        {'name': 'English', 'icon': Icons.menu_book_rounded, 'color': Color(0xFF8B5CF6), 'attended': 22, 'total': 23, 'pct': 96},
        {'name': 'Social Science', 'icon': Icons.public_rounded, 'color': Color(0xFFF97316), 'attended': 20, 'total': 23, 'pct': 87},
        {'name': 'Hindi', 'icon': Icons.translate_rounded, 'color': Color(0xFFEC4899), 'attended': 22, 'total': 23, 'pct': 96},
      ],
    },
    'October 2026': {
      'present': 21,
      'absent': 0,
      'leave': 1,
      'holiday': 5,
      'rain': 1,
      'workingDays': 22,
      'subjects': [
        {'name': 'Maths', 'icon': Icons.calculate_rounded, 'color': Color(0xFFEF4444), 'attended': 21, 'total': 22, 'pct': 95},
        {'name': 'Science', 'icon': Icons.science_rounded, 'color': Color(0xFF10B981), 'attended': 21, 'total': 22, 'pct': 95},
        {'name': 'English', 'icon': Icons.menu_book_rounded, 'color': Color(0xFF8B5CF6), 'attended': 21, 'total': 22, 'pct': 95},
        {'name': 'Social Science', 'icon': Icons.public_rounded, 'color': Color(0xFFF97316), 'attended': 20, 'total': 22, 'pct': 91},
        {'name': 'Hindi', 'icon': Icons.translate_rounded, 'color': Color(0xFFEC4899), 'attended': 21, 'total': 22, 'pct': 95},
      ],
    },
  };

  // Calendar Days for May 2026 (matching mockup layout)
  final List<Map<String, dynamic>> _mayCalendarDays = const [
    {'day': '27', 'status': DayStatus.inactive, 'label': 'April 27'},
    {'day': '28', 'status': DayStatus.inactive, 'label': 'April 28'},
    {'day': '29', 'status': DayStatus.inactive, 'label': 'April 29'},
    {'day': '30', 'status': DayStatus.inactive, 'label': 'April 30'},
    {'day': '1', 'status': DayStatus.present, 'label': '01 May 2026', 'time': '08:15 AM (On Time)', 'remark': 'Present in Morning Roll Call'},
    {'day': '2', 'status': DayStatus.present, 'label': '02 May 2026', 'time': '08:10 AM (On Time)', 'remark': 'Present in Morning Roll Call'},
    {'day': '3', 'status': DayStatus.saturday, 'label': '03 May 2026', 'time': '08:20 AM', 'remark': 'Saturday Activity Half Day'},
    {'day': '4', 'status': DayStatus.holiday, 'label': '04 May 2026', 'time': '-', 'remark': 'Sunday School Holiday'},
    {'day': '5', 'status': DayStatus.present, 'label': '05 May 2026', 'time': '08:12 AM', 'remark': 'Present in Morning Roll Call'},
    {'day': '6', 'status': DayStatus.present, 'label': '06 May 2026', 'time': '08:14 AM', 'remark': 'Present in Morning Roll Call'},
    {'day': '7', 'status': DayStatus.present, 'label': '07 May 2026', 'time': '08:10 AM', 'remark': 'Present in Morning Roll Call'},
    {'day': '8', 'status': DayStatus.present, 'label': '08 May 2026', 'time': '08:15 AM', 'remark': 'Present in Morning Roll Call'},
    {'day': '9', 'status': DayStatus.present, 'label': '09 May 2026', 'time': '08:18 AM', 'remark': 'Present in Morning Roll Call'},
    {'day': '10', 'status': DayStatus.saturday, 'label': '10 May 2026', 'time': '08:15 AM', 'remark': 'Saturday Half Day'},
    {'day': '11', 'status': DayStatus.holiday, 'label': '11 May 2026', 'time': '-', 'remark': 'Sunday School Holiday'},
    {'day': '12', 'status': DayStatus.present, 'label': '12 May 2026', 'time': '08:12 AM', 'remark': 'Present in Morning Roll Call'},
    {'day': '13', 'status': DayStatus.present, 'label': '13 May 2026', 'time': '08:15 AM', 'remark': 'Present in Morning Roll Call'},
    {'day': '14', 'status': DayStatus.rainIssue, 'label': '14 May 2026', 'time': '-', 'remark': 'Heavy Rain Holiday (Not Counted as Absent)'},
    {'day': '15', 'status': DayStatus.rainIssue, 'label': '15 May 2026', 'time': '-', 'remark': 'Rain Issue (Not Counted as Absent)'},
    {'day': '16', 'status': DayStatus.present, 'label': '16 May 2026', 'time': '08:14 AM', 'remark': 'Present in Morning Roll Call'},
    {'day': '17', 'status': DayStatus.saturday, 'label': '17 May 2026', 'time': '08:20 AM', 'remark': 'Saturday Half Day'},
    {'day': '18', 'status': DayStatus.holiday, 'label': '18 May 2026', 'time': '-', 'remark': 'Sunday School Holiday'},
    {'day': '19', 'status': DayStatus.present, 'label': '19 May 2026', 'time': '08:10 AM', 'remark': 'Present in Morning Roll Call'},
    {'day': '20', 'status': DayStatus.absent, 'label': '20 May 2026', 'time': '-', 'remark': 'Absent • Parent Informed'},
    {'day': '21', 'status': DayStatus.present, 'label': '21 May 2026', 'time': '08:15 AM', 'remark': 'Present in Morning Roll Call'},
    {'day': '22', 'status': DayStatus.present, 'label': '22 May 2026', 'time': '08:12 AM', 'remark': 'Present in Morning Roll Call'},
    {'day': '23', 'status': DayStatus.leave, 'label': '23 May 2026', 'time': '-', 'remark': 'Medical Leave Approved by Class Teacher'},
    {'day': '24', 'status': DayStatus.saturday, 'label': '24 May 2026', 'time': '08:15 AM', 'remark': 'Saturday Half Day'},
    {'day': '25', 'status': DayStatus.holiday, 'label': '25 May 2026', 'time': '-', 'remark': 'Sunday School Holiday'},
    {'day': '26', 'status': DayStatus.present, 'label': '26 May 2026', 'time': '08:14 AM', 'remark': 'Present in Morning Roll Call'},
    {'day': '27', 'status': DayStatus.present, 'label': '27 May 2026', 'time': '08:10 AM', 'remark': 'Present in Morning Roll Call'},
    {'day': '28', 'status': DayStatus.present, 'label': '28 May 2026', 'time': '08:15 AM', 'remark': 'Present in Morning Roll Call'},
    {'day': '29', 'status': DayStatus.rainIssue, 'label': '29 May 2026', 'time': '-', 'remark': 'Rain / Special Issue (Not Absent)'},
    {'day': '30', 'status': DayStatus.present, 'label': '30 May 2026', 'time': '08:12 AM', 'remark': 'Present in Morning Roll Call'},
    {'day': '31', 'status': DayStatus.saturday, 'label': '31 May 2026', 'time': '08:15 AM', 'remark': 'Saturday Half Day'},
  ];

  // Calendar Days for April 2026
  final List<Map<String, dynamic>> _aprilCalendarDays = const [
    {'day': '30', 'status': DayStatus.inactive, 'label': 'March 30'},
    {'day': '31', 'status': DayStatus.inactive, 'label': 'March 31'},
    {'day': '1', 'status': DayStatus.present, 'label': '01 Apr 2026', 'time': '08:15 AM', 'remark': 'Present'},
    {'day': '2', 'status': DayStatus.present, 'label': '02 Apr 2026', 'time': '08:10 AM', 'remark': 'Present'},
    {'day': '3', 'status': DayStatus.present, 'label': '03 Apr 2026', 'time': '08:12 AM', 'remark': 'Present'},
    {'day': '4', 'status': DayStatus.present, 'label': '04 Apr 2026', 'time': '08:14 AM', 'remark': 'Present'},
    {'day': '5', 'status': DayStatus.saturday, 'label': '05 Apr 2026', 'time': '08:20 AM', 'remark': 'Saturday Half Day'},
    {'day': '6', 'status': DayStatus.holiday, 'label': '06 Apr 2026', 'time': '-', 'remark': 'Sunday Holiday'},
    {'day': '7', 'status': DayStatus.present, 'label': '07 Apr 2026', 'time': '08:10 AM', 'remark': 'Present'},
    {'day': '8', 'status': DayStatus.present, 'label': '08 Apr 2026', 'time': '08:15 AM', 'remark': 'Present'},
    {'day': '9', 'status': DayStatus.present, 'label': '09 Apr 2026', 'time': '08:12 AM', 'remark': 'Present'},
    {'day': '10', 'status': DayStatus.present, 'label': '10 Apr 2026', 'time': '08:16 AM', 'remark': 'Present'},
    {'day': '11', 'status': DayStatus.present, 'label': '11 Apr 2026', 'time': '08:10 AM', 'remark': 'Present'},
    {'day': '12', 'status': DayStatus.saturday, 'label': '12 Apr 2026', 'time': '08:15 AM', 'remark': 'Saturday Half Day'},
    {'day': '13', 'status': DayStatus.holiday, 'label': '13 Apr 2026', 'time': '-', 'remark': 'Sunday Holiday'},
    {'day': '14', 'status': DayStatus.holiday, 'label': '14 Apr 2026', 'time': '-', 'remark': 'Tamil New Year Holiday'},
    {'day': '15', 'status': DayStatus.present, 'label': '15 Apr 2026', 'time': '08:14 AM', 'remark': 'Present'},
    {'day': '16', 'status': DayStatus.present, 'label': '16 Apr 2026', 'time': '08:10 AM', 'remark': 'Present'},
    {'day': '17', 'status': DayStatus.present, 'label': '17 Apr 2026', 'time': '08:15 AM', 'remark': 'Present'},
    {'day': '18', 'status': DayStatus.present, 'label': '18 Apr 2026', 'time': '08:12 AM', 'remark': 'Present'},
    {'day': '19', 'status': DayStatus.saturday, 'label': '19 Apr 2026', 'time': '08:20 AM', 'remark': 'Saturday Half Day'},
    {'day': '20', 'status': DayStatus.holiday, 'label': '20 Apr 2026', 'time': '-', 'remark': 'Sunday Holiday'},
    {'day': '21', 'status': DayStatus.present, 'label': '21 Apr 2026', 'time': '08:15 AM', 'remark': 'Present'},
    {'day': '22', 'status': DayStatus.absent, 'label': '22 Apr 2026', 'time': '-', 'remark': 'Absent • Parent Informed'},
    {'day': '23', 'status': DayStatus.present, 'label': '23 Apr 2026', 'time': '08:12 AM', 'remark': 'Present'},
    {'day': '24', 'status': DayStatus.present, 'label': '24 Apr 2026', 'time': '08:10 AM', 'remark': 'Present'},
    {'day': '25', 'status': DayStatus.present, 'label': '25 Apr 2026', 'time': '08:15 AM', 'remark': 'Present'},
    {'day': '26', 'status': DayStatus.saturday, 'label': '26 Apr 2026', 'time': '08:15 AM', 'remark': 'Saturday Half Day'},
    {'day': '27', 'status': DayStatus.holiday, 'label': '27 Apr 2026', 'time': '-', 'remark': 'Sunday Holiday'},
    {'day': '28', 'status': DayStatus.present, 'label': '28 Apr 2026', 'time': '08:12 AM', 'remark': 'Present'},
    {'day': '29', 'status': DayStatus.present, 'label': '29 Apr 2026', 'time': '08:15 AM', 'remark': 'Present'},
    {'day': '30', 'status': DayStatus.rainIssue, 'label': '30 Apr 2026', 'time': '-', 'remark': 'Rain Issue (Not Absent)'},
    {'day': '1', 'status': DayStatus.inactive, 'label': 'May 1'},
    {'day': '2', 'status': DayStatus.inactive, 'label': 'May 2'},
    {'day': '3', 'status': DayStatus.inactive, 'label': 'May 3'},
  ];

  // Calendar Days for June 2026
  final List<Map<String, dynamic>> _juneCalendarDays = const [
    {'day': '1', 'status': DayStatus.holiday, 'label': '01 Jun 2026', 'time': '-', 'remark': 'Sunday Holiday'},
    {'day': '2', 'status': DayStatus.present, 'label': '02 Jun 2026', 'time': '08:15 AM', 'remark': 'Present'},
    {'day': '3', 'status': DayStatus.present, 'label': '03 Jun 2026', 'time': '08:12 AM', 'remark': 'Present'},
    {'day': '4', 'status': DayStatus.present, 'label': '04 Jun 2026', 'time': '08:10 AM', 'remark': 'Present'},
    {'day': '5', 'status': DayStatus.present, 'label': '05 Jun 2026', 'time': '08:14 AM', 'remark': 'Present'},
    {'day': '6', 'status': DayStatus.present, 'label': '06 Jun 2026', 'time': '08:15 AM', 'remark': 'Present'},
    {'day': '7', 'status': DayStatus.saturday, 'label': '07 Jun 2026', 'time': '08:20 AM', 'remark': 'Saturday Half Day'},
    {'day': '8', 'status': DayStatus.holiday, 'label': '08 Jun 2026', 'time': '-', 'remark': 'Sunday Holiday'},
    {'day': '9', 'status': DayStatus.present, 'label': '09 Jun 2026', 'time': '08:12 AM', 'remark': 'Present'},
    {'day': '10', 'status': DayStatus.present, 'label': '10 Jun 2026', 'time': '08:10 AM', 'remark': 'Present'},
    {'day': '11', 'status': DayStatus.present, 'label': '11 Jun 2026', 'time': '08:15 AM', 'remark': 'Present'},
    {'day': '12', 'status': DayStatus.rainIssue, 'label': '12 Jun 2026', 'time': '-', 'remark': 'Rain Issue (Not Absent)'},
    {'day': '13', 'status': DayStatus.present, 'label': '13 Jun 2026', 'time': '08:14 AM', 'remark': 'Present'},
    {'day': '14', 'status': DayStatus.saturday, 'label': '14 Jun 2026', 'time': '08:20 AM', 'remark': 'Saturday Half Day'},
    {'day': '15', 'status': DayStatus.holiday, 'label': '15 Jun 2026', 'time': '-', 'remark': 'Sunday Holiday'},
    {'day': '16', 'status': DayStatus.present, 'label': '16 Jun 2026', 'time': '08:15 AM', 'remark': 'Present'},
    {'day': '17', 'status': DayStatus.present, 'label': '17 Jun 2026', 'time': '08:10 AM', 'remark': 'Present'},
    {'day': '18', 'status': DayStatus.absent, 'label': '18 Jun 2026', 'time': '-', 'remark': 'Absent'},
    {'day': '19', 'status': DayStatus.leave, 'label': '19 Jun 2026', 'time': '-', 'remark': 'Leave Approved'},
    {'day': '20', 'status': DayStatus.present, 'label': '20 Jun 2026', 'time': '08:12 AM', 'remark': 'Present'},
    {'day': '21', 'status': DayStatus.saturday, 'label': '21 Jun 2026', 'time': '08:15 AM', 'remark': 'Saturday Half Day'},
    {'day': '22', 'status': DayStatus.holiday, 'label': '22 Jun 2026', 'time': '-', 'remark': 'Sunday Holiday'},
    {'day': '23', 'status': DayStatus.present, 'label': '23 Jun 2026', 'time': '08:14 AM', 'remark': 'Present'},
    {'day': '24', 'status': DayStatus.present, 'label': '24 Jun 2026', 'time': '08:10 AM', 'remark': 'Present'},
    {'day': '25', 'status': DayStatus.rainIssue, 'label': '25 Jun 2026', 'time': '-', 'remark': 'Rain Issue (Not Absent)'},
    {'day': '26', 'status': DayStatus.present, 'label': '26 Jun 2026', 'time': '08:15 AM', 'remark': 'Present'},
    {'day': '27', 'status': DayStatus.present, 'label': '27 Jun 2026', 'time': '08:12 AM', 'remark': 'Present'},
    {'day': '28', 'status': DayStatus.saturday, 'label': '28 Jun 2026', 'time': '08:20 AM', 'remark': 'Saturday Half Day'},
    {'day': '29', 'status': DayStatus.holiday, 'label': '29 Jun 2026', 'time': '-', 'remark': 'Sunday Holiday'},
    {'day': '30', 'status': DayStatus.present, 'label': '30 Jun 2026', 'time': '08:15 AM', 'remark': 'Present'},
    {'day': '1', 'status': DayStatus.inactive, 'label': 'July 1'},
    {'day': '2', 'status': DayStatus.inactive, 'label': 'July 2'},
    {'day': '3', 'status': DayStatus.inactive, 'label': 'July 3'},
    {'day': '4', 'status': DayStatus.inactive, 'label': 'July 4'},
    {'day': '5', 'status': DayStatus.inactive, 'label': 'July 5'},
  ];

  // Calendar Days for October 2026 (Active current month)
  final List<Map<String, dynamic>> _octoberCalendarDays = const [
    {'day': '27', 'status': DayStatus.inactive, 'label': 'September 27'},
    {'day': '28', 'status': DayStatus.inactive, 'label': 'September 28'},
    {'day': '29', 'status': DayStatus.inactive, 'label': 'September 29'},
    {'day': '30', 'status': DayStatus.inactive, 'label': 'September 30'},
    {'day': '1', 'status': DayStatus.present, 'label': '01 Oct 2026', 'time': '08:15 AM', 'remark': 'Present in Morning Assembly'},
    {'day': '2', 'status': DayStatus.holiday, 'label': '02 Oct 2026', 'time': '-', 'remark': 'Gandhi Jayanti Holiday'},
    {'day': '3', 'status': DayStatus.saturday, 'label': '03 Oct 2026', 'time': '08:20 AM', 'remark': 'Saturday Half Day'},
    {'day': '4', 'status': DayStatus.holiday, 'label': '04 Oct 2026', 'time': '-', 'remark': 'Sunday School Holiday'},
    {'day': '5', 'status': DayStatus.present, 'label': '05 Oct 2026', 'time': '08:12 AM', 'remark': 'Present in Morning Roll Call'},
    {'day': '6', 'status': DayStatus.present, 'label': '06 Oct 2026', 'time': '08:14 AM', 'remark': 'Present in Morning Roll Call'},
    {'day': '7', 'status': DayStatus.present, 'label': '07 Oct 2026', 'time': '08:10 AM', 'remark': 'Present in Morning Roll Call'},
    {'day': '8', 'status': DayStatus.present, 'label': '08 Oct 2026', 'time': '08:15 AM', 'remark': 'Present in Morning Roll Call'},
    {'day': '9', 'status': DayStatus.present, 'label': '09 Oct 2026', 'time': '08:18 AM', 'remark': 'Present in Morning Roll Call'},
    {'day': '10', 'status': DayStatus.saturday, 'label': '10 Oct 2026', 'time': '08:15 AM', 'remark': 'Saturday Half Day'},
    {'day': '11', 'status': DayStatus.holiday, 'label': '11 Oct 2026', 'time': '-', 'remark': 'Sunday School Holiday'},
    {'day': '12', 'status': DayStatus.present, 'label': '12 Oct 2026', 'time': '08:12 AM', 'remark': 'Present in Morning Roll Call'},
    {'day': '13', 'status': DayStatus.present, 'label': '13 Oct 2026', 'time': '08:15 AM', 'remark': 'Present in Morning Roll Call'},
    {'day': '14', 'status': DayStatus.rainIssue, 'label': '14 Oct 2026', 'time': '-', 'remark': 'Rain Issue (Not Absent)'},
    {'day': '15', 'status': DayStatus.present, 'label': '15 Oct 2026', 'time': '08:14 AM', 'remark': 'Present in Morning Roll Call'},
    {'day': '16', 'status': DayStatus.present, 'label': '16 Oct 2026', 'time': '08:10 AM', 'remark': 'Present in Morning Roll Call'},
    {'day': '17', 'status': DayStatus.saturday, 'label': '17 Oct 2026', 'time': '08:20 AM', 'remark': 'Saturday Half Day'},
    {'day': '18', 'status': DayStatus.holiday, 'label': '18 Oct 2026', 'time': '-', 'remark': 'Sunday School Holiday'},
    {'day': '19', 'status': DayStatus.present, 'label': '19 Oct 2026', 'time': '08:10 AM', 'remark': 'Present in Morning Roll Call'},
    {'day': '20', 'status': DayStatus.present, 'label': '20 Oct 2026', 'time': '08:15 AM', 'remark': 'Present in Morning Roll Call'},
    {'day': '21', 'status': DayStatus.present, 'label': '21 Oct 2026', 'time': '08:12 AM', 'remark': 'Present in Morning Roll Call'},
    {'day': '22', 'status': DayStatus.present, 'label': '22 Oct 2026', 'time': '08:15 AM', 'remark': 'Present in Morning Roll Call'},
    {'day': '23', 'status': DayStatus.leave, 'label': '23 Oct 2026', 'time': '-', 'remark': 'Medical Leave Approved'},
    {'day': '24', 'status': DayStatus.saturday, 'label': '24 Oct 2026', 'time': '08:15 AM', 'remark': 'Saturday Half Day'},
    {'day': '25', 'status': DayStatus.holiday, 'label': '25 Oct 2026', 'time': '-', 'remark': 'Sunday School Holiday'},
    {'day': '26', 'status': DayStatus.present, 'label': '26 Oct 2026', 'time': '08:14 AM', 'remark': 'Present in Morning Roll Call'},
    {'day': '27', 'status': DayStatus.present, 'label': '27 Oct 2026', 'time': '08:10 AM', 'remark': 'Present in Morning Roll Call'},
    {'day': '28', 'status': DayStatus.present, 'label': '28 Oct 2026', 'time': '08:15 AM', 'remark': 'Present in Morning Roll Call'},
    {'day': '29', 'status': DayStatus.present, 'label': '29 Oct 2026', 'time': '08:12 AM', 'remark': 'Present in Morning Roll Call'},
    {'day': '30', 'status': DayStatus.present, 'label': 'Friday, 30 Oct 2026', 'time': '08:15 AM', 'remark': 'Present on time for morning assembly and all class periods.'},
    {'day': '31', 'status': DayStatus.saturday, 'label': '31 Oct 2026', 'time': '08:15 AM', 'remark': 'Saturday Half Day'},
  ];

  @override
  void initState() {
    super.initState();
    // Default current date attendance (Today)
    _selectedDateRecord = {
      'date': 'Friday, 30 Oct 2026',
      'shortDate': '30 Oct 2026',
      'day': '30',
      'status': DayStatus.present,
      'statusTitle': 'Present',
      'time': '08:15 AM',
      'room': 'Class III - B',
      'remark': 'Present on time for morning assembly and all class periods.',
      'isToday': true,
    };
    if (widget.state?.hasApiSession == true) {
      _loadAttendance();
    }
  }

  Future<void> _loadAttendance() async {
    final state = widget.state;
    if (state == null) return;
    try {
      final summary = await state.studentService.fetchMyAttendanceSummary();
      if (!mounted) return;
      setState(() {
        _semesterOverall = {
          'semesterName': 'Current Academic Session (2026 - 2027)',
          'period': 'Live Attendance Summary',
          'totalWorkingDays': summary.totalWorkingDays,
          'daysPresent': summary.daysPresent,
          'daysAbsent': summary.daysAbsent,
          'leaveDays': summary.leaveDays,
          'percentage': summary.percentage,
        };
        if (summary.records.isNotEmpty) {
          final latest = summary.records.first;
          final rawStatus = (latest['status'] ?? 'Present').toString();
          final isAbsent = rawStatus.toLowerCase().startsWith('a');
          final isLeave = rawStatus.toLowerCase().startsWith('l');
          _selectedDateRecord = {
            ..._selectedDateRecord,
            'date': (latest['date'] ?? _selectedDateRecord['date']).toString(),
            'status': isAbsent
                ? DayStatus.absent
                : (isLeave ? DayStatus.leave : DayStatus.present),
            'statusTitle': rawStatus,
            'remark': (latest['remark'] ?? 'Recorded in School Register').toString(),
          };
        }
      });
    } catch (_) {}
    try {
      final passData = await state.studentService.fetchMyQrAndBarcodePass();
      if (!mounted) return;
      setState(() {
        _schoolQrCode = (passData['qrCode'] ?? '').toString();
        _vanBarcode = (passData['vanBarcode'] ?? '').toString();
        _todaySchoolScan = passData['schoolRecord'] as Map<String, dynamic>?;
        _todayVanScans = ((passData['vanRecords'] as List?) ?? const [])
            .whereType<Map<String, dynamic>>()
            .toList();
        _transportAccess = passData['transportAccess'] as Map<String, dynamic>?;
        _transportAllocation = passData['transportAllocation'] as Map<String, dynamic>?;
      });
    } catch (_) {}
  }

  Future<void> _handleRefresh() async {
    if (widget.state?.hasApiSession == true) {
      await _loadAttendance();
    } else {
      await Future.delayed(const Duration(milliseconds: 650));
    }
    if (mounted) {
      setState(() {
        _refreshKey++;
      });
    }
  }

  List<Map<String, dynamic>> get _currentCalendarDays {
    if (_selectedMonth == 'April 2026') return _aprilCalendarDays;
    if (_selectedMonth == 'June 2026') return _juneCalendarDays;
    if (_selectedMonth == 'October 2026') return _octoberCalendarDays;
    return _mayCalendarDays;
  }

  void _onPreviousMonth() {
    if (_currentMonthIndex > 0) {
      HapticFeedback.lightImpact();
      setState(() {
        _currentMonthIndex--;
      });
    }
  }

  void _onNextMonth() {
    if (_currentMonthIndex < _months.length - 1) {
      HapticFeedback.lightImpact();
      setState(() {
        _currentMonthIndex++;
      });
    }
  }

  void _onDayTapped(Map<String, dynamic> item) {
    final status = item['status'] as DayStatus;
    if (status == DayStatus.inactive) return;

    HapticFeedback.lightImpact();
    setState(() {
      _selectedDateRecord = {
        'date': item['label'] ?? '${item['day']} $_selectedMonth',
        'shortDate': '${item['day']} $_selectedMonth',
        'day': item['day'],
        'status': status,
        'statusTitle': _getStatusTitle(status),
        'time': item['time'] ?? '08:15 AM',
        'room': 'Class III - B',
        'remark': item['remark'] ?? 'Marked in school register',
        'isToday': item['day'] == '30' && _selectedMonth.contains('Oct'),
      };
    });
  }

  String _getStatusTitle(DayStatus status) {
    switch (status) {
      case DayStatus.present:
        return 'Present';
      case DayStatus.absent:
        return 'Absent';
      case DayStatus.leave:
        return 'Leave';
      case DayStatus.holiday:
        return 'Holiday';
      case DayStatus.rainIssue:
        return 'Rain / Issue';
      case DayStatus.saturday:
        return 'Half Day';
      default:
        return 'Working Day';
    }
  }

  @override
  Widget build(BuildContext context) {
    final monthData = _monthlyData[_selectedMonth] ?? _monthlyData['May 2026']!;
    final subjects = List<Map<String, dynamic>>.from(monthData['subjects'] as List);

    return AnnotatedRegion<SystemUiOverlayStyle>(
      value: const SystemUiOverlayStyle(
        statusBarColor: Colors.transparent,
        statusBarIconBrightness: Brightness.light,
        statusBarBrightness: Brightness.dark,
        systemNavigationBarColor: Colors.transparent,
        systemNavigationBarDividerColor: Colors.transparent,
      ),
      child: Scaffold(
        backgroundColor: const Color(0xFFF8FAFC),
        body: RefreshIndicator(
          color: const Color(0xFF1D61E7),
          backgroundColor: Colors.white,
          onRefresh: _handleRefresh,
          child: SingleChildScrollView(
            physics: const AlwaysScrollableScrollPhysics(parent: BouncingScrollPhysics()),
            key: ValueKey('attendance_scroll_$_refreshKey'),
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                // 1. Top Header with JH School Branding, Menu & Notification Bell
                _buildTopHeader(context),

                Padding(
                  padding: EdgeInsets.fromLTRB(16.w, 14.h, 16.w, 32.h),
                  child: Column(
                    crossAxisAlignment: CrossAxisAlignment.start,
                    children: [
                      // 2. Section Header: ATTENDANCE
                      _buildSectionHeader(),

                      SizedBox(height: 14.h),

                      // 3. Current Date Attendance Card (Default View)
                      _buildCurrentDateCard(),

                      SizedBox(height: 16.h),

                      // 3B. School QR & Van Barcode Digital Pass Card
                      _buildAttendancePassesCard(),

                      SizedBox(height: 16.h),

                      // 4. Semester-Wise Overall Attendance Summary (Entire Semester Calculation)
                      _buildSemesterOverallSummaryCard(),

                      SizedBox(height: 16.h),

                      // 5. Monthly Calendar Card with Previous Month Navigation
                      _buildCalendarCard(),

                      SizedBox(height: 16.h),

                      // 6. Rain / Issue Policy Note Card
                      _buildRainInfoCard(),

                      SizedBox(height: 20.h),

                      // 7. Subject Wise Attendance Section
                      _buildSubjectWiseSection(subjects),
                    ],
                  ),
                ),
              ],
            ),
          ),
        ),
      ),
    );
  }

  Widget _buildAttendancePassesCard() {
    final rawStudentId = (widget.state?.authUser?.studentId ?? '').trim();
    final fallbackId = rawStudentId.isNotEmpty ? rawStudentId : '1001';
    final qrCode = _schoolQrCode.isNotEmpty ? _schoolQrCode : 'STU-$fallbackId';
    final vanBarcode = _vanBarcode.isNotEmpty ? _vanBarcode : 'VAN-$fallbackId';
    final schoolStatus = _todaySchoolScan?['status']?.toString() ?? 'Ready to Scan';
    final schoolTime = _todaySchoolScan?['scanTime']?.toString() ?? '';
    final vanLatest = _todayVanScans.isNotEmpty ? _todayVanScans.first : null;
    final vanStatus = vanLatest != null
        ? '${vanLatest['status'] ?? 'Boarded'} (${vanLatest['attendanceType'] ?? 'Pickup'})'
        : (_transportAllocation != null ? 'Ready to Scan' : 'Not Allocated');
    final accessStatus = _transportAccess?['accessStatus']?.toString();

    return Container(
      width: double.infinity,
      padding: EdgeInsets.all(16.w),
      decoration: BoxDecoration(
        color: Colors.white,
        borderRadius: BorderRadius.circular(22.r),
        border: Border.all(color: const Color(0xFFE2E8F0)),
        boxShadow: [
          BoxShadow(
            color: const Color(0xFF0F172A).withValues(alpha: 0.04),
            blurRadius: 12,
            offset: const Offset(0, 4),
          ),
        ],
      ),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          Row(
            children: [
              Container(
                padding: EdgeInsets.all(8.w),
                decoration: BoxDecoration(
                  color: const Color(0xFFEFF6FF),
                  borderRadius: BorderRadius.circular(12.r),
                ),
                child: Icon(Icons.badge_rounded, color: const Color(0xFF1D4ED8), size: 20.sp),
              ),
              SizedBox(width: 10.w),
              Expanded(
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    Text(
                      'SCHOOL QR & VAN BARCODE PASS',
                      style: GoogleFonts.inter(
                        fontSize: 12.sp,
                        fontWeight: FontWeight.w900,
                        letterSpacing: 0.5,
                        color: const Color(0xFF0F172A),
                      ),
                    ),
                    Text(
                      'Scan QR at school gate • Scan barcode on school van',
                      style: GoogleFonts.inter(
                        fontSize: 11.sp,
                        color: const Color(0xFF64748B),
                      ),
                    ),
                  ],
                ),
              ),
            ],
          ),
          SizedBox(height: 14.h),
          Row(
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              Expanded(
                child: GestureDetector(
                  onTap: () => _showFullPassDialog(isVan: false, code: qrCode),
                  child: Container(
                    padding: EdgeInsets.all(10.w),
                    decoration: BoxDecoration(
                      color: const Color(0xFFF0FDF4),
                      borderRadius: BorderRadius.circular(16.r),
                      border: Border.all(color: const Color(0xFFBBF7D0)),
                    ),
                    child: Column(
                      children: [
                        SchoolQrPassWidget(
                          code: qrCode,
                          size: 84,
                          badgeLabel: 'SCHOOL QR',
                        ),
                        SizedBox(height: 8.h),
                        Text(
                          schoolTime.isNotEmpty ? '$schoolStatus • $schoolTime' : schoolStatus,
                          textAlign: TextAlign.center,
                          style: GoogleFonts.inter(
                            fontSize: 10.5.sp,
                            fontWeight: FontWeight.w700,
                            color: const Color(0xFF047857),
                          ),
                        ),
                      ],
                    ),
                  ),
                ),
              ),
              SizedBox(width: 10.w),
              Expanded(
                child: GestureDetector(
                  onTap: () => _showFullPassDialog(isVan: true, code: vanBarcode),
                  child: Container(
                    padding: EdgeInsets.all(10.w),
                    decoration: BoxDecoration(
                      color: const Color(0xFFEEF2FF),
                      borderRadius: BorderRadius.circular(16.r),
                      border: Border.all(color: const Color(0xFFC7D2FE)),
                    ),
                    child: Column(
                      children: [
                        VanBarcodeWidget(
                          code: vanBarcode,
                          width: 120,
                          height: 46,
                          badgeLabel: 'VAN BARCODE',
                        ),
                        SizedBox(height: 8.h),
                        Text(
                          accessStatus == 'Blocked' ? 'Transport Blocked' : vanStatus,
                          textAlign: TextAlign.center,
                          style: GoogleFonts.inter(
                            fontSize: 10.5.sp,
                            fontWeight: FontWeight.w700,
                            color: accessStatus == 'Blocked'
                                ? const Color(0xFFB91C1C)
                                : const Color(0xFF4338CA),
                          ),
                        ),
                      ],
                    ),
                  ),
                ),
              ),
            ],
          ),
        ],
      ),
    );
  }

  void _showFullPassDialog({required bool isVan, required String code}) {
    showDialog<void>(
      context: context,
      builder: (ctx) => Dialog(
        shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(24.r)),
        child: Padding(
          padding: EdgeInsets.all(20.w),
          child: Column(
            mainAxisSize: MainAxisSize.min,
            children: [
              Text(
                isVan ? 'Van / Transport Barcode Pass' : 'School Gate QR Pass',
                style: GoogleFonts.inter(
                  fontSize: 16.sp,
                  fontWeight: FontWeight.w800,
                  color: const Color(0xFF0F172A),
                ),
              ),
              SizedBox(height: 6.h),
              Text(
                isVan
                    ? 'Show this barcode to the van driver or attendant when boarding or dropping.'
                    : 'Scan this QR code at the school attendance kiosk.',
                textAlign: TextAlign.center,
                style: GoogleFonts.inter(fontSize: 11.5.sp, color: const Color(0xFF64748B)),
              ),
              SizedBox(height: 16.h),
              if (isVan)
                VanBarcodeWidget(code: code, width: 220, height: 64, badgeLabel: 'VAN BARCODE')
              else
                SchoolQrPassWidget(code: code, size: 170, badgeLabel: 'SCHOOL QR'),
              SizedBox(height: 16.h),
              SizedBox(
                width: double.infinity,
                child: ElevatedButton(
                  onPressed: () => Navigator.of(ctx).pop(),
                  style: ElevatedButton.styleFrom(
                    backgroundColor: const Color(0xFF0F3A78),
                    foregroundColor: Colors.white,
                    shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(14.r)),
                  ),
                  child: const Text('Close'),
                ),
              ),
            ],
          ),
        ),
      ),
    );
  }

  // --- 1. Top Royal Blue Header with JH School Branding ---
  Widget _buildTopHeader(BuildContext context) {
    return Container(
      width: double.infinity,
      color: const Color(0xFF0A65D8),
      child: SafeArea(
        bottom: false,
        child: Padding(
          padding: EdgeInsets.symmetric(horizontal: 14.w, vertical: 10.h),
          child: Row(
            children: [
              // Back Button to Dashboard
              _InteractiveCard(
                onTap: () {
                  HapticFeedback.lightImpact();
                  if (widget.state != null) {
                    widget.state!.navigate('dashboard');
                  } else {
                    Navigator.of(context).maybePop();
                  }
                },
                child: Padding(
                  padding: EdgeInsets.all(4.w),
                  child: Icon(
                    Icons.arrow_back_rounded,
                    color: Colors.white,
                    size: 26.sp,
                  ),
                ),
              ),

              SizedBox(width: 14.w),

              // Centered "JH SCHOOL" Title
              Text(
                'JH SCHOOL',
                style: GoogleFonts.outfit(
                  fontSize: 20.sp,
                  fontWeight: FontWeight.w900,
                  color: Colors.white,
                  letterSpacing: 0.8,
                ),
              ),

              const Spacer(),

              // Notification Bell with Red Badge Dot
              _InteractiveCard(
                onTap: () {
                  if (widget.state != null) {
                    showModalBottomSheet(
                      context: context,
                      isScrollControlled: true,
                      backgroundColor: Colors.transparent,
                      builder: (_) => NotificationSheet(state: widget.state!),
                    );
                  }
                },
                child: Stack(
                  clipBehavior: Clip.none,
                  children: [
                    Container(
                      padding: EdgeInsets.all(6.w),
                      decoration: BoxDecoration(
                        color: Colors.white.withValues(alpha: 0.12),
                        shape: BoxShape.circle,
                      ),
                      child: Icon(
                        Icons.notifications_rounded,
                        color: Colors.white,
                        size: 23.sp,
                      ),
                    ),
                    Positioned(
                      top: 4.h,
                      right: 4.w,
                      child: Container(
                        width: 8.w,
                        height: 8.w,
                        decoration: BoxDecoration(
                          color: const Color(0xFFEF4444),
                          shape: BoxShape.circle,
                          border: Border.all(color: const Color(0xFF0A65D8), width: 1.5),
                        ),
                      ),
                    ),
                  ],
                ),
              ),
            ],
          ),
        ),
      ),
    );
  }

  // --- 2. Section Header: ATTENDANCE ---
  Widget _buildSectionHeader() {
    return Row(
      children: [
        Container(
          width: 48.w,
          height: 48.w,
          decoration: BoxDecoration(
            color: const Color(0xFF1D61E7),
            borderRadius: BorderRadius.circular(16.r),
          ),
          child: Center(
            child: Icon(
              Icons.groups_rounded,
              color: Colors.white,
              size: 26.sp,
            ),
          ),
        ),
        SizedBox(width: 12.w),
        Expanded(
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              Text(
                'ATTENDANCE',
                style: GoogleFonts.outfit(
                  fontSize: 20.sp,
                  fontWeight: FontWeight.w900,
                  color: const Color(0xFF0F172A),
                  letterSpacing: 0.5,
                ),
              ),
              SizedBox(height: 2.h),
              Text(
                'Student Attendance Record',
                style: GoogleFonts.outfit(
                  fontSize: 13.5.sp,
                  fontWeight: FontWeight.w600,
                  color: const Color(0xFF64748B),
                ),
              ),
            ],
          ),
        ),
      ],
    );
  }

  // ============================================================================
  // --- 3. CURRENT DATE ATTENDANCE CARD (Requirement 1) ---
  // ============================================================================
  Widget _buildCurrentDateCard() {
    final status = _selectedDateRecord['status'] as DayStatus;
    final date = _selectedDateRecord['date'] as String;
    final statusTitle = _selectedDateRecord['statusTitle'] as String;
    final time = _selectedDateRecord['time'] as String;
    final room = _selectedDateRecord['room'] as String;
    final remark = _selectedDateRecord['remark'] as String;
    final isToday = _selectedDateRecord['isToday'] as bool? ?? false;

    Color badgeBg;
    Color badgeColor;
    IconData badgeIcon;

    switch (status) {
      case DayStatus.present:
        badgeBg = const Color(0xFFDCFCE7);
        badgeColor = const Color(0xFF16A34A);
        badgeIcon = Icons.check_circle_rounded;
        break;
      case DayStatus.absent:
        badgeBg = const Color(0xFFFFE4E6);
        badgeColor = const Color(0xFFE11D48);
        badgeIcon = Icons.cancel_rounded;
        break;
      case DayStatus.leave:
        badgeBg = const Color(0xFFFEF3C7);
        badgeColor = const Color(0xFFD97706);
        badgeIcon = Icons.event_note_rounded;
        break;
      case DayStatus.holiday:
        badgeBg = const Color(0xFFFEE2E2);
        badgeColor = const Color(0xFFEF4444);
        badgeIcon = Icons.calendar_today_rounded;
        break;
      case DayStatus.rainIssue:
        badgeBg = const Color(0xFFE0E7FF);
        badgeColor = const Color(0xFF4F46E5);
        badgeIcon = Icons.water_drop_rounded;
        break;
      case DayStatus.saturday:
        badgeBg = const Color(0xFFE2E8F0);
        badgeColor = const Color(0xFF475569);
        badgeIcon = Icons.schedule_rounded;
        break;
      default:
        badgeBg = const Color(0xFFF1F5F9);
        badgeColor = const Color(0xFF64748B);
        badgeIcon = Icons.help_outline_rounded;
    }

    return Container(
      width: double.infinity,
      padding: EdgeInsets.all(14.w),
      decoration: BoxDecoration(
        color: Colors.white,
        borderRadius: BorderRadius.circular(20.r),
        border: Border.all(
          color: isToday ? const Color(0xFF3B82F6) : const Color(0xFFE2E8F0),
          width: isToday ? 1.6 : 1.2,
        ),
        boxShadow: [
          BoxShadow(
            color: const Color(0xFF0F172A).withValues(alpha: 0.05),
            blurRadius: 14,
            offset: const Offset(0, 4),
          ),
        ],
      ),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          // Header Row
          Row(
            mainAxisAlignment: MainAxisAlignment.spaceBetween,
            children: [
              Expanded(
                child: Row(
                  children: [
                    Icon(
                      Icons.event_available_rounded,
                      color: const Color(0xFF1D61E7),
                      size: 19.sp,
                    ),
                    SizedBox(width: 8.w),
                    Flexible(
                      child: Text(
                        isToday ? 'Today\'s Attendance' : 'Selected Date Attendance',
                        overflow: TextOverflow.ellipsis,
                        style: GoogleFonts.outfit(
                          fontSize: 13.5.sp,
                          fontWeight: FontWeight.w800,
                          color: const Color(0xFF1E293B),
                        ),
                      ),
                    ),
                  ],
                ),
              ),
              SizedBox(width: 8.w),
              if (!isToday)
                GestureDetector(
                  onTap: () {
                    HapticFeedback.lightImpact();
                    setState(() {
                      _selectedDateRecord = {
                        'date': 'Friday, 30 Oct 2026',
                        'shortDate': '30 Oct 2026',
                        'day': '30',
                        'status': DayStatus.present,
                        'statusTitle': 'Present',
                        'time': '08:15 AM',
                        'room': 'Class III - B',
                        'remark': 'Present on time for morning assembly and all class periods.',
                        'isToday': true,
                      };
                    });
                  },
                  child: Container(
                    padding: EdgeInsets.symmetric(horizontal: 8.w, vertical: 3.h),
                    decoration: BoxDecoration(
                      color: const Color(0xFFEFF6FF),
                      borderRadius: BorderRadius.circular(8.r),
                      border: Border.all(color: const Color(0xFFBFDBFE)),
                    ),
                    child: Text(
                      'Back to Today',
                      style: GoogleFonts.outfit(
                        fontSize: 10.5.sp,
                        fontWeight: FontWeight.w800,
                        color: const Color(0xFF1D61E7),
                      ),
                    ),
                  ),
                )
              else
                Container(
                  padding: EdgeInsets.symmetric(horizontal: 8.w, vertical: 3.h),
                  decoration: BoxDecoration(
                    color: const Color(0xFFDCFCE7),
                    borderRadius: BorderRadius.circular(8.r),
                  ),
                  child: Text(
                    'Today',
                    style: GoogleFonts.outfit(
                      fontSize: 10.5.sp,
                      fontWeight: FontWeight.w800,
                      color: const Color(0xFF16A34A),
                    ),
                  ),
                ),
            ],
          ),

          SizedBox(height: 10.h),

          // Date and Status Banner
          Container(
            padding: EdgeInsets.symmetric(horizontal: 12.w, vertical: 10.h),
            decoration: BoxDecoration(
              color: const Color(0xFFF8FAFC),
              borderRadius: BorderRadius.circular(14.r),
              border: Border.all(color: const Color(0xFFE2E8F0)),
            ),
            child: Row(
              children: [
                Expanded(
                  child: Column(
                    crossAxisAlignment: CrossAxisAlignment.start,
                    children: [
                      Text(
                        date,
                        style: GoogleFonts.outfit(
                          fontSize: 15.sp,
                          fontWeight: FontWeight.w900,
                          color: const Color(0xFF0F172A),
                        ),
                      ),
                      SizedBox(height: 2.h),
                      Text(
                        'Check-in: $time • $room',
                        style: GoogleFonts.outfit(
                          fontSize: 12.sp,
                          fontWeight: FontWeight.w600,
                          color: const Color(0xFF64748B),
                        ),
                      ),
                    ],
                  ),
                ),

                // Status Badge
                Container(
                  padding: EdgeInsets.symmetric(horizontal: 10.w, vertical: 5.h),
                  decoration: BoxDecoration(
                    color: badgeBg,
                    borderRadius: BorderRadius.circular(10.r),
                  ),
                  child: Row(
                    mainAxisSize: MainAxisSize.min,
                    children: [
                      Icon(badgeIcon, color: badgeColor, size: 14.sp),
                      SizedBox(width: 4.w),
                      Text(
                        statusTitle,
                        style: GoogleFonts.outfit(
                          fontSize: 12.sp,
                          fontWeight: FontWeight.w800,
                          color: badgeColor,
                        ),
                      ),
                    ],
                  ),
                ),
              ],
            ),
          ),

          SizedBox(height: 6.h),

          // Remarks row
          Padding(
            padding: EdgeInsets.symmetric(horizontal: 4.w),
            child: Text(
              remark,
              style: GoogleFonts.outfit(
                fontSize: 11.5.sp,
                fontWeight: FontWeight.w500,
                color: const Color(0xFF64748B),
              ),
            ),
          ),
        ],
      ),
    );
  }

  // ============================================================================
  // --- 4. SEMESTER-WISE OVERALL ATTENDANCE SUMMARY (Requirements 3 & 4) ---
  // ============================================================================
  Widget _buildSemesterOverallSummaryCard() {
    final int totalWorkingDays = _semesterOverall['totalWorkingDays'] as int;
    final int daysPresent = _semesterOverall['daysPresent'] as int;
    final int daysAbsent = _semesterOverall['daysAbsent'] as int;
    final int leaveDays = _semesterOverall['leaveDays'] as int;
    final double overallPercentage = _semesterOverall['percentage'] as double;
    final String semesterName = _semesterOverall['semesterName'] as String;
    final String period = _semesterOverall['period'] as String;

    return Container(
      width: double.infinity,
      padding: EdgeInsets.all(14.w),
      decoration: BoxDecoration(
        color: Colors.white,
        borderRadius: BorderRadius.circular(20.r),
        border: Border.all(color: const Color(0xFFE2E8F0), width: 1.2),
        boxShadow: [
          BoxShadow(
            color: const Color(0xFF0F172A).withValues(alpha: 0.05),
            blurRadius: 14,
            offset: const Offset(0, 4),
          ),
        ],
      ),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          // Header Row
          Row(
            mainAxisAlignment: MainAxisAlignment.spaceBetween,
            children: [
              Expanded(
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    Text(
                      'Semester-Wise Overall Attendance',
                      style: GoogleFonts.outfit(
                        fontSize: 15.sp,
                        fontWeight: FontWeight.w900,
                        color: const Color(0xFF0F172A),
                      ),
                    ),
                    SizedBox(height: 2.h),
                    Text(
                      '$semesterName • $period',
                      style: GoogleFonts.outfit(
                        fontSize: 11.5.sp,
                        fontWeight: FontWeight.w600,
                        color: const Color(0xFF64748B),
                      ),
                    ),
                  ],
                ),
              ),
              SizedBox(width: 8.w),
              Container(
                padding: EdgeInsets.symmetric(horizontal: 8.w, vertical: 4.h),
                decoration: BoxDecoration(
                  color: const Color(0xFFEFF6FF),
                  borderRadius: BorderRadius.circular(8.r),
                  border: Border.all(color: const Color(0xFFBFDBFE)),
                ),
                child: Text(
                  'Full Semester',
                  style: GoogleFonts.outfit(
                    fontSize: 10.5.sp,
                    fontWeight: FontWeight.w800,
                    color: const Color(0xFF1D61E7),
                  ),
                ),
              ),
            ],
          ),

          SizedBox(height: 14.h),

          // Overall Attendance Percentage Banner
          Container(
            padding: EdgeInsets.all(12.w),
            decoration: BoxDecoration(
              gradient: const LinearGradient(
                colors: [Color(0xFF0A65D8), Color(0xFF1D61E7)],
                begin: Alignment.topLeft,
                end: Alignment.bottomRight,
              ),
              borderRadius: BorderRadius.circular(16.r),
              boxShadow: [
                BoxShadow(
                  color: const Color(0xFF1D61E7).withValues(alpha: 0.25),
                  blurRadius: 10,
                  offset: const Offset(0, 4),
                ),
              ],
            ),
            child: Row(
              children: [
                Expanded(
                  child: Column(
                    crossAxisAlignment: CrossAxisAlignment.start,
                    children: [
                      Text(
                        'Overall Attendance Percentage',
                        style: GoogleFonts.outfit(
                          fontSize: 12.sp,
                          fontWeight: FontWeight.w600,
                          color: const Color(0xFFE0E7FF),
                        ),
                      ),
                      SizedBox(height: 2.h),
                      Text(
                        '$overallPercentage%',
                        style: GoogleFonts.outfit(
                          fontSize: 26.sp,
                          fontWeight: FontWeight.w900,
                          color: Colors.white,
                          letterSpacing: 0.5,
                        ),
                      ),
                      SizedBox(height: 2.h),
                      Text(
                        'Calculated across entire semester ($daysPresent / $totalWorkingDays working days)',
                        style: GoogleFonts.outfit(
                          fontSize: 10.5.sp,
                          color: const Color(0xFFE0E7FF),
                          fontWeight: FontWeight.w500,
                        ),
                      ),
                    ],
                  ),
                ),

                // Radial Mini Gauge
                Container(
                  width: 54.w,
                  height: 54.w,
                  decoration: BoxDecoration(
                    color: Colors.white.withValues(alpha: 0.15),
                    shape: BoxShape.circle,
                    border: Border.all(color: Colors.white.withValues(alpha: 0.3), width: 2),
                  ),
                  child: Center(
                    child: Text(
                      '${overallPercentage.toInt()}%',
                      style: GoogleFonts.outfit(
                        fontSize: 14.sp,
                        fontWeight: FontWeight.w900,
                        color: Colors.white,
                      ),
                    ),
                  ),
                ),
              ],
            ),
          ),

          SizedBox(height: 12.h),

          // 4 Attendance Summary Stat Badges (Requirements 4)
          Row(
            children: [
              // 1. Total Working Days
              Expanded(
                child: _buildSemesterStatItem(
                  title: 'Total Working',
                  value: '$totalWorkingDays',
                  subtitle: 'Days',
                  color: const Color(0xFF1D61E7),
                  bgColor: const Color(0xFFEFF6FF),
                  borderColor: const Color(0xFFDBEAFE),
                  icon: Icons.calendar_month_rounded,
                ),
              ),
              SizedBox(width: 8.w),

              // 2. Days Present
              Expanded(
                child: _buildSemesterStatItem(
                  title: 'Present',
                  value: '$daysPresent',
                  subtitle: 'Days',
                  color: const Color(0xFF16A34A),
                  bgColor: const Color(0xFFF0FDF4),
                  borderColor: const Color(0xFFDCFCE7),
                  icon: Icons.check_circle_rounded,
                ),
              ),
              SizedBox(width: 8.w),

              // 3. Days Absent
              Expanded(
                child: _buildSemesterStatItem(
                  title: 'Absent',
                  value: '$daysAbsent',
                  subtitle: 'Days',
                  color: const Color(0xFFE11D48),
                  bgColor: const Color(0xFFFFF1F2),
                  borderColor: const Color(0xFFFFE4E6),
                  icon: Icons.cancel_rounded,
                ),
              ),
              SizedBox(width: 8.w),

              // 4. Leave Days
              Expanded(
                child: _buildSemesterStatItem(
                  title: 'Leave',
                  value: '$leaveDays',
                  subtitle: 'Days',
                  color: const Color(0xFFD97706),
                  bgColor: const Color(0xFFFEF3C7),
                  borderColor: const Color(0xFFFDE68A),
                  icon: Icons.event_note_rounded,
                ),
              ),
            ],
          ),
          SizedBox(height: 10.h),
          SizedBox(
            width: double.infinity,
            child: OutlinedButton.icon(
              onPressed: () => widget.state?.navigate('leave-requests'),
              icon: Icon(Icons.event_note_rounded, size: 15.sp, color: const Color(0xFF1D4ED8)),
              label: Text(
                'Apply / Track Leave Requests',
                style: GoogleFonts.inter(
                  fontSize: 11.5.sp,
                  fontWeight: FontWeight.w700,
                  color: const Color(0xFF1D4ED8),
                ),
              ),
              style: OutlinedButton.styleFrom(
                side: const BorderSide(color: Color(0xFFBFDBFE)),
                backgroundColor: const Color(0xFFEFF6FF),
                padding: EdgeInsets.symmetric(vertical: 8.h),
                shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(10.r)),
              ),
            ),
          ),
        ],
      ),
    );
  }

  Widget _buildSemesterStatItem({
    required String title,
    required String value,
    required String subtitle,
    required Color color,
    required Color bgColor,
    required Color borderColor,
    required IconData icon,
  }) {
    return Container(
      padding: EdgeInsets.symmetric(horizontal: 6.w, vertical: 8.h),
      decoration: BoxDecoration(
        color: bgColor,
        borderRadius: BorderRadius.circular(12.r),
        border: Border.all(color: borderColor, width: 1),
      ),
      child: Column(
        children: [
          Icon(icon, size: 16.sp, color: color),
          SizedBox(height: 3.h),
          Text(
            value,
            style: GoogleFonts.outfit(
              fontSize: 15.sp,
              fontWeight: FontWeight.w900,
              color: color,
            ),
          ),
          Text(
            title,
            maxLines: 1,
            overflow: TextOverflow.ellipsis,
            textAlign: TextAlign.center,
            style: GoogleFonts.outfit(
              fontSize: 9.5.sp,
              fontWeight: FontWeight.w700,
              color: const Color(0xFF475569),
            ),
          ),
        ],
      ),
    );
  }

  // ============================================================================
  // --- 5. MONTHLY CALENDAR CARD WITH PREVIOUS MONTH NAVIGATION (Req 2 & 5) ---
  // ============================================================================
  Widget _buildCalendarCard() {
    return Container(
      width: double.infinity,
      padding: EdgeInsets.fromLTRB(14.w, 14.h, 14.w, 16.h),
      decoration: BoxDecoration(
        color: Colors.white,
        borderRadius: BorderRadius.circular(20.r),
        border: Border.all(color: const Color(0xFFE2E8F0), width: 1.2),
        boxShadow: [
          BoxShadow(
            color: const Color(0xFF0F172A).withValues(alpha: 0.05),
            blurRadius: 18,
            offset: const Offset(0, 4),
          ),
        ],
      ),
      child: Column(
        children: [
          // Month Navigation Bar (< Previous Month | Current Month | Next Month >)
          _buildMonthNavigationBar(),

          SizedBox(height: 16.h),

          // Days of the Week Row (SUN MON TUE WED THU FRI SAT)
          _buildDaysOfWeekHeader(),

          SizedBox(height: 12.h),

          // 5x7 Calendar Grid
          _buildCalendarGrid(),

          SizedBox(height: 16.h),

          // Status Legends Row
          _buildStatusLegends(),
        ],
      ),
    );
  }

  Widget _buildMonthNavigationBar() {
    return Container(
      padding: EdgeInsets.symmetric(horizontal: 8.w, vertical: 6.h),
      decoration: BoxDecoration(
        color: const Color(0xFFF1F5F9),
        borderRadius: BorderRadius.circular(14.r),
      ),
      child: Row(
        mainAxisAlignment: MainAxisAlignment.spaceBetween,
        children: [
          // Previous Month Button
          IconButton(
            onPressed: _currentMonthIndex > 0 ? _onPreviousMonth : null,
            icon: Icon(
              Icons.chevron_left_rounded,
              color: _currentMonthIndex > 0 ? const Color(0xFF1D61E7) : const Color(0xFF94A3B8),
              size: 26.sp,
            ),
            padding: EdgeInsets.zero,
            constraints: const BoxConstraints(),
            tooltip: 'Previous Month',
          ),

          // Month Title & Year
          Row(
            children: [
              Icon(Icons.calendar_month_rounded, size: 16.sp, color: const Color(0xFF1D61E7)),
              SizedBox(width: 6.w),
              Text(
                _selectedMonth,
                style: GoogleFonts.outfit(
                  fontSize: 15.sp,
                  fontWeight: FontWeight.w900,
                  color: const Color(0xFF0F172A),
                ),
              ),
            ],
          ),

          // Next Month Button
          IconButton(
            onPressed: _currentMonthIndex < _months.length - 1 ? _onNextMonth : null,
            icon: Icon(
              Icons.chevron_right_rounded,
              color: _currentMonthIndex < _months.length - 1 ? const Color(0xFF1D61E7) : const Color(0xFF94A3B8),
              size: 26.sp,
            ),
            padding: EdgeInsets.zero,
            constraints: const BoxConstraints(),
            tooltip: 'Next Month',
          ),
        ],
      ),
    );
  }

  Widget _buildDaysOfWeekHeader() {
    const days = ['SUN', 'MON', 'TUE', 'WED', 'THU', 'FRI', 'SAT'];

    return Row(
      mainAxisAlignment: MainAxisAlignment.spaceAround,
      children: days.map((d) {
        final isSun = d == 'SUN';
        return SizedBox(
          width: 38.w,
          child: Text(
            d,
            textAlign: TextAlign.center,
            style: GoogleFonts.outfit(
              fontSize: 11.5.sp,
              fontWeight: FontWeight.w800,
              color: isSun ? const Color(0xFFEF4444) : const Color(0xFF1E293B),
            ),
          ),
        );
      }).toList(),
    );
  }

  Widget _buildCalendarGrid() {
    final days = _currentCalendarDays;

    return GridView.builder(
      shrinkWrap: true,
      physics: const NeverScrollableScrollPhysics(),
      itemCount: days.length,
      gridDelegate: SliverGridDelegateWithFixedCrossAxisCount(
        crossAxisCount: 7,
        mainAxisSpacing: 10.h,
        crossAxisSpacing: 4.w,
        childAspectRatio: 1.0,
      ),
      itemBuilder: (context, index) {
        final item = days[index];
        return _buildCalendarDayItem(item);
      },
    );
  }

  Widget _buildCalendarDayItem(Map<String, dynamic> item) {
    final status = item['status'] as DayStatus;
    final day = item['day'] as String;
    final isSelected = _selectedDateRecord['day'] == day &&
        _selectedDateRecord['date'].toString().contains(_selectedMonth);

    Color bgColor = Colors.white;
    Color borderColor = const Color(0xFFE2E8F0);
    Widget child;

    switch (status) {
      case DayStatus.inactive:
        bgColor = const Color(0xFFF8FAFC);
        borderColor = const Color(0xFFF1F5F9);
        child = Text(
          day,
          style: GoogleFonts.outfit(
            fontSize: 12.sp,
            fontWeight: FontWeight.w600,
            color: const Color(0xFFCBD5E1),
          ),
        );
        break;

      case DayStatus.present:
        bgColor = const Color(0xFFDCFCE7);
        borderColor = const Color(0xFFBBF7D0);
        child = Text(
          day,
          style: GoogleFonts.outfit(
            fontSize: 13.5.sp,
            fontWeight: FontWeight.w800,
            color: const Color(0xFF14532D),
          ),
        );
        break;

      case DayStatus.absent:
        bgColor = const Color(0xFFFFE4E6);
        borderColor = const Color(0xFFFECDD3);
        child = Text(
          day,
          style: GoogleFonts.outfit(
            fontSize: 13.5.sp,
            fontWeight: FontWeight.w800,
            color: const Color(0xFFBE123C),
          ),
        );
        break;

      case DayStatus.leave:
        bgColor = const Color(0xFFFEF3C7);
        borderColor = const Color(0xFFFDE68A);
        child = Text(
          day,
          style: GoogleFonts.outfit(
            fontSize: 13.5.sp,
            fontWeight: FontWeight.w800,
            color: const Color(0xFFB45309),
          ),
        );
        break;

      case DayStatus.holiday:
        bgColor = const Color(0xFFFEE2E2);
        borderColor = const Color(0xFFFECACA);
        child = Icon(
          Icons.calendar_today_rounded,
          color: const Color(0xFFEF4444),
          size: 15.sp,
        );
        break;

      case DayStatus.rainIssue:
        bgColor = const Color(0xFFE0E7FF);
        borderColor = const Color(0xFFC7D2FE);
        child = Icon(
          Icons.water_drop_rounded,
          color: const Color(0xFF4F46E5),
          size: 16.sp,
        );
        break;

      case DayStatus.saturday:
        bgColor = const Color(0xFFF1F5F9);
        borderColor = const Color(0xFFE2E8F0);
        child = Text(
          day,
          style: GoogleFonts.outfit(
            fontSize: 13.sp,
            fontWeight: FontWeight.w700,
            color: const Color(0xFF334155),
          ),
        );
        break;
    }

    return GestureDetector(
      onTap: () => _onDayTapped(item),
      behavior: HitTestBehavior.opaque,
      child: Container(
        decoration: BoxDecoration(
          color: bgColor,
          shape: BoxShape.circle,
          border: Border.all(
            color: isSelected ? const Color(0xFF1D61E7) : borderColor,
            width: isSelected ? 2.2 : 1.0,
          ),
          boxShadow: isSelected
              ? [
                  BoxShadow(
                    color: const Color(0xFF1D61E7).withValues(alpha: 0.35),
                    blurRadius: 6,
                    offset: const Offset(0, 2),
                  ),
                ]
              : null,
        ),
        child: Center(child: child),
      ),
    );
  }

  // --- Status Legends Row ---
  Widget _buildStatusLegends() {
    return FittedBox(
      fit: BoxFit.scaleDown,
      child: Row(
        mainAxisAlignment: MainAxisAlignment.center,
        children: [
          _buildLegendDot(const Color(0xFF22C55E), 'Present'),
          SizedBox(width: 12.w),
          _buildLegendDot(const Color(0xFFEF4444), 'Absent'),
          SizedBox(width: 12.w),
          _buildLegendDot(const Color(0xFFF59E0B), 'Leave'),
          SizedBox(width: 12.w),
          _buildLegendIcon(Icons.calendar_today_rounded, const Color(0xFFEF4444), 'Holiday'),
          SizedBox(width: 12.w),
          _buildLegendIcon(Icons.water_drop_rounded, const Color(0xFF4F46E5), 'Rain / Issue'),
        ],
      ),
    );
  }

  Widget _buildLegendDot(Color color, String label) {
    return Row(
      mainAxisSize: MainAxisSize.min,
      children: [
        Container(
          width: 9.w,
          height: 9.w,
          decoration: BoxDecoration(
            color: color,
            shape: BoxShape.circle,
          ),
        ),
        SizedBox(width: 4.w),
        Text(
          label,
          style: GoogleFonts.outfit(
            fontSize: 11.sp,
            fontWeight: FontWeight.w700,
            color: const Color(0xFF1E293B),
          ),
        ),
      ],
    );
  }

  Widget _buildLegendIcon(IconData icon, Color iconColor, String label) {
    return Row(
      mainAxisSize: MainAxisSize.min,
      children: [
        Icon(icon, size: 12.sp, color: iconColor),
        SizedBox(width: 4.w),
        Text(
          label,
          style: GoogleFonts.outfit(
            fontSize: 11.sp,
            fontWeight: FontWeight.w700,
            color: const Color(0xFF1E293B),
          ),
        ),
      ],
    );
  }

  // ============================================================================
  // --- 6. RAIN / ISSUE NOTE CARD ---
  // ============================================================================
  Widget _buildRainInfoCard() {
    return Container(
      width: double.infinity,
      padding: EdgeInsets.all(14.w),
      decoration: BoxDecoration(
        color: const Color(0xFFEFF6FF),
        borderRadius: BorderRadius.circular(16.r),
        border: Border.all(color: const Color(0xFFDBEAFE), width: 1.2),
      ),
      child: Row(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          Container(
            width: 32.w,
            height: 32.w,
            decoration: const BoxDecoration(
              color: Color(0xFF1D61E7),
              shape: BoxShape.circle,
            ),
            child: Center(
              child: Icon(
                Icons.info_rounded,
                color: Colors.white,
                size: 19.sp,
              ),
            ),
          ),
          SizedBox(width: 12.w),
          Expanded(
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                Text(
                  'Rain / Issue',
                  style: GoogleFonts.outfit(
                    fontSize: 14.sp,
                    fontWeight: FontWeight.w800,
                    color: const Color(0xFF0F172A),
                  ),
                ),
                SizedBox(height: 3.h),
                Text(
                  'On rainy days or due to special issues, attendance will be marked as "Rain / Issue" and it will not be counted as absent.',
                  style: GoogleFonts.outfit(
                    fontSize: 12.sp,
                    color: const Color(0xFF475569),
                    height: 1.4,
                  ),
                ),
              ],
            ),
          ),
        ],
      ),
    );
  }

  // ============================================================================
  // --- 7. SUBJECT WISE ATTENDANCE SECTION ---
  // ============================================================================
  Widget _buildSubjectWiseSection(List<Map<String, dynamic>> subjects) {
    return Column(
      crossAxisAlignment: CrossAxisAlignment.start,
      children: [
        Row(
          mainAxisAlignment: MainAxisAlignment.spaceBetween,
          children: [
            Expanded(
              child: Text(
                'Subject Wise Attendance',
                style: GoogleFonts.outfit(
                  fontSize: 17.sp,
                  fontWeight: FontWeight.w900,
                  color: const Color(0xFF0F172A),
                ),
              ),
            ),
            SizedBox(width: 8.w),
            Text(
              _selectedMonth,
              style: GoogleFonts.outfit(
                fontSize: 13.sp,
                fontWeight: FontWeight.w700,
                color: const Color(0xFF64748B),
              ),
            ),
          ],
        ),

        SizedBox(height: 12.h),

        Container(
          width: double.infinity,
          padding: EdgeInsets.symmetric(horizontal: 14.w, vertical: 14.h),
          decoration: BoxDecoration(
            color: Colors.white,
            borderRadius: BorderRadius.circular(18.r),
            border: Border.all(color: const Color(0xFFE2E8F0), width: 1.2),
            boxShadow: [
              BoxShadow(
                color: const Color(0xFF0F172A).withValues(alpha: 0.04),
                blurRadius: 10,
                offset: const Offset(0, 3),
              ),
            ],
          ),
          child: Column(
            children: [
              for (int i = 0; i < subjects.length; i++) ...[
                _buildSubjectProgressRow(
                  name: subjects[i]['name'] as String,
                  icon: subjects[i]['icon'] as IconData,
                  iconBg: subjects[i]['color'] as Color,
                  attended: subjects[i]['attended'] as int,
                  total: subjects[i]['total'] as int,
                  pct: subjects[i]['pct'] as int,
                ),
                if (i < subjects.length - 1)
                  Divider(
                    height: 20.h,
                    thickness: 1.0,
                    color: const Color(0xFFF1F5F9),
                  ),
              ],
            ],
          ),
        ),
      ],
    );
  }

  Widget _buildSubjectProgressRow({
    required String name,
    required IconData icon,
    required Color iconBg,
    required int attended,
    required int total,
    required int pct,
  }) {
    final double fraction = (pct / 100.0).clamp(0.0, 1.0);

    return Row(
      children: [
        Container(
          width: 34.w,
          height: 34.w,
          decoration: BoxDecoration(
            color: iconBg,
            borderRadius: BorderRadius.circular(10.r),
          ),
          child: Center(
            child: Icon(icon, color: Colors.white, size: 18.sp),
          ),
        ),
        SizedBox(width: 10.w),
        SizedBox(
          width: 86.w,
          child: Text(
            name,
            style: GoogleFonts.outfit(
              fontSize: 13.sp,
              fontWeight: FontWeight.w700,
              color: const Color(0xFF0F172A),
            ),
          ),
        ),
        Expanded(
          child: ClipRRect(
            borderRadius: BorderRadius.circular(5.r),
            child: Container(
              height: 7.h,
              color: const Color(0xFFEFF6FF),
              child: FractionallySizedBox(
                alignment: Alignment.centerLeft,
                widthFactor: fraction,
                child: Container(
                  decoration: BoxDecoration(
                    gradient: const LinearGradient(
                      colors: [Color(0xFF2563EB), Color(0xFF1D61E7)],
                    ),
                    borderRadius: BorderRadius.circular(5.r),
                  ),
                ),
              ),
            ),
          ),
        ),
        SizedBox(width: 10.w),
        Text(
          '$attended / $total',
          style: GoogleFonts.outfit(
            fontSize: 12.sp,
            fontWeight: FontWeight.w600,
            color: const Color(0xFF64748B),
          ),
        ),
        SizedBox(width: 8.w),
        SizedBox(
          width: 36.w,
          child: Text(
            '$pct%',
            textAlign: TextAlign.end,
            style: GoogleFonts.outfit(
              fontSize: 13.sp,
              fontWeight: FontWeight.w800,
              color: const Color(0xFF0F172A),
            ),
          ),
        ),
      ],
    );
  }
}

// ============================================================================
// --- TACTILE INTERACTIVE CARD HELPER ---
// ============================================================================
class _InteractiveCard extends StatefulWidget {
  final Widget child;
  final VoidCallback onTap;

  const _InteractiveCard({
    required this.child,
    required this.onTap,
  });

  @override
  State<_InteractiveCard> createState() => _InteractiveCardState();
}

class _InteractiveCardState extends State<_InteractiveCard> {
  bool _isPressed = false;

  @override
  Widget build(BuildContext context) {
    return GestureDetector(
      onTapDown: (_) => setState(() => _isPressed = true),
      onTapUp: (_) => setState(() => _isPressed = false),
      onTapCancel: () => setState(() => _isPressed = false),
      onTap: widget.onTap,
      behavior: HitTestBehavior.opaque,
      child: AnimatedScale(
        scale: _isPressed ? 0.95 : 1.0,
        duration: const Duration(milliseconds: 140),
        curve: Curves.easeOutCubic,
        child: widget.child,
      ),
    );
  }
}
