import 'package:flutter/material.dart';
import 'package:jhschool_portal/state/app_state.dart';
import 'app_header.dart';

/// Shared authenticated Scaffold layout parameterized by each portal module.
class PortalShellScaffold extends StatelessWidget {
  final AppState state;
  final bool useCustomAppBar;
  final Widget? drawer;
  final Widget body;
  final Widget? bottomNavigationBar;
  final String moduleKey;

  const PortalShellScaffold({
    super.key,
    required this.state,
    required this.useCustomAppBar,
    required this.body,
    required this.moduleKey,
    this.drawer,
    this.bottomNavigationBar,
  });

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      resizeToAvoidBottomInset: false,
      appBar: useCustomAppBar ? null : AppHeader(state: state),
      drawer: drawer,
      body: AnimatedSwitcher(
        duration: const Duration(milliseconds: 280),
        switchInCurve: Curves.easeOutCubic,
        switchOutCurve: Curves.easeInCubic,
        transitionBuilder: (child, animation) =>
            FadeTransition(opacity: animation, child: child),
        child: KeyedSubtree(
          key: ValueKey('${moduleKey}_${state.currentRole}_${state.currentScreen}'),
          child: body,
        ),
      ),
      bottomNavigationBar: bottomNavigationBar,
    );
  }
}
