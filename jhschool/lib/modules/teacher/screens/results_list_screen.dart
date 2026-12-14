import 'package:flutter/material.dart';
import 'package:jhschool/modules/student/screens/exam_results_screen.dart';

class ResultsListScreen extends StatelessWidget {
  const ResultsListScreen({super.key});

  @override
  Widget build(BuildContext context) {
    final students = [
      {'name': 'THALHA', 'roll': 24, 'percentage': '95%', 'rank': '2nd Rank', 'grade': 'A+'},
      {'name': 'FAZULLAH', 'roll': 12, 'percentage': '91%', 'rank': '5th Rank', 'grade': 'A'},
      {'name': 'AALIYAH MARIYAM', 'roll': 18, 'percentage': '98%', 'rank': '1st Rank', 'grade': 'A+'},
      {'name': 'MOHAMED BILAL', 'roll': 31, 'percentage': '88%', 'rank': '8th Rank', 'grade': 'B+'},
    ];

    return ListView.separated(
      padding: const EdgeInsets.all(16),
      itemCount: students.length,
      separatorBuilder: (ctx, idx) => const SizedBox(height: 12),
      itemBuilder: (context, index) {
        final s = students[index];
        return ListTile(
          contentPadding: const EdgeInsets.symmetric(horizontal: 16, vertical: 8),
          tileColor: Colors.white,
          shape: RoundedRectangleBorder(
            borderRadius: BorderRadius.circular(20),
            side: const BorderSide(color: Color(0xFFE2E8F0)),
          ),
          leading: CircleAvatar(
            backgroundColor: const Color(0xFF1765B5).withValues(alpha: 0.12),
            child: Text(
              '#${s['roll']}',
              style: const TextStyle(color: Color(0xFF1765B5), fontWeight: FontWeight.bold),
            ),
          ),
          title: Text(s['name'] as String, style: const TextStyle(fontWeight: FontWeight.w900)),
          subtitle: Text('Score: ${s['percentage']}  •  ${s['rank']}'),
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
                  body: const ExamResultsScreen(),
                ),
              ),
            );
          },
        );
      },
    );
  }
}