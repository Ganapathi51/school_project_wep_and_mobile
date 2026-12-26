import 'package:flutter/material.dart';
import 'package:flutter/services.dart';
import 'package:flutter_screenutil/flutter_screenutil.dart';
import 'package:google_fonts/google_fonts.dart';
import 'package:jhschool/state/app_state.dart';

class AdminResultsScreen extends StatefulWidget {
  final AppState state;

  const AdminResultsScreen({super.key, required this.state});

  @override
  State<AdminResultsScreen> createState() => _AdminResultsScreenState();
}

class _AdminResultsScreenState extends State<AdminResultsScreen> {
  int _selectedTerm = 0; // 0: Term 1, 1: Mid Term, 2: Unit Tests
  bool _reportCardsEnabled = false;
  String _reportCardMode = 'selected';
  bool _publishBusy = false;

  List<Map<String, dynamic>> _classResults = [
    {
      'class': 'Class 10 - A',
      'students': 38,
      'avgScore': '89.4%',
      'prevAvg': '85.2%',
      'prevExam': 'Mid-Term',
      'avgDelta': 4.2,
      'passRate': '98.5%',
      'topper': 'Aaliyah Mariyam (98.0%)',
      'grade': 'A+',
      'status': 'Published',
      'color': const Color(0xFF1D4ED8),
    },
    {
      'class': 'Class 10 - B',
      'students': 36,
      'avgScore': '86.1%',
      'prevAvg': '83.0%',
      'prevExam': 'Mid-Term',
      'avgDelta': 3.1,
      'passRate': '97.2%',
      'topper': 'Thalha (95.0%)',
      'grade': 'A+',
      'status': 'Published',
      'color': const Color(0xFF059669),
    },
    {
      'class': 'Class 9 - A',
      'students': 40,
      'avgScore': '81.8%',
      'prevAvg': '83.2%',
      'prevExam': 'Mid-Term',
      'avgDelta': -1.4,
      'passRate': '94.8%',
      'topper': 'Mohamed Bilal (93.0%)',
      'grade': 'A',
      'status': 'Published',
      'color': const Color(0xFF7C3AED),
    },
    {
      'class': 'Class 8 - A',
      'students': 35,
      'avgScore': '82.5%',
      'prevAvg': '79.0%',
      'prevExam': 'Mid-Term',
      'avgDelta': 3.5,
      'passRate': '96.0%',
      'topper': 'Fazullah (92.0%)',
      'grade': 'A',
      'status': 'Under Review',
      'color': const Color(0xFFD97706),
    },
  ];
  String _schoolAvgLabel = '84.6%';
  String _schoolPrevCompareLabel = '+2.8% vs Prev';

  @override
  void initState() {
    super.initState();
    _loadLiveResults();
  }

