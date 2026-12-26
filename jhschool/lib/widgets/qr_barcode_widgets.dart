import 'package:flutter/material.dart';
import 'package:google_fonts/google_fonts.dart';

/// Deterministic 2D School QR code visual matching Web `QrPassVisual`.
class SchoolQrPassWidget extends StatelessWidget {
  final String code;
  final double size;
  final String? badgeLabel;
  final bool showCodeLabel;

  const SchoolQrPassWidget({
    super.key,
    required this.code,
    this.size = 128,
    this.badgeLabel,
    this.showCodeLabel = true,
  });

  @override
  Widget build(BuildContext context) {
    final safeCode = code.trim().isEmpty ? 'STU-0001' : code.trim();
    return Container(
      padding: const EdgeInsets.all(10),
      decoration: BoxDecoration(
        color: Colors.white,
        borderRadius: BorderRadius.circular(14),
        border: Border.all(color: const Color(0xFFE2E8F0)),
        boxShadow: [
          BoxShadow(
            color: const Color(0xFF0F172A).withValues(alpha: 0.04),
            blurRadius: 8,
            offset: const Offset(0, 3),
          ),
        ],
      ),
      child: Column(
        mainAxisSize: MainAxisSize.min,
        children: [
          if (badgeLabel != null && badgeLabel!.trim().isNotEmpty) ...[
            Container(
              margin: const EdgeInsets.only(bottom: 6),
              padding: const EdgeInsets.symmetric(horizontal: 8, vertical: 2),
              decoration: BoxDecoration(
                color: const Color(0xFFECFEFF),
                borderRadius: BorderRadius.circular(999),
              ),
              child: Text(
                badgeLabel!,
                style: GoogleFonts.inter(
                  fontSize: 9.5,
                  fontWeight: FontWeight.w700,
                  color: const Color(0xFF0E7490),
                ),
              ),
            ),
          ],
          ClipRRect(
            borderRadius: BorderRadius.circular(6),
            child: CustomPaint(
              size: Size(size, size),
              painter: _DeterministicQrPainter(safeCode),
            ),
          ),
          if (showCodeLabel) ...[
            const SizedBox(height: 6),
            Text(
              safeCode,
              style: GoogleFonts.robotoMono(
                fontSize: 11,
                fontWeight: FontWeight.w700,
                color: const Color(0xFF334155),
              ),
            ),
          ],
        ],
      ),
    );
  }
}

class _DeterministicQrPainter extends CustomPainter {
  final String code;

  _DeterministicQrPainter(this.code);

  @override
  void paint(Canvas canvas, Size size) {
    const grid = 21;
    final bgPaint = Paint()..color = Colors.white;
    final fgPaint = Paint()..color = const Color(0xFF0F172A);
    canvas.drawRect(Offset.zero & size, bgPaint);

    final cellW = size.width / grid;
    final cellH = size.height / grid;

    int hash = 0;
    for (int i = 0; i < code.length; i++) {
      hash = (hash * 31 + code.codeUnitAt(i)) & 0xFFFFFFFF;
    }
    if (hash == 0) hash = 0x5A3C19;

    bool isFinder(int r, int c) {
      return (r < 7 && c < 7) ||
          (r < 7 && c >= grid - 7) ||
          (r >= grid - 7 && c < 7);
    }

    for (int r = 0; r < grid; r++) {
      for (int c = 0; c < grid; c++) {
        bool active = false;
        if (isFinder(r, c)) {
          final lr = r >= grid - 7 ? r - (grid - 7) : r;
          final lc = c >= grid - 7 ? c - (grid - 7) : c;
          final outer = lr == 0 || lr == 6 || lc == 0 || lc == 6;
          final inner = lr >= 2 && lr <= 4 && lc >= 2 && lc <= 4;
          active = outer || inner;
        } else if (r == 7 || c == 7) {
          active = false;
        } else {
          final mixed =
              (hash ^ (r * 73856093) ^ (c * 19349663) ^ ((r + 1) * (c + 3) * 83492791)) &
                  0xFFFFFFFF;
          active = (mixed & 1) == 1;
        }
        if (active) {
          canvas.drawRect(
            Rect.fromLTWH(c * cellW, r * cellH, cellW + 0.15, cellH + 0.15),
            fgPaint,
          );
        }
      }
    }
  }

