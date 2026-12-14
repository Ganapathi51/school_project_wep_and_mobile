import 'package:flutter/material.dart';
import 'package:flutter_animate/flutter_animate.dart';
import 'package:jhschool/state/app_state.dart';

class AdminQrAttendanceScreen extends StatefulWidget {
  final AppState? state;

  const AdminQrAttendanceScreen({super.key, this.state});

  @override
  State<AdminQrAttendanceScreen> createState() => _AdminQrAttendanceScreenState();
}

class _AdminQrAttendanceScreenState extends State<AdminQrAttendanceScreen> with SingleTickerProviderStateMixin {
  late AnimationController _scannerAnimCtrl;
  final TextEditingController _inputCtrl = TextEditingController();
  String _entryMode = 'Auto'; // Auto | QR Code | Roll Number
  bool _isScanning = false;
  int _scanCursor = 0;
  List<Map<String, dynamic>> _students = const [];
  final List<Map<String, String>> _logs = [
    {'name': 'THALHA', 'class': 'UKG, ZAHRA', 'time': '08:14:22 AM', 'status': 'Present (On Time)'},
    {'name': 'FAZULLAH', 'class': 'UKG, ZAHRA', 'time': '08:18:05 AM', 'status': 'Present (On Time)'},
    {'name': 'AALIYAH MARIYAM', 'class': 'UKG, ZAHRA', 'time': '08:21:40 AM', 'status': 'Present (On Time)'},
  ];

  @override
  void initState() {
    super.initState();
    _scannerAnimCtrl = AnimationController(
      vsync: this,
      duration: const Duration(milliseconds: 1500),
    )..repeat(reverse: true);
    _loadLiveQrData();
  }

  String get _todayIso {
    final now = DateTime.now();
    return '${now.year}-${now.month.toString().padLeft(2, '0')}-${now.day.toString().padLeft(2, '0')}';
  }

  Future<void> _loadLiveQrData() async {
    final state = widget.state;
    if (state == null || !state.hasApiSession) return;
    try {
      final boot = await state.adminService.fetchQrBootstrap();
      final recs = await state.adminService.fetchQrRecords(type: 'school', date: _todayIso);
      if (!mounted) return;
      setState(() {
        _students = ((boot['students'] as List?) ?? const [])
            .whereType<Map<String, dynamic>>()
            .toList();
        if (recs.isNotEmpty) {
          _logs
            ..clear()
            ..addAll(recs.map((r) => {
                  'name': (r['name'] ?? r['studentName'] ?? r['personId'] ?? 'Student').toString().toUpperCase(),
                  'class': '${r['class'] ?? r['className'] ?? 'Class'} ${r['section'] ?? ''}'.trim(),
                  'time': (r['scanTime'] ?? '--:--').toString(),
                  'status': (r['status'] ?? 'Present').toString(),
                }));
        }
      });
    } catch (_) {
      // Keep fallback state if offline/error.
    }
  }

  @override
  void dispose() {
    _scannerAnimCtrl.dispose();
    _inputCtrl.dispose();
    super.dispose();
  }