  Future<void> _loadLiveResults() async {
    if (!widget.state.hasApiSession) return;
    try {
      final boot = await widget.state.adminService.fetchExamBootstrap();
      if (!mounted) return;
      final setups = ((boot['examSetups'] as List?) ?? const []).whereType<Map<String, dynamic>>().toList();
      final marks = ((boot['marksEntries'] as List?) ?? const []).whereType<Map<String, dynamic>>().toList();
      final students = ((boot['students'] as List?) ?? const []).whereType<Map<String, dynamic>>().toList();
      final cfg = (boot['reportCardConfig'] as Map<String, dynamic>?) ?? const {};
      final bool globalEnabled = cfg['enabled'] == true || boot['reportCardPublished'] == true;
      final String mode = (cfg['mode'] ?? 'selected').toString();
      final pubIds = ((cfg['publishedExamIds'] as List?) ?? const []).map((e) => e.toString()).toSet();
      if (setups.isEmpty) {
        setState(() {
          _reportCardsEnabled = globalEnabled;
          _reportCardMode = mode;
        });
        return;
      }

      final studentNames = {for (final s in students) (s['id'] ?? '').toString(): (s['name'] ?? 'Student').toString()};
      const palette = [Color(0xFF1D4ED8), Color(0xFF059669), Color(0xFF7C3AED), Color(0xFFD97706)];
      final examStatsById = <String, Map<String, dynamic>>{};
      double totalPctAll = 0;
      int totalPctCount = 0;

      final builtCards = setups.asMap().entries.map((entry) {
        final ex = entry.value;
        final exId = (ex['id'] ?? '').toString();
        final exMarks = marks.where((m) => (m['examId'] ?? '').toString() == exId).toList();
        double topPct = 0;
        String topStudent = 'Top Scorer';
        int passCount = 0;
        double sumPct = 0;
        double prevSumPct = 0;
        int prevCount = 0;
        String prevExamName = '';

        for (final m in exMarks) {
          final maxM = (m['maxMarks'] as num?)?.toDouble() ?? 100.0;
          final obt = (m['obtainedMarks'] as num?)?.toDouble() ?? 0.0;
          final pct = (m['percentage'] as num?)?.toDouble() ?? (maxM > 0 ? (obt * 100 / maxM) : 0.0);
          final passM = (m['passMarks'] as num?)?.toDouble();
          if (passM != null ? obt >= passM : pct >= 35.0) passCount++;
          sumPct += pct;
          totalPctAll += pct;
          totalPctCount++;
          if (pct > topPct) {
            topPct = pct;
            final pctStr = (pct - pct.roundToDouble()).abs() < 0.05
                ? '${pct.round()}%'
                : '${pct.toStringAsFixed(1)}%';
            topStudent = '${studentNames[(m['studentId'] ?? '').toString()] ?? m['studentId']} ($pctStr)';
          }
          final pPct = (m['previousPercentage'] as num?)?.toDouble();
          if (pPct != null) {
            prevSumPct += pPct;
            prevCount++;
            if (prevExamName.isEmpty) {
              prevExamName = (m['previousExamName'] ?? '').toString();
            }
          }
        }
        final avgPct = exMarks.isNotEmpty ? (sumPct / exMarks.length) : 0.0;
        final prevAvgPct = prevCount > 0 ? (prevSumPct / prevCount) : null;
        final avgDelta = prevAvgPct != null ? double.parse((avgPct - prevAvgPct).toStringAsFixed(1)) : null;
        examStatsById[exId] = {'avg': avgPct};
        final passPct = exMarks.isNotEmpty ? '${(passCount * 100 / exMarks.length).toStringAsFixed(1)}%' : '0.0%';
        final isExamPublished = globalEnabled &&
            (mode == 'all'
                ? ex['reportCardPublished'] != false
                : (ex['reportCardPublished'] == true || pubIds.contains(exId)));

        return <String, dynamic>{
          'examId': exId,
          'reportCardPublished': isExamPublished,
          'class': '${ex['className'] ?? 'Class'} (${ex['examName'] ?? 'Exam'})',
          'students': exMarks.isNotEmpty ? exMarks.length : 0,
          'avgScore': '${avgPct.toStringAsFixed(1)}%',
          'prevAvg': prevAvgPct != null ? '${prevAvgPct.toStringAsFixed(1)}%' : null,
          'prevExam': prevExamName,
          'avgDelta': avgDelta,
          'passRate': passPct,
          'topper': exMarks.isNotEmpty ? topStudent : 'Pending Marks',
          'grade': topPct >= 90 ? 'A+' : (topPct >= 80 ? 'A' : 'B+'),
          'status': isExamPublished ? 'Published' : 'Hidden',
          'color': palette[entry.key % palette.length],
        };
      }).toList();

      setState(() {
        _reportCardsEnabled = globalEnabled;
        _reportCardMode = mode;
        _classResults = builtCards;
        if (totalPctCount > 0) {
          _schoolAvgLabel = '${(totalPctAll / totalPctCount).toStringAsFixed(1)}%';
          final withDelta = builtCards.where((c) => c['avgDelta'] != null).toList();
          if (withDelta.isNotEmpty) {
            final d = (withDelta.first['avgDelta'] as double);
            _schoolPrevCompareLabel = '${d >= 0 ? '+' : ''}${d.toStringAsFixed(1)}% vs Prev';
          }
        }
      });
    } catch (_) {}
  }

