import 'package:flutter/material.dart';
import 'package:flutter/services.dart';
import 'package:flutter_screenutil/flutter_screenutil.dart';
import 'package:google_fonts/google_fonts.dart';
import 'package:jhschool_portal/state/app_state.dart';

/// Descriptor for a tab inside a module bottom navigation bar.
class PortalNavItemConfig {
  final IconData icon;
  final String label;
  final String screen;
  final List<String> matchScreens;

  const PortalNavItemConfig({
    required this.icon,
    required this.label,
    required this.screen,
    required this.matchScreens,
  });
}

/// Reusable animated bottom navigation bar parameterized per portal module.
class PortalBottomNavBar extends StatelessWidget {
  final AppState state;
  final List<PortalNavItemConfig> items;
  final List<Color> activeGradient;
  final Color activeColor;
  final Color inactiveColor;
  final double horizontalPadding;
  final double verticalPadding;
  final double selectedWidth;

  const PortalBottomNavBar({
    super.key,
    required this.state,
    required this.items,
    this.activeGradient = const [
      Color(0xFF38BDF8),
      Color(0xFF1D4ED8),
      Color(0xFF0B53A8),
    ],
    this.activeColor = const Color(0xFF0A65D8),
    this.inactiveColor = const Color(0xFF5A6B82),
    this.horizontalPadding = 8,
    this.verticalPadding = 8,
    this.selectedWidth = 48,
  });

  @override
  Widget build(BuildContext context) {
    return Container(
      decoration: BoxDecoration(
        color: Colors.white,
        border: const Border(
          top: BorderSide(color: Color(0xFFE2E8F0), width: 1.0),
        ),
        boxShadow: [
          BoxShadow(
            color: const Color(0xFF0F172A).withValues(alpha: 0.06),
            blurRadius: 16,
            offset: const Offset(0, -4),
          ),
        ],
      ),
      child: SafeArea(
        top: false,
        child: Padding(
          padding: EdgeInsets.symmetric(
            horizontal: horizontalPadding.w,
            vertical: verticalPadding.h,
          ),
          child: Row(
            mainAxisAlignment: MainAxisAlignment.spaceAround,
            children: items.map(_buildNavItem).toList(),
          ),
        ),
      ),
    );
  }

  Widget _buildNavItem(PortalNavItemConfig item) {
    final bool isSelected = item.matchScreens.contains(state.currentScreen);

    return Expanded(
      child: GestureDetector(
        onTap: () {
          HapticFeedback.lightImpact();
          state.navigate(item.screen);
        },
        behavior: HitTestBehavior.opaque,
        child: Column(
          mainAxisSize: MainAxisSize.min,
          children: [
            AnimatedContainer(
              duration: const Duration(milliseconds: 240),
              curve: Curves.easeOutCubic,
              width: isSelected ? selectedWidth.w : 38.w,
              height: 34.h,
              decoration: BoxDecoration(
                gradient: isSelected
                    ? LinearGradient(
                        colors: activeGradient,
                        begin: Alignment.topCenter,
                        end: Alignment.bottomCenter,
                      )
                    : null,
                color: isSelected ? null : Colors.transparent,
                borderRadius: BorderRadius.circular(16.r),
                boxShadow: isSelected
                    ? [
                        BoxShadow(
                          color: const Color(0xFF1D4ED8).withValues(alpha: 0.35),
                          blurRadius: 10,
                          offset: const Offset(0, 4),
                        ),
                      ]
                    : null,
              ),
              child: Center(
                child: TweenAnimationBuilder<double>(
                  tween: Tween<double>(begin: 1.0, end: isSelected ? 1.06 : 1.0),
                  duration: const Duration(milliseconds: 200),
                  curve: Curves.easeOutBack,
                  builder: (context, scale, child) {
                    return Transform.scale(
                      scale: scale,
                      child: Icon(
                        item.icon,
                        color: isSelected ? Colors.white : inactiveColor,
                        size: isSelected ? 21.sp : 23.sp,
                      ),
                    );
                  },
                ),
              ),
            ),
            SizedBox(height: 4.h),
            FittedBox(
              fit: BoxFit.scaleDown,
              child: Text(
                item.label,
                maxLines: 1,
                style: GoogleFonts.inter(
                  fontSize: 11.sp,
                  fontWeight: isSelected ? FontWeight.w800 : FontWeight.w600,
                  color: isSelected ? activeColor : inactiveColor,
                ),
              ),
            ),
          ],
        ),
      ),
    );
  }
}