  @override
  bool shouldRepaint(covariant _DeterministicQrPainter oldDelegate) =>
      oldDelegate.code != code;
}

/// Deterministic 1D Van / Transport Barcode visual matching Web `BarcodeVisual`.
class VanBarcodeWidget extends StatelessWidget {
  final String code;
  final double width;
  final double height;
  final String? badgeLabel;
  final bool showCodeLabel;

  const VanBarcodeWidget({
    super.key,
    required this.code,
    this.width = 220,
    this.height = 54,
    this.badgeLabel,
    this.showCodeLabel = true,
  });

  @override
  Widget build(BuildContext context) {
    final safeCode = code.trim().isEmpty ? 'VAN-0001' : code.trim();
    return Container(
      padding: const EdgeInsets.symmetric(horizontal: 14, vertical: 10),
      decoration: BoxDecoration(
        color: Colors.white,
        borderRadius: BorderRadius.circular(14),
        border: Border.all(color: const Color(0xFFE2E8F0)),
        boxShadow: [
          BoxShadow(
            color: const Color(0xFF0F172A).withValues(alpha: 0.04),
            blurRadius: 8,
            offset: const Offset(0, 3),
          ),
        ],
      ),
      child: Column(
        mainAxisSize: MainAxisSize.min,
        children: [
          if (badgeLabel != null && badgeLabel!.trim().isNotEmpty) ...[
            Container(
              margin: const EdgeInsets.only(bottom: 6),
              padding: const EdgeInsets.symmetric(horizontal: 8, vertical: 2),
              decoration: BoxDecoration(
                color: const Color(0xFFEEF2FF),
                borderRadius: BorderRadius.circular(999),
              ),
              child: Text(
                badgeLabel!,
                style: GoogleFonts.inter(
                  fontSize: 9.5,
                  fontWeight: FontWeight.w700,
                  color: const Color(0xFF4338CA),
                ),
              ),
            ),
          ],
          ClipRRect(
            borderRadius: BorderRadius.circular(4),
            child: CustomPaint(
              size: Size(width, height),
              painter: _DeterministicBarcodePainter(safeCode),
            ),
          ),
          if (showCodeLabel) ...[
            const SizedBox(height: 6),
            Text(
              safeCode,
              style: GoogleFonts.robotoMono(
                fontSize: 11.5,
                fontWeight: FontWeight.w800,
                letterSpacing: 1.4,
                color: const Color(0xFF1E293B),
              ),
            ),
          ],
        ],
      ),
    );
  }
}

class _DeterministicBarcodePainter extends CustomPainter {
  final String code;

  _DeterministicBarcodePainter(this.code);

  @override
  void paint(Canvas canvas, Size size) {
    final bgPaint = Paint()..color = Colors.white;
    final barPaint = Paint()..color = const Color(0xFF0F172A);
    canvas.drawRect(Offset.zero & size, bgPaint);

    final modules = <int>[1, 0, 1, 1, 0, 1, 0];
    int checksum = 0;
    for (int i = 0; i < code.length; i++) {
      final ch = code.codeUnitAt(i);
      checksum = (checksum + (i + 1) * ch) % 103;
      for (int b = 0; b < 7; b++) {
        final bit = ((ch >> (b % 6)) + i + b) & 1;
        modules.add(bit == 1 ? 1 : 0);
        if (b % 3 == 1) modules.add(0);
      }
    }
    for (int b = 0; b < 6; b++) {
      modules.add(((checksum >> b) & 1) == 1 ? 1 : 0);
    }
    modules.addAll([1, 1, 0, 1, 0, 1, 1]);

    final totalUnits = modules.length + 4;
    final unitW = size.width / totalUnits;
    for (int idx = 0; idx < modules.length; idx++) {
      if (modules[idx] == 1) {
        final x = (idx + 2) * unitW;
        canvas.drawRect(
          Rect.fromLTWH(x, 2, unitW + 0.1, size.height - 4),
          barPaint,
        );
      }
    }
  }

  @override
  bool shouldRepaint(covariant _DeterministicBarcodePainter oldDelegate) =>
      oldDelegate.code != code;
}