  Future<void> _toggleGlobalReportCardPublish() async {
    if (_publishBusy) return;
    final nextEnabled = !_reportCardsEnabled;
    setState(() => _publishBusy = true);
    try {
      if (widget.state.hasApiSession) {
        final res = await widget.state.adminService.publishReportCards(
          enabled: nextEnabled,
          mode: nextEnabled ? 'all' : _reportCardMode,
        );
        if (!mounted) return;
        await _loadLiveResults();
        if (!mounted) return;
        ScaffoldMessenger.of(context).showSnackBar(
          SnackBar(
            content: Text((res['message'] ?? (nextEnabled ? 'Report cards published to parents!' : 'Report cards hidden from parents.')).toString()),
            behavior: SnackBarBehavior.floating,
          ),
        );
      } else {
        setState(() {
          _reportCardsEnabled = nextEnabled;
          _classResults = _classResults.map((c) => {...c, 'status': nextEnabled ? 'Published' : 'Hidden', 'reportCardPublished': nextEnabled}).toList();
        });
      }
    } catch (e) {
      if (!mounted) return;
      ScaffoldMessenger.of(context).showSnackBar(
        SnackBar(content: Text('Could not update report card visibility: $e'), behavior: SnackBarBehavior.floating),
      );
    } finally {
      if (mounted) setState(() => _publishBusy = false);
    }
  }

  Future<void> _toggleExamPublish(Map<String, dynamic> cr) async {
    if (_publishBusy) return;
    final examId = (cr['examId'] ?? '').toString();
    if (examId.isEmpty) {
      await _toggleGlobalReportCardPublish();
      return;
    }
    final currentlyPublished = cr['reportCardPublished'] == true;
    setState(() => _publishBusy = true);
    try {
      if (widget.state.hasApiSession) {
        final res = await widget.state.adminService.publishReportCards(
          examId: examId,
          examPublished: !currentlyPublished,
        );
        if (!mounted) return;
        await _loadLiveResults();
        if (!mounted) return;
        ScaffoldMessenger.of(context).showSnackBar(
          SnackBar(
            content: Text((res['message'] ?? (!currentlyPublished ? 'Exam report card published!' : 'Exam report card hidden.')).toString()),
            behavior: SnackBarBehavior.floating,
          ),
        );
      }
    } catch (e) {
      if (!mounted) return;
      ScaffoldMessenger.of(context).showSnackBar(
        SnackBar(content: Text('Could not toggle exam publish status: $e'), behavior: SnackBarBehavior.floating),
      );
    } finally {
      if (mounted) setState(() => _publishBusy = false);
    }
  }

