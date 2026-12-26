import 'package:flutter/material.dart';
import 'package:flutter_animate/flutter_animate.dart';
import 'package:jhschool/state/app_state.dart';
import 'package:jhschool/widgets/qr_barcode_widgets.dart';

class AdminQrAttendanceScreen extends StatefulWidget {
  final AppState? state;

  const AdminQrAttendanceScreen({super.key, this.state});

  @override
  State<AdminQrAttendanceScreen> createState() =>
      _AdminQrAttendanceScreenState();
}

class _AdminQrAttendanceScreenState extends State<AdminQrAttendanceScreen>
    with SingleTickerProviderStateMixin {
  late AnimationController _scannerAnimCtrl;
  final TextEditingController _inputCtrl = TextEditingController();

  String _attendanceChannel = 'school'; // 'school' (QR) | 'vanbus' (Barcode)
  String _vanAttendanceType = 'Pickup'; // 'Pickup' | 'Drop'
  String _entryMode = 'Auto'; // Auto | QR Code / Barcode | Roll Number
  bool _isScanning = false;
  int _scanCursor = 0;

  List<Map<String, dynamic>> _students = const [];
  List<Map<String, dynamic>> _allocations = const [];
  final List<Map<String, String>> _logs = [
    {
      'name': 'THALHA',
      'class': 'UKG, ZAHRA',
      'time': '08:14:22 AM',
      'status': 'Present (QR Code)',
      'channel': 'school',
    },
    {
      'name': 'FAZULLAH',
      'class': 'UKG, ZAHRA',
      'time': '08:18:05 AM',
      'status': 'Present (QR Code)',
      'channel': 'school',
    },
    {
      'name': 'AALIYAH MARIYAM',
      'class': 'UKG, ZAHRA',
      'time': '08:21:40 AM',
      'status': 'Boarded (Barcode)',
      'channel': 'vanbus',
    },
  ];

  bool get _isVanMode => _attendanceChannel == 'vanbus';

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
      final recs = await state.adminService.fetchQrRecords(
        type: _attendanceChannel,
        date: _todayIso,
      );
      if (!mounted) return;
      setState(() {
        _students = ((boot['students'] as List?) ?? const [])
            .whereType<Map<String, dynamic>>()
            .toList();
        _allocations = ((boot['studentAllocations'] as List?) ?? const [])
            .whereType<Map<String, dynamic>>()
            .toList();
        if (recs.isNotEmpty) {
          _logs
            ..clear()
            ..addAll(
              recs.map((r) {
                final attType = (r['attendanceType'] ?? '').toString();
                final mode = (r['attendanceMode'] ??
                        (_isVanMode ? 'Barcode' : 'QR Code'))
                    .toString();
                return {
                  'name':
                      (r['name'] ?? r['studentName'] ?? r['personId'] ?? 'Student')
                          .toString()
                          .toUpperCase(),
                  'class':
                      '${r['className'] ?? r['class'] ?? 'Class'} ${r['section'] ?? ''}${attType.isNotEmpty ? ' • $attType' : ''}'
                          .trim(),
                  'time': (r['scanTime'] ?? '--:--').toString(),
                  'status': '${r['status'] ?? 'Present'} ($mode)',
                  'channel': _attendanceChannel,
                };
              }),
            );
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

  void _switchChannel(String channel) {
    if (_attendanceChannel == channel) return;
    setState(() {
      _attendanceChannel = channel;
      _entryMode = 'Auto';
      _inputCtrl.clear();
    });
    _loadLiveQrData();
  }

  Future<void> _submitQuickEntry() async {
    final token = _inputCtrl.text.trim();
    if (token.isEmpty) {
      ScaffoldMessenger.of(context).showSnackBar(
        SnackBar(
          content: Text(
            _isVanMode
                ? 'Enter a Van Barcode (VAN-...), Admission No, or Roll No.'
                : 'Enter a student Roll Number or scan QR Code (STU-...).',
          ),
        ),
      );
      return;
    }
    setState(() => _isScanning = true);
    final messenger = ScaffoldMessenger.of(context);
    final state = widget.state;
    if (state != null && state.hasApiSession) {
      try {
        final vanStatus =
            _vanAttendanceType == 'Drop' ? 'Dropped' : 'Boarded';
        final res = await state.adminService.scanQr(
          type: _attendanceChannel,
          date: _todayIso,
          branchId: state.activeBranchId,
          identifier: _entryMode == 'Auto' ? token : null,
          rollNo: _entryMode == 'Roll Number' ? token : null,
          qrCode: (!_isVanMode && _entryMode == 'QR Code') ? token : null,
          barcode: (_isVanMode && _entryMode == 'Barcode') ? token : null,
          attendanceType: _isVanMode ? _vanAttendanceType : null,
          status: _isVanMode ? vanStatus : null,
          attendanceMode: _entryMode == 'Auto' ? null : _entryMode,
        );
        final rec = (res['record'] as Map<String, dynamic>?) ?? const {};
        final reqApproval = res['requiresApproval'] == true;
        if (!mounted) return;
        final modeLabel =
            (rec['attendanceMode'] ?? (_isVanMode ? 'Barcode' : 'QR Code'))
                .toString();
        setState(() {
          _isScanning = false;
          _inputCtrl.clear();
          _logs.insert(0, {
            'name': (rec['name'] ?? token).toString().toUpperCase(),
            'class':
                '${rec['className'] ?? rec['class'] ?? ''} ${rec['section'] ?? ''}${_isVanMode ? ' • $_vanAttendanceType' : ''}${rec['rollNo'] != null && rec['rollNo'].toString().isNotEmpty ? ' • Roll ${rec['rollNo']}' : ''}'
                    .trim(),
            'time': (rec['scanTime'] ?? '').toString(),
            'status': reqApproval
                ? 'Pending Principal Approval ($modeLabel)'
                : '${rec['status'] ?? 'Present'} ($modeLabel)',
            'channel': _attendanceChannel,
          });
        });
        messenger.showSnackBar(
          SnackBar(
            backgroundColor: reqApproval ? const Color(0xFFD97706) : null,
            content: Text(
              reqApproval
                  ? (res['message'] ?? 'Entry window closed. Submitted for Principal approval.').toString()
                  : '${rec['name'] ?? token} marked ${rec['status'] ?? 'Present'} via $modeLabel',
            ),
          ),
        );
        return;
      } catch (e) {
        if (!mounted) return;
        setState(() => _isScanning = false);
        messenger.showSnackBar(
          SnackBar(
            backgroundColor: const Color(0xFFB91C1C),
            content: Text(
              e.toString().replaceFirst(RegExp(r'^ApiException\(\d+\):\s*'), ''),
            ),
          ),
        );
        return;
      }
    }

    // Fallback demo / offline local match
    final lower = token.toLowerCase();
    final matched = _students.where((s) {
      final roll = (s['rollNo'] ?? '').toString().toLowerCase();
      final adm = (s['admissionNo'] ?? s['id'] ?? '').toString().toLowerCase();
      final qr = (s['qrCode'] ?? 'STU-$adm').toString().toLowerCase();
      final bc = (s['vanBarcode'] ?? 'VAN-$adm').toString().toLowerCase();
      return roll == lower || qr == lower || bc == lower || adm == lower;
    }).toList();
    setState(() {
      _isScanning = false;
      _inputCtrl.clear();
      final defaultMode = _entryMode == 'Auto'
          ? (_isVanMode ? 'Barcode' : 'QR Code')
          : _entryMode;
      final fallbackStatus = _isVanMode
          ? (_vanAttendanceType == 'Drop' ? 'Dropped' : 'Boarded')
          : 'Present';
      _logs.insert(0, {
        'name': matched.isNotEmpty
            ? (matched.first['name'] ?? token).toString().toUpperCase()
            : '${_isVanMode ? 'VAN BARCODE' : 'ROLL / QR'}: $token',
        'class': _isVanMode ? '$_vanAttendanceType • $defaultMode' : defaultMode,
        'time': TimeOfDay.now().format(context),
        'status': '$fallbackStatus ($defaultMode)',
        'channel': _attendanceChannel,
      });
    });
  }

  Future<void> _simulateScan() async {
    setState(() => _isScanning = true);
    final messenger = ScaffoldMessenger.of(context);
    final state = widget.state;
    if (state != null && state.hasApiSession) {
      try {
        final pool = (_isVanMode && _allocations.isNotEmpty)
            ? _allocations
            : _students;
        final target = pool.isNotEmpty
            ? pool[_scanCursor % pool.length]
            : <String, dynamic>{
                'id': 'JH-2026-001',
                'name': 'Student',
                'class': 'Standard I',
                'section': 'A',
                'branchId': '1',
              };
        _scanCursor++;
        final personId =
            (target['studentId'] ?? target['id'] ?? target['admissionNo'] ?? 'JH-2026-001')
                .toString();
        final adm = (target['admissionNo'] ?? personId).toString();
        final res = await state.adminService.scanQr(
          type: _attendanceChannel,
          date: _todayIso,
          personId: personId,
          barcode: _isVanMode
              ? (target['vanBarcode'] ?? 'VAN-$adm').toString()
              : null,
          qrCode: !_isVanMode ? (target['qrCode'] ?? 'STU-$adm').toString() : null,
          attendanceType: _isVanMode ? _vanAttendanceType : null,
          attendanceMode: _isVanMode ? 'Barcode' : 'QR Code',
          status: _isVanMode
              ? (_vanAttendanceType == 'Drop' ? 'Dropped' : 'Boarded')
              : null,
          branchId: (target['branchId'] ?? state.activeBranchId).toString(),
          payload: {
            'name': target['studentName'] ?? target['name'] ?? 'Student',
            'class': target['class'] ?? target['className'] ?? 'Standard I',
            'section': target['section'] ?? 'A',
          },
        );
        final rec = (res['record'] as Map<String, dynamic>?) ?? const {};
        final reqApproval = res['requiresApproval'] == true;
        if (!mounted) return;
        setState(() {
          _isScanning = false;
          _logs.insert(0, {
            'name': (rec['name'] ?? target['studentName'] ?? target['name'] ?? personId)
                .toString()
                .toUpperCase(),
            'class':
                '${rec['className'] ?? rec['class'] ?? target['class'] ?? ''} ${rec['section'] ?? target['section'] ?? ''}${_isVanMode ? ' • $_vanAttendanceType' : ''}'
                    .trim(),
            'time': (rec['scanTime'] ?? TimeOfDay.now().format(context))
                .toString(),
            'status': reqApproval
                ? 'Pending Principal Approval'
                : '${rec['status'] ?? 'Present'} (${rec['attendanceMode'] ?? (_isVanMode ? 'Barcode' : 'QR Code')})',
            'channel': _attendanceChannel,
          });
        });
        if (reqApproval) {
          messenger.showSnackBar(
            SnackBar(
              backgroundColor: const Color(0xFFD97706),
              content: Text((res['message'] ?? 'Submitted for Principal approval.').toString()),
            ),
          );
        }
        return;
      } catch (e) {
        if (mounted) {
          setState(() => _isScanning = false);
          messenger.showSnackBar(
            SnackBar(
              backgroundColor: const Color(0xFFB91C1C),
              content: Text(
                e.toString().replaceFirst(RegExp(r'^ApiException\(\d+\):\s*'), ''),
              ),
            ),
          );
        }
        return;
      }
    }

    Future.delayed(const Duration(milliseconds: 650), () {
      if (mounted) {
        setState(() {
          _isScanning = false;
          _logs.insert(0, {
            'name': _isVanMode ? 'FAZULLAH (VAN PASS)' : 'MOHAMED BILAL',
            'class': _isVanMode ? 'UKG, ZAHRA • $_vanAttendanceType' : 'UKG, MARYAM',
            'time': TimeOfDay.now().format(context),
            'status': _isVanMode
                ? '${_vanAttendanceType == 'Drop' ? 'Dropped' : 'Boarded'} (Barcode)'
                : 'Present (QR Code)',
            'channel': _attendanceChannel,
          });
        });
      }
    });
  }

  @override
  Widget build(BuildContext context) {
    final accentColor =
        _isVanMode ? const Color(0xFF4F46E5) : const Color(0xFF10B981);
    final frameBg =
        _isVanMode ? const Color(0xFFEEF2FF) : const Color(0xFFF0FDF4);
    final previewSampleCode = _students.isNotEmpty
        ? (_isVanMode
            ? (_students.first['vanBarcode'] ??
                    'VAN-${_students.first['admissionNo'] ?? _students.first['id'] ?? '1001'}')
                .toString()
            : (_students.first['qrCode'] ??
                    'STU-${_students.first['admissionNo'] ?? _students.first['id'] ?? '1001'}')
                .toString())
        : (_isVanMode ? 'VAN-1001' : 'STU-1001');
    final modeOptions = _isVanMode
        ? const ['Auto', 'Barcode', 'Roll Number']
        : const ['Auto', 'QR Code', 'Roll Number'];

    return SingleChildScrollView(
      padding: const EdgeInsets.all(16),
      child: Column(
        children: [
          // Channel Switcher: School App QR vs Van / Transport Barcode
          Container(
            padding: const EdgeInsets.all(6),
            decoration: BoxDecoration(
              color: Colors.white,
              borderRadius: BorderRadius.circular(18),
              border: Border.all(color: const Color(0xFFE2E8F0)),
            ),
            child: Row(
              children: [
                Expanded(
                  child: InkWell(
                    onTap: () => _switchChannel('school'),
                    borderRadius: BorderRadius.circular(14),
                    child: Container(
                      padding: const EdgeInsets.symmetric(vertical: 11),
                      decoration: BoxDecoration(
                        color: !_isVanMode
                            ? const Color(0xFF0F3A78)
                            : Colors.transparent,
                        borderRadius: BorderRadius.circular(14),
                      ),
                      child: Row(
                        mainAxisAlignment: MainAxisAlignment.center,
                        children: [
                          Icon(
                            Icons.qr_code_2_rounded,
                            size: 18,
                            color: !_isVanMode
                                ? Colors.white
                                : const Color(0xFF64748B),
                          ),
                          const SizedBox(width: 6),
                          Text(
                            'School QR',
                            style: TextStyle(
                              fontSize: 12.5,
                              fontWeight: FontWeight.w800,
                              color: !_isVanMode
                                  ? Colors.white
                                  : const Color(0xFF475569),
                            ),
                          ),
                        ],
                      ),
                    ),
                  ),
                ),
                const SizedBox(width: 6),
                Expanded(
                  child: InkWell(
                    onTap: () => _switchChannel('vanbus'),
                    borderRadius: BorderRadius.circular(14),
                    child: Container(
                      padding: const EdgeInsets.symmetric(vertical: 11),
                      decoration: BoxDecoration(
                        color: _isVanMode
                            ? const Color(0xFF4338CA)
                            : Colors.transparent,
                        borderRadius: BorderRadius.circular(14),
                      ),
                      child: Row(
                        mainAxisAlignment: MainAxisAlignment.center,
                        children: [
                          Icon(
                            Icons.qr_code_scanner_rounded,
                            size: 18,
                            color: _isVanMode
                                ? Colors.white
                                : const Color(0xFF64748B),
                          ),
                          const SizedBox(width: 6),
                          Text(
                            'Van Barcode',
                            style: TextStyle(
                              fontSize: 12.5,
                              fontWeight: FontWeight.w800,
                              color: _isVanMode
                                  ? Colors.white
                                  : const Color(0xFF475569),
                            ),
                          ),
                        ],
                      ),
                    ),
                  ),
                ),
              ],
            ),
          ),
          const SizedBox(height: 14),

          // Animated QR / Barcode Viewfinder Box
          Container(
            width: double.infinity,
            padding: const EdgeInsets.all(22),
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
                if (_isVanMode) ...[
                  Row(
                    mainAxisAlignment: MainAxisAlignment.center,
                    children: ['Pickup', 'Drop'].map((t) {
                      final selected = _vanAttendanceType == t;
                      return Padding(
                        padding: const EdgeInsets.symmetric(horizontal: 5),
                        child: ChoiceChip(
                          label: Text(
                            t == 'Pickup'
                                ? 'Morning Pickup'
                                : 'Evening Drop',
                            style: TextStyle(
                              fontSize: 11.5,
                              fontWeight: FontWeight.w700,
                              color: selected
                                  ? Colors.white
                                  : const Color(0xFF334155),
                            ),
                          ),
                          selected: selected,
                          selectedColor: const Color(0xFF4338CA),
                          onSelected: (_) =>
                              setState(() => _vanAttendanceType = t),
                        ),
                      );
                    }).toList(),
                  ),
                  const SizedBox(height: 12),
                ],
                // Scanner Frame with Animated Laser Line
                Container(
                  width: _isVanMode ? 260 : 200,
                  height: _isVanMode ? 145 : 200,
                  decoration: BoxDecoration(
                    color: frameBg,
                    borderRadius: BorderRadius.circular(24),
                    border: Border.all(color: accentColor, width: 3),
                  ),
                  child: ClipRRect(
                    borderRadius: BorderRadius.circular(20),
                    child: Stack(
                      alignment: Alignment.center,
                      children: [
                        if (_isVanMode)
                          VanBarcodeWidget(
                            code: previewSampleCode,
                            width: 190,
                            height: 52,
                            badgeLabel: 'VAN PASS',
                          )
                        else
                          SchoolQrPassWidget(
                            code: previewSampleCode,
                            size: 116,
                            badgeLabel: 'SCHOOL QR',
                          ),
                        AnimatedBuilder(
                          animation: _scannerAnimCtrl,
                          builder: (context, child) {
                            return Positioned(
                              top: _scannerAnimCtrl.value *
                                  (_isVanMode ? 125 : 180),
                              left: 10,
                              right: 10,
                              child: Container(
                                height: 3,
                                decoration: BoxDecoration(
                                  gradient: LinearGradient(
                                    colors: [
                                      Colors.transparent,
                                      accentColor,
                                      accentColor.withValues(alpha: 0.7),
                                      Colors.transparent,
                                    ],
                                  ),
                                  boxShadow: [
                                    BoxShadow(
                                      color: accentColor.withValues(alpha: 0.75),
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
                const SizedBox(height: 16),
                Wrap(
                  spacing: 8,
                  children: modeOptions.map((mode) {
                    return ChoiceChip(
                      label: Text(
                        mode,
                        style: const TextStyle(
                          fontSize: 11,
                          fontWeight: FontWeight.bold,
                        ),
                      ),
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
                              : _isVanMode
                                  ? 'Scan Van Barcode (VAN-...) or Admission No...'
                                  : 'Scan QR Code (STU-...) or Roll No...',
                          border: OutlineInputBorder(
                            borderRadius: BorderRadius.circular(14),
                          ),
                          contentPadding: const EdgeInsets.symmetric(
                            horizontal: 12,
                            vertical: 10,
                          ),
                        ),
                      ),
                    ),
                    const SizedBox(width: 8),
                    ElevatedButton(
                      onPressed: _isScanning ? null : _submitQuickEntry,
                      style: ElevatedButton.styleFrom(
                        backgroundColor: _isVanMode
                            ? const Color(0xFF4338CA)
                            : const Color(0xFF0F3A78),
                        foregroundColor: Colors.white,
                        padding: const EdgeInsets.symmetric(
                          horizontal: 14,
                          vertical: 13,
                        ),
                        shape: RoundedRectangleBorder(
                          borderRadius: BorderRadius.circular(14),
                        ),
                      ),
                      child: const Text('Mark'),
                    ),
                  ],
                ),
                const SizedBox(height: 14),
                ElevatedButton.icon(
                  onPressed: _isScanning ? null : _simulateScan,
                  icon: _isScanning
                      ? const SizedBox(
                          width: 18,
                          height: 18,
                          child: CircularProgressIndicator(
                            color: Colors.white,
                            strokeWidth: 2,
                          ),
                        )
                      : Icon(
                          _isVanMode
                              ? Icons.directions_bus_rounded
                              : Icons.qr_code_scanner_rounded,
                          size: 20,
                        ),
                  label: Text(
                    _isScanning
                        ? (_isVanMode
                            ? 'Verifying Van Pass...'
                            : 'Verifying QR Card...')
                        : (_isVanMode
                            ? 'SIMULATE VAN BARCODE SCAN ($_vanAttendanceType)'
                            : 'SIMULATE QR SCAN'),
                  ),
                  style: ElevatedButton.styleFrom(
                    backgroundColor: accentColor,
                    foregroundColor: Colors.white,
                    padding: const EdgeInsets.symmetric(
                      horizontal: 24,
                      vertical: 15,
                    ),
                    shape: RoundedRectangleBorder(
                      borderRadius: BorderRadius.circular(18),
                    ),
                    elevation: 3,
                  ),
                ).animate().shimmer(
                      duration: 2500.ms,
                      color: Colors.white.withValues(alpha: 0.3),
                    ),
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
                    Expanded(
                      child: Text(
                        _isVanMode
                            ? 'REAL-TIME VAN BARCODE LOGS'
                            : 'REAL-TIME SCHOOL QR LOGS',
                        maxLines: 1,
                        overflow: TextOverflow.ellipsis,
                        style: const TextStyle(
                          fontSize: 13,
                          fontWeight: FontWeight.w900,
                          color: Color(0xFF1E293B),
                          letterSpacing: 0.8,
                        ),
                      ),
                    ),
                    const SizedBox(width: 8),
                    Container(
                      padding: const EdgeInsets.symmetric(
                        horizontal: 8,
                        vertical: 3,
                      ),
                      decoration: BoxDecoration(
                        color: accentColor.withValues(alpha: 0.12),
                        borderRadius: BorderRadius.circular(10),
                      ),
                      child: Row(
                        children: [
                          Icon(Icons.circle, size: 8, color: accentColor),
                          const SizedBox(width: 4),
                          Text(
                            _isVanMode ? 'Van Terminal' : 'QR Terminal',
                            style: TextStyle(
                              color: accentColor,
                              fontWeight: FontWeight.bold,
                              fontSize: 10,
                            ),
                          ),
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
                  separatorBuilder: (ctx, idx) =>
                      const Divider(height: 18, color: Color(0xFFF1F5F9)),
                  itemBuilder: (context, index) {
                    final item = _logs[index];
                    final isVanLog = item['channel'] == 'vanbus';
                    return Row(
                      children: [
                        Container(
                          padding: const EdgeInsets.all(8),
                          decoration: BoxDecoration(
                            color: (isVanLog
                                    ? const Color(0xFF4F46E5)
                                    : const Color(0xFF10B981))
                                .withValues(alpha: 0.12),
                            shape: BoxShape.circle,
                          ),
                          child: Icon(
                            isVanLog
                                ? Icons.directions_bus_rounded
                                : Icons.check_circle_rounded,
                            color: isVanLog
                                ? const Color(0xFF4338CA)
                                : const Color(0xFF059669),
                            size: 20,
                          ),
                        ),
                        const SizedBox(width: 14),
                        Expanded(
                          child: Column(
                            crossAxisAlignment: CrossAxisAlignment.start,
                            children: [
                              Text(
                                item['name']!,
                                style: const TextStyle(
                                  fontWeight: FontWeight.w900,
                                  fontSize: 14,
                                  color: Color(0xFF0F172A),
                                ),
                              ),
                              Text(
                                '${item['class']} • ${item['status']}',
                                style: const TextStyle(
                                  fontSize: 11,
                                  color: Color(0xFF64748B),
                                  fontWeight: FontWeight.w500,
                                ),
                              ),
                            ],
                          ),
                        ),
                        Container(
                          padding: const EdgeInsets.symmetric(
                            horizontal: 8,
                            vertical: 3,
                          ),
                          decoration: BoxDecoration(
                            color:
                                const Color(0xFF1565C0).withValues(alpha: 0.08),
                            borderRadius: BorderRadius.circular(8),
                          ),
                          child: Text(
                            item['time']!,
                            style: const TextStyle(
                              fontSize: 11,
                              fontWeight: FontWeight.w800,
                              color: Color(0xFF1565C0),
                            ),
                          ),
                        ),
                      ],
                    )
                        .animate()
                        .fadeIn(duration: 350.ms)
                        .slideX(begin: 0.08, end: 0);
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