  Future<void> _submitQuickEntry() async {
    final token = _inputCtrl.text.trim();
    if (token.isEmpty) {
      ScaffoldMessenger.of(context).showSnackBar(
        const SnackBar(content: Text('Enter a student Roll Number or scan QR Code.')),
      );
      return;
    }
    setState(() => _isScanning = true);
    final messenger = ScaffoldMessenger.of(context);
    final state = widget.state;
    if (state != null && state.hasApiSession) {
      try {
        final res = await state.adminService.scanQr(
          type: 'school',
          date: _todayIso,
          branchId: state.activeBranchId,
          identifier: _entryMode == 'Auto' ? token : null,
          rollNo: _entryMode == 'Roll Number' ? token : null,
          qrCode: _entryMode == 'QR Code' ? token : null,
          attendanceMode: _entryMode == 'Auto' ? null : _entryMode,
        );
        final rec = (res['record'] as Map<String, dynamic>?) ?? const {};
        if (!mounted) return;
        setState(() {
          _isScanning = false;
          _inputCtrl.clear();
          _logs.insert(0, {
            'name': (rec['name'] ?? token).toString().toUpperCase(),
            'class': '${rec['className'] ?? rec['class'] ?? ''} ${rec['section'] ?? ''}${rec['rollNo'] != null && rec['rollNo'].toString().isNotEmpty ? ' • Roll ${rec['rollNo']}' : ''}'.trim(),
            'time': (rec['scanTime'] ?? '').toString(),
            'status': '${rec['status'] ?? 'Present'} (${rec['attendanceMode'] ?? _entryMode})',
          });
        });
        messenger.showSnackBar(
          SnackBar(content: Text('Marked ${rec['name'] ?? token} via ${rec['attendanceMode'] ?? _entryMode}')),
        );
        return;
      } catch (e) {
        if (!mounted) return;
        setState(() => _isScanning = false);
        messenger.showSnackBar(
          SnackBar(content: Text(e.toString().replaceFirst(RegExp(r'^ApiException\(\d+\):\s*'), ''))),
        );
        return;
      }
    }

    // Fallback demo / offline local match
    final lower = token.toLowerCase();
    final matched = _students.where((s) {
      final roll = (s['rollNo'] ?? '').toString().toLowerCase();
      final qr = (s['qrCode'] ?? 'STU-${s['admissionNo'] ?? s['id'] ?? ''}').toString().toLowerCase();
      return roll == lower || qr == lower;
    }).toList();
    setState(() {
      _isScanning = false;
      _inputCtrl.clear();
      _logs.insert(0, {
        'name': matched.isNotEmpty ? (matched.first['name'] ?? token).toString().toUpperCase() : 'ROLL / QR: $token',
        'class': _entryMode,
        'time': TimeOfDay.now().format(context),
        'status': 'Present ($_entryMode)',
      });
    });
  }

  Future<void> _simulateScan() async {
    setState(() => _isScanning = true);
    final state = widget.state;
    if (state != null && state.hasApiSession) {
      try {
        final target = _students.isNotEmpty
            ? _students[_scanCursor % _students.length]
            : <String, dynamic>{'id': 'JH-2026-001', 'name': 'Student', 'class': 'Standard I', 'section': 'A', 'branchId': '1'};
        _scanCursor++;
        final personId = (target['id'] ?? target['admissionNo'] ?? 'JH-2026-001').toString();
        final res = await state.adminService.scanQr(
          type: 'school',
          date: _todayIso,
          personId: personId,
          branchId: (target['branchId'] ?? state.activeBranchId).toString(),
          payload: {
            'name': target['name'] ?? 'Student',
            'class': target['class'] ?? target['className'] ?? 'Standard I',
            'section': target['section'] ?? 'A',
          },
        );
        final rec = (res['record'] as Map<String, dynamic>?) ?? const {};
        if (!mounted) return;
        setState(() {
          _isScanning = false;
          _logs.insert(0, {
            'name': (rec['name'] ?? target['name'] ?? personId).toString().toUpperCase(),
            'class': '${rec['class'] ?? target['class'] ?? ''} ${rec['section'] ?? ''}'.trim(),
            'time': (rec['scanTime'] ?? TimeOfDay.now().format(context)).toString(),
            'status': (rec['status'] ?? 'Present').toString(),
          });
        });
        return;
      } catch (_) {
        if (mounted) {
          setState(() => _isScanning = false);
        }
        return;
      }
    }

    Future.delayed(const Duration(milliseconds: 900), () {
      if (mounted) {
        setState(() {
          _isScanning = false;
          _logs.insert(0, {
            'name': 'MOHAMED BILAL',
            'class': 'UKG, MARYAM',
            'time': TimeOfDay.now().format(context),
            'status': 'Present (Verified)',
          });
        });
      }
    });
  }

