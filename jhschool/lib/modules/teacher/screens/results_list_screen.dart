import 'package:flutter/material.dart';
import 'package:jhschool/modules/student/screens/exam_results_screen.dart';
import 'package:jhschool/state/app_state.dart';

class ResultsListScreen extends StatefulWidget {
  final AppState? state;

  const ResultsListScreen({super.key, this.state});

  @override
  State<ResultsListScreen> createState() => _ResultsListScreenState();
}

class _ResultsListScreenState extends State<ResultsListScreen> {
  List<Map<String, dynamic>> _students = [
    {
      'name': 'THALHA',
      'roll': 24,
      'percentage': '95.0%',
      'prevPercentage': '91.0%',
      'prevExam': 'Unit Test 1',
      'delta': 4.0,
      'rank': '2nd Rank',
      'grade': 'A+',
    },
    {
      'name': 'FAZULLAH',
      'roll': 12,
      'percentage': '91.0%',
      'prevPercentage': '87.5%',
      'prevExam': 'Unit Test 1',
      'delta': 3.5,
      'rank': '5th Rank',
      'grade': 'A',
    },
    {
      'name': 'AALIYAH MARIYAM',
      'roll': 18,
      'percentage': '98.0%',
      'prevPercentage': '96.0%',
      'prevExam': 'Unit Test 1',
      'delta': 2.0,
      'rank': '1st Rank',
      'grade': 'A+',
    },
    {
      'name': 'MOHAMED BILAL',
      'roll': 31,
      'percentage': '88.0%',
      'prevPercentage': '89.5%',
      'prevExam': 'Unit Test 1',
      'delta': -1.5,
      'rank': '8th Rank',
      'grade': 'B+',
    },
  ];

  @override
  void initState() {
    super.initState();
    _loadResults();
  }

  String _gradeFromPct(double pct) {
    if (pct >= 90) return 'A+';
    if (pct >= 80) return 'A';
    if (pct >= 70) return 'B+';
    if (pct >= 60) return 'B';
    if (pct >= 45) return 'C';
    return 'D';
  }

  Future<void> _loadResults() async {
    final state = widget.state;
    if (state == null || !state.hasApiSession) return;
    try {
      final boot = await state.teacherService.fetchExamBootstrap();
      if (!mounted) return;
      final summaries = ((boot['examSummaries'] as List?) ?? const [])
          .whereType<Map<String, dynamic>>()
          .toList();
      final students = ((boot['students'] as List?) ?? const [])
          .whereType<Map<String, dynamic>>()
          .toList();
      if (summaries.isEmpty) return;

      final studentById = {
        for (final s in students) (s['id'] ?? '').toString(): s,
      };
      // Pick latest exam summary per student
      final latestByStudent = <String, Map<String, dynamic>>{};
      for (final sum in summaries) {
        final sid = (sum['studentId'] ?? '').toString();
        if (sid.isNotEmpty) latestByStudent[sid] = sum;
      }
      final ranked = latestByStudent.values.toList()
        ..sort((a, b) => ((b['percentage'] as num?)?.toDouble() ?? 0)
            .compareTo((a['percentage'] as num?)?.toDouble() ?? 0));
      setState(() {
        _students = ranked.asMap().entries.map((entry) {
          final idx = entry.key;
          final s = entry.value;
          final stu = studentById[(s['studentId'] ?? '').toString()];
          final pct = (s['percentage'] as num?)?.toDouble() ?? 0.0;
          final prevPct = (s['previousPercentage'] as num?)?.toDouble();
          final delta = (s['percentageDelta'] as num?)?.toDouble();
          return {
            'name': (stu?['name'] ?? s['studentId'] ?? 'Student').toString().toUpperCase(),
            'roll': stu?['rollNo'] ?? stu?['admissionNo'] ?? (idx + 1),
            'percentage': '${pct.toStringAsFixed(1)}%',
            'prevPercentage': prevPct != null ? '${prevPct.toStringAsFixed(1)}%' : null,
            'prevExam': (s['previousExamName'] ?? '').toString(),
            'delta': delta,
            'rank': 'Rank #${idx + 1}',
            'grade': _gradeFromPct(pct),
          };
        }).toList();
      });
    } catch (_) {}
  }

  @override
  Widget build(BuildContext context) {
    return ListView.separated(
      padding: const EdgeInsets.all(16),
      itemCount: _students.length,
      separatorBuilder: (ctx, idx) => const SizedBox(height: 12),
      itemBuilder: (context, index) {
        final s = _students[index];
        final delta = s['delta'] as double?;
        final prevPct = s['prevPercentage'] as String?;
        final prevExam = (s['prevExam'] ?? '').toString();
        final deltaColor = delta == null
            ? const Color(0xFF64748B)
            : delta >= 0
                ? const Color(0xFF047857)
                : const Color(0xFFB91C1C);

        return ListTile(
          contentPadding: const EdgeInsets.symmetric(horizontal: 16, vertical: 10),
          tileColor: Colors.white,
          shape: RoundedRectangleBorder(
            borderRadius: BorderRadius.circular(20),
            side: const BorderSide(color: Color(0xFFE2E8F0)),
          ),
          leading: CircleAvatar(
            backgroundColor: const Color(0xFF1765B5).withValues(alpha: 0.12),
            child: Text(
              '#${s['roll']}',
              style: const TextStyle(color: Color(0xFF1765B5), fontWeight: FontWeight.bold, fontSize: 12),
            ),
          ),
          title: Text(s['name'] as String, style: const TextStyle(fontWeight: FontWeight.w900)),
          subtitle: Column(
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              const SizedBox(height: 2),
              Text('Score: ${s['percentage']}  •  ${s['rank']}'),
              if (prevPct != null) ...[
                const SizedBox(height: 2),
                Text(
                  'Prev${prevExam.isNotEmpty ? ' ($prevExam)' : ''}: $prevPct${delta != null ? ' (${delta >= 0 ? '+' : ''}${delta.toStringAsFixed(1)}%)' : ''}',
                  style: TextStyle(
                    fontSize: 11.5,
                    fontWeight: FontWeight.w700,
                    color: deltaColor,
                  ),
                ),
              ],
            ],
          ),
          trailing: Container(
            padding: const EdgeInsets.symmetric(horizontal: 10, vertical: 4),
            decoration: BoxDecoration(
              color: const Color(0xFF10B981).withValues(alpha: 0.12),
              borderRadius: BorderRadius.circular(10),
            ),
            child: Text(
              s['grade'] as String,
              style: const TextStyle(color: Color(0xFF047857), fontWeight: FontWeight.w900),
            ),
          ),
          onTap: () {
            Navigator.push(
              context,
              MaterialPageRoute(
                builder: (_) => Scaffold(
                  appBar: AppBar(title: Text('${s['name']} - Marksheet')),
                  body: ExamResultsScreen(state: widget.state),
                ),
              ),
            );
          },
        );
      },
    );
  }
}