  Widget _buildParentPublishBanner() {
    return Container(
      margin: EdgeInsets.only(bottom: 14.h),
      padding: EdgeInsets.symmetric(horizontal: 14.w, vertical: 12.h),
      decoration: BoxDecoration(
        color: _reportCardsEnabled ? const Color(0xFFECFDF5) : const Color(0xFFFFFBEB),
        borderRadius: BorderRadius.circular(16.r),
        border: Border.all(
          color: _reportCardsEnabled ? const Color(0xFFA7F3D0) : const Color(0xFFFDE68A),
        ),
      ),
      child: Row(
        children: [
          Container(
            padding: EdgeInsets.all(8.w),
            decoration: BoxDecoration(
              color: _reportCardsEnabled ? const Color(0xFF059669) : const Color(0xFFD97706),
              borderRadius: BorderRadius.circular(12.r),
            ),
            child: Icon(
              _reportCardsEnabled ? Icons.lock_open_rounded : Icons.lock_outline_rounded,
              color: Colors.white,
              size: 18.sp,
            ),
          ),
          SizedBox(width: 10.w),
          Expanded(
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                Text(
                  _reportCardsEnabled ? 'Parent Report Cards Enabled' : 'Report Cards Hidden from Parents',
                  style: GoogleFonts.inter(fontSize: 12.5.sp, fontWeight: FontWeight.w800, color: const Color(0xFF0F172A)),
                ),
                Text(
                  _reportCardsEnabled
                      ? 'Parents & students can view published exam results.'
                      : 'Toggle on to allow parents to view report cards.',
                  style: GoogleFonts.inter(fontSize: 10.5.sp, color: const Color(0xFF475569)),
                ),
              ],
            ),
          ),
          Switch.adaptive(
            value: _reportCardsEnabled,
            activeTrackColor: const Color(0xFF059669),
            onChanged: _publishBusy ? null : (_) => _toggleGlobalReportCardPublish(),
          ),
        ],
      ),
    );
  }

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      backgroundColor: const Color(0xFFF8FAFC),
      body: SafeArea(
        top: false,
        child: Column(
          children: [
            _buildHeader(context),
            _buildTermSelector(),
            Expanded(
              child: SingleChildScrollView(
                physics: const BouncingScrollPhysics(),
                padding: EdgeInsets.symmetric(horizontal: 16.w, vertical: 14.h),
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    _buildParentPublishBanner(),
                    _buildMetricsOverview(),
                    SizedBox(height: 16.h),
                    Row(
                      mainAxisAlignment: MainAxisAlignment.spaceBetween,
                      children: [
                        Flexible(
                          child: Text(
                            'Class-Wise Performance',
                            style: GoogleFonts.inter(fontSize: 15.sp, fontWeight: FontWeight.w800, color: const Color(0xFF0F172A)),
                          ),
                        ),
                        ElevatedButton.icon(
                          style: ElevatedButton.styleFrom(
                            backgroundColor: const Color(0xFF1D4ED8),
                            foregroundColor: Colors.white,
                            padding: EdgeInsets.symmetric(horizontal: 10.w, vertical: 5.h),
                            elevation: 0,
                            shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(10.r)),
                          ),
                          onPressed: () {
                            ScaffoldMessenger.of(context).showSnackBar(
                              const SnackBar(content: Text('Cumulative Rank Lists Exported!'), behavior: SnackBarBehavior.floating),
                            );
                          },
                          icon: Icon(Icons.download_rounded, size: 15.sp),
                          label: Text('Export Ranks', style: GoogleFonts.inter(fontSize: 11.sp, fontWeight: FontWeight.w700)),
                        ),
                      ],
                    ),
                    SizedBox(height: 12.h),
                    ..._classResults.map((cr) => _buildResultCard(cr)),
                    SizedBox(height: 24.h),
                  ],
                ),
              ),
            ),
          ],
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
                  'Results & Evaluation',
                  style: GoogleFonts.inter(fontSize: 18.sp, fontWeight: FontWeight.w800, color: Colors.white),
                ),
                Text(
                  'Academic Assessment, Ranks & Marksheets',
                  style: GoogleFonts.inter(fontSize: 11.5.sp, color: Colors.white.withValues(alpha: 0.85)),
                ),
              ],
            ),
          ),
          IconButton(
            onPressed: _publishBusy ? null : _toggleGlobalReportCardPublish,
            tooltip: _reportCardsEnabled ? 'Hide Report Cards from Parents' : 'Publish Report Cards to Parents',
            icon: Container(
              padding: const EdgeInsets.all(7),
              decoration: BoxDecoration(
                color: _reportCardsEnabled
                    ? const Color(0xFF10B981).withValues(alpha: 0.9)
                    : Colors.white.withValues(alpha: 0.18),
                shape: BoxShape.circle,
              ),
              child: Icon(
                _reportCardsEnabled ? Icons.lock_open_rounded : Icons.publish_rounded,
                color: Colors.white,
                size: 20,
              ),
            ),
          ),
        ],
      ),
    );
  }

  Widget _buildTermSelector() {
    final terms = ['Term 1 (2026)', 'Mid-Term', 'Unit Tests'];
    return Container(
      margin: EdgeInsets.symmetric(horizontal: 16.w, vertical: 12.h),
      padding: EdgeInsets.all(4.w),
      decoration: BoxDecoration(
        color: Colors.white,
        borderRadius: BorderRadius.circular(16.r),
        border: Border.all(color: const Color(0xFFE2E8F0)),
      ),
      child: Row(
        children: List.generate(terms.length, (idx) {
          final isSelected = _selectedTerm == idx;
          return Expanded(
            child: GestureDetector(
              onTap: () {
                HapticFeedback.selectionClick();
                setState(() => _selectedTerm = idx);
              },
              child: AnimatedContainer(
                duration: const Duration(milliseconds: 200),
                padding: EdgeInsets.symmetric(vertical: 8.h),
                decoration: BoxDecoration(
                  color: isSelected ? const Color(0xFF1D4ED8) : Colors.transparent,
                  borderRadius: BorderRadius.circular(12.r),
                ),
                child: Center(
                  child: Text(
                    terms[idx],
                    style: GoogleFonts.inter(
                      fontSize: 11.5.sp,
                      fontWeight: isSelected ? FontWeight.w800 : FontWeight.w600,
                      color: isSelected ? Colors.white : const Color(0xFF64748B),
                    ),
                  ),
                ),
              ),
            ),
          );
        }),
      ),
    );
  }

  Widget _buildMetricsOverview() {
    return Row(
      children: [
        Expanded(child: _metricCard('School Pass', '98.4%', Icons.verified_rounded, const Color(0xFF059669))),
        SizedBox(width: 8.w),
        Expanded(child: _metricCard('Avg Score %', _schoolAvgLabel, Icons.trending_up_rounded, const Color(0xFF1D4ED8))),
        SizedBox(width: 8.w),
        Expanded(child: _metricCard('Vs Prev Exam', _schoolPrevCompareLabel, Icons.compare_arrows_rounded, const Color(0xFF7C3AED))),
        SizedBox(width: 8.w),
        Expanded(child: _metricCard('Classes', '${_classResults.length}', Icons.workspace_premium_rounded, const Color(0xFFD97706))),
      ],
    );
  }

  Widget _metricCard(String title, String value, IconData icon, Color color) {
    return Container(
      padding: EdgeInsets.symmetric(horizontal: 8.w, vertical: 10.h),
      decoration: BoxDecoration(
        color: Colors.white,
        borderRadius: BorderRadius.circular(14.r),
        border: Border.all(color: const Color(0xFFE2E8F0)),
      ),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          Icon(icon, color: color, size: 18.sp),
          SizedBox(height: 6.h),
          FittedBox(
            fit: BoxFit.scaleDown,
            child: Text(
              value,
              style: GoogleFonts.inter(fontSize: 15.sp, fontWeight: FontWeight.w900, color: const Color(0xFF0F172A)),
            ),
          ),
          Text(
            title,
            maxLines: 1,
            overflow: TextOverflow.ellipsis,
            style: GoogleFonts.inter(fontSize: 9.5.sp, color: const Color(0xFF64748B), fontWeight: FontWeight.w600),
          ),
        ],
      ),
    );
  }

  Widget _buildResultCard(Map<String, dynamic> cr) {
    final color = cr['color'] as Color;
    final isPublished = cr['status'] == 'Published';

    return Container(
      margin: EdgeInsets.only(bottom: 12.h),
      padding: EdgeInsets.all(14.w),
      decoration: BoxDecoration(
        color: Colors.white,
        borderRadius: BorderRadius.circular(18.r),
        border: Border.all(color: const Color(0xFFE2E8F0)),
        boxShadow: [
          BoxShadow(
            color: const Color(0xFF0F172A).withValues(alpha: 0.03),
            blurRadius: 8,
            offset: const Offset(0, 2),
          ),
        ],
      ),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          Row(
            mainAxisAlignment: MainAxisAlignment.spaceBetween,
            children: [
              Expanded(
                child: Row(
                  children: [
                    Flexible(
                      child: Container(
                        padding: EdgeInsets.symmetric(horizontal: 8.w, vertical: 3.h),
                        decoration: BoxDecoration(color: color.withValues(alpha: 0.12), borderRadius: BorderRadius.circular(8.r)),
                        child: Text(
                          cr['class'],
                          maxLines: 1,
                          overflow: TextOverflow.ellipsis,
                          style: GoogleFonts.inter(fontSize: 12.sp, fontWeight: FontWeight.w800, color: color),
                        ),
                      ),
                    ),
                    SizedBox(width: 8.w),
                    Text('${cr['students']} Students', style: GoogleFonts.inter(fontSize: 11.5.sp, color: const Color(0xFF64748B))),
                  ],
                ),
              ),
              SizedBox(width: 8.w),
              Container(
                padding: EdgeInsets.symmetric(horizontal: 8.w, vertical: 3.h),
                decoration: BoxDecoration(
                  color: isPublished ? const Color(0xFFDCFCE7) : const Color(0xFFFEF3C7),
                  borderRadius: BorderRadius.circular(8.r),
                ),
                child: Text(
                  cr['status'],
                  style: GoogleFonts.inter(
                    fontSize: 10.sp,
                    fontWeight: FontWeight.w800,
                    color: isPublished ? const Color(0xFF15803D) : const Color(0xFFB45309),
                  ),
                ),
              ),
            ],
          ),
          SizedBox(height: 10.h),
          Container(
            padding: EdgeInsets.all(10.w),
            decoration: BoxDecoration(color: const Color(0xFFF8FAFC), borderRadius: BorderRadius.circular(10.r)),
            child: Column(
              children: [
                Row(
                  mainAxisAlignment: MainAxisAlignment.spaceBetween,
                  children: [
                    Column(
                      crossAxisAlignment: CrossAxisAlignment.start,
                      children: [
                        Text('Avg % / Pass Rate', style: GoogleFonts.inter(fontSize: 10.sp, color: const Color(0xFF64748B))),
                        Text(
                          '${cr['avgScore'] ?? cr['passRate']}  •  ${cr['passRate']} Pass',
                          style: GoogleFonts.inter(fontSize: 13.5.sp, fontWeight: FontWeight.w900, color: const Color(0xFF059669)),
                        ),
                      ],
                    ),
                    SizedBox(width: 8.w),
                    Expanded(
                      child: Column(
                        crossAxisAlignment: CrossAxisAlignment.end,
                        children: [
                          Text('Class Topper', style: GoogleFonts.inter(fontSize: 10.sp, color: const Color(0xFF64748B))),
                          Text(
                            cr['topper'],
                            maxLines: 1,
                            overflow: TextOverflow.ellipsis,
                            style: GoogleFonts.inter(fontSize: 12.sp, fontWeight: FontWeight.w800, color: const Color(0xFF1D4ED8)),
                          ),
                        ],
                      ),
                    ),
                  ],
                ),
                if (cr['prevAvg'] != null) ...[
                  SizedBox(height: 6.h),
                  Row(
                    children: [
                      const Icon(Icons.history_rounded, size: 13, color: Color(0xFF64748B)),
                      SizedBox(width: 4.w),
                      Expanded(
                        child: Text(
                          'Prev${(cr['prevExam'] ?? '').toString().isNotEmpty ? ' (${cr['prevExam']})' : ''}: ${cr['prevAvg']}',
                          maxLines: 1,
                          overflow: TextOverflow.ellipsis,
                          style: GoogleFonts.inter(fontSize: 10.5.sp, color: const Color(0xFF475569), fontWeight: FontWeight.w600),
                        ),
                      ),
                      if (cr['avgDelta'] != null)
                        Builder(builder: (_) {
                          final d = cr['avgDelta'] as double;
                          return Container(
                            padding: EdgeInsets.symmetric(horizontal: 6.w, vertical: 1.5.h),
                            decoration: BoxDecoration(
                              color: d >= 0 ? const Color(0xFFDCFCE7) : const Color(0xFFFEE2E2),
                              borderRadius: BorderRadius.circular(6.r),
                            ),
                            child: Text(
                              '${d >= 0 ? '+' : ''}${d.toStringAsFixed(1)}%',
                              style: GoogleFonts.inter(
                                fontSize: 10.sp,
                                fontWeight: FontWeight.w800,
                                color: d >= 0 ? const Color(0xFF15803D) : const Color(0xFFB91C1C),
                              ),
                            ),
                          );
                        }),
                    ],
                  ),
                ],
              ],
            ),
          ),
          SizedBox(height: 10.h),
          Row(
            mainAxisAlignment: MainAxisAlignment.end,
            children: [
              OutlinedButton.icon(
                style: OutlinedButton.styleFrom(
                  padding: EdgeInsets.symmetric(horizontal: 10.w, vertical: 5.h),
                  shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(8.r)),
                  side: BorderSide(
                    color: isPublished ? const Color(0xFF059669) : const Color(0xFFD97706),
                  ),
                ),
                onPressed: _publishBusy ? null : () => _toggleExamPublish(cr),
                icon: Icon(
                  isPublished ? Icons.lock_open_rounded : Icons.publish_rounded,
                  size: 14.sp,
                  color: isPublished ? const Color(0xFF059669) : const Color(0xFFD97706),
                ),
                label: Text(
                  isPublished ? 'Published' : 'Publish',
                  style: GoogleFonts.inter(
                    fontSize: 11.sp,
                    fontWeight: FontWeight.w700,
                    color: isPublished ? const Color(0xFF059669) : const Color(0xFFD97706),
                  ),
                ),
              ),
              SizedBox(width: 8.w),
              ElevatedButton.icon(
                style: ElevatedButton.styleFrom(
                  backgroundColor: const Color(0xFF1D4ED8),
                  foregroundColor: Colors.white,
                  padding: EdgeInsets.symmetric(horizontal: 12.w, vertical: 5.h),
                  elevation: 0,
                  shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(8.r)),
                ),
                onPressed: () {
                  ScaffoldMessenger.of(context).showSnackBar(
                    SnackBar(content: Text('Marksheet batch generated for ${cr['class']}'), behavior: SnackBarBehavior.floating),
                  );
                },
                icon: Icon(Icons.receipt_outlined, size: 14.sp),
                label: Text('Marksheets', style: GoogleFonts.inter(fontSize: 11.sp, fontWeight: FontWeight.w800)),
              ),
            ],
          ),
        ],
      ),
    );
  }
}