  @override
  Widget build(BuildContext context) {
    return SingleChildScrollView(
      padding: const EdgeInsets.all(16),
      child: Column(
        children: [
          // Animated QR Viewfinder Box
          Container(
            width: double.infinity,
            padding: const EdgeInsets.all(26),
            decoration: BoxDecoration(
              color: Colors.white,
              borderRadius: BorderRadius.circular(28),
              border: Border.all(color: const Color(0xFFE2E8F0)),
              boxShadow: [
                BoxShadow(
                  color: const Color(0xFF0F172A).withValues(alpha: 0.05),
                  blurRadius: 18,
                  offset: const Offset(0, 6),
                ),
              ],
            ),
            child: Column(
              children: [
                // Scanner Frame with Animated Laser Line
                Container(
                  width: 200,
                  height: 200,
                  decoration: BoxDecoration(
                    color: const Color(0xFFF0FDF4),
                    borderRadius: BorderRadius.circular(26),
                    border: Border.all(color: const Color(0xFF10B981), width: 3),
                  ),
                  child: ClipRRect(
                    borderRadius: BorderRadius.circular(22),
                    child: Stack(
                      alignment: Alignment.center,
                      children: [
                        const Icon(Icons.qr_code_2_rounded, size: 120, color: Color(0xFF059669)),
                        // Animated Scanning Line
                        AnimatedBuilder(
                          animation: _scannerAnimCtrl,
                          builder: (context, child) {
                            return Positioned(
                              top: _scannerAnimCtrl.value * 180,
                              left: 10,
                              right: 10,
                              child: Container(
                                height: 3,
                                decoration: BoxDecoration(
                                  gradient: const LinearGradient(
                                    colors: [Colors.transparent, Color(0xFF10B981), Color(0xFF34D399), Colors.transparent],
                                  ),
                                  boxShadow: [
                                    BoxShadow(
                                      color: const Color(0xFF10B981).withValues(alpha: 0.8),
                                      blurRadius: 8,
                                      spreadRadius: 2,
                                    ),
                                  ],
                                ),
                              ),
                            );
                          },
                        ),
                      ],
                    ),
                  ),
                ),
                const SizedBox(height: 18),
                Wrap(
                  spacing: 8,
                  children: ['Auto', 'QR Code', 'Roll Number'].map((mode) {
                    return ChoiceChip(
                      label: Text(mode, style: const TextStyle(fontSize: 11, fontWeight: FontWeight.bold)),
                      selected: _entryMode == mode,
                      onSelected: (_) => setState(() => _entryMode = mode),
                    );
                  }).toList(),
                ),
                const SizedBox(height: 10),
                Row(
                  children: [
                    Expanded(
                      child: TextField(
                        controller: _inputCtrl,
                        onSubmitted: (_) => _submitQuickEntry(),
                        decoration: InputDecoration(
                          hintText: _entryMode == 'Roll Number'
                              ? 'Enter Roll No (e.g. 01, 14)...'
                              : 'Scan QR Code (STU-...) or Roll No...',
                          border: OutlineInputBorder(borderRadius: BorderRadius.circular(14)),
                          contentPadding: const EdgeInsets.symmetric(horizontal: 12, vertical: 10),
                        ),
                      ),
                    ),
                    const SizedBox(width: 8),
                    ElevatedButton(
                      onPressed: _isScanning ? null : _submitQuickEntry,
                      style: ElevatedButton.styleFrom(
                        backgroundColor: const Color(0xFF0F3A78),
                        foregroundColor: Colors.white,
                        padding: const EdgeInsets.symmetric(horizontal: 14, vertical: 13),
                        shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(14)),
                      ),
                      child: const Text('Mark'),
                    ),
                  ],
                ),
                const SizedBox(height: 14),
                // Simulate Scan Action Button
                ElevatedButton.icon(
                  onPressed: _isScanning ? null : _simulateScan,
                  icon: _isScanning
                      ? const SizedBox(width: 18, height: 18, child: CircularProgressIndicator(color: Colors.white, strokeWidth: 2))
                      : const Icon(Icons.qr_code_scanner_rounded, size: 20),
                  label: Text(_isScanning ? 'Verifying Card...' : 'SIMULATE QR SCAN'),
                  style: ElevatedButton.styleFrom(
                    backgroundColor: const Color(0xFF10B981),
                    foregroundColor: Colors.white,
                    padding: const EdgeInsets.symmetric(horizontal: 28, vertical: 15),
                    shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(18)),
                    elevation: 3,
                  ),
                ).animate().shimmer(duration: 2500.ms, color: Colors.white.withValues(alpha: 0.3)),
              ],
            ),
          ).animate().fadeIn(duration: 400.ms).slideY(begin: 0.1, end: 0),
          const SizedBox(height: 22),
          // Live Attendance Real-Time Logs
          Container(
            padding: const EdgeInsets.all(20),
            decoration: BoxDecoration(
              color: Colors.white,
              borderRadius: BorderRadius.circular(26),
              border: Border.all(color: const Color(0xFFE2E8F0)),
            ),
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                Row(
                  mainAxisAlignment: MainAxisAlignment.spaceBetween,
                  children: [
                    const Expanded(
                      child: Text(
                        'REAL-TIME SCAN LOGS',
                        maxLines: 1,
                        overflow: TextOverflow.ellipsis,
                        style: TextStyle(
                          fontSize: 13,
                          fontWeight: FontWeight.w900,
                          color: Color(0xFF1E293B),
                          letterSpacing: 0.8,
                        ),
                      ),
                    ),
                    const SizedBox(width: 8),
                    Container(
                      padding: const EdgeInsets.symmetric(horizontal: 8, vertical: 3),
                      decoration: BoxDecoration(
                        color: const Color(0xFF10B981).withValues(alpha: 0.12),
                        borderRadius: BorderRadius.circular(10),
                      ),
                      child: const Row(
                        children: [
                          Icon(Icons.circle, size: 8, color: Color(0xFF10B981)),
                          SizedBox(width: 4),
                          Text('Live Terminal', style: TextStyle(color: Color(0xFF059669), fontWeight: FontWeight.bold, fontSize: 10)),
                        ],
                      ),
                    ),
                  ],
                ),
                const SizedBox(height: 16),
                ListView.separated(
                  shrinkWrap: true,
                  physics: const NeverScrollableScrollPhysics(),
                  itemCount: _logs.length,
                  separatorBuilder: (ctx, idx) => const Divider(height: 18, color: Color(0xFFF1F5F9)),
                  itemBuilder: (context, index) {
                    final item = _logs[index];
                    return Row(
                      children: [
                        Container(
                          padding: const EdgeInsets.all(8),
                          decoration: BoxDecoration(
                            color: const Color(0xFF10B981).withValues(alpha: 0.12),
                            shape: BoxShape.circle,
                          ),
                          child: const Icon(Icons.check_circle_rounded, color: Color(0xFF059669), size: 20),
                        ),
                        const SizedBox(width: 14),
                        Expanded(
                          child: Column(
                            crossAxisAlignment: CrossAxisAlignment.start,
                            children: [
                              Text(item['name']!, style: const TextStyle(fontWeight: FontWeight.w900, fontSize: 14, color: Color(0xFF0F172A))),
                              Text(item['class']!, style: const TextStyle(fontSize: 11, color: Color(0xFF64748B), fontWeight: FontWeight.w500)),
                            ],
                          ),
                        ),
                        Container(
                          padding: const EdgeInsets.symmetric(horizontal: 8, vertical: 3),
                          decoration: BoxDecoration(
                            color: const Color(0xFF1565C0).withValues(alpha: 0.08),
                            borderRadius: BorderRadius.circular(8),
                          ),
                          child: Text(
                            item['time']!,
                            style: const TextStyle(fontSize: 11, fontWeight: FontWeight.w800, color: Color(0xFF1565C0)),
                          ),
                        ),
                      ],
                    ).animate().fadeIn(duration: 350.ms).slideX(begin: 0.08, end: 0);
                  },
                ),
              ],
            ),
          ),
        ],
      ),
    );
  }
}
