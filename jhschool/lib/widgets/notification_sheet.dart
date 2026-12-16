import 'package:flutter/material.dart';
import '../services/notification_sound_service.dart';
import '../state/app_state.dart';

Future<void> showNotificationSoundPickerSheet(
  BuildContext context,
  AppState state, {
  bool allowGlobalDefaultOption = false,
}) async {
  await showModalBottomSheet<void>(
    context: context,
    isScrollControlled: true,
    backgroundColor: Colors.transparent,
    builder: (_) => _NotificationSoundPickerSheet(
      state: state,
      allowGlobalDefaultOption: allowGlobalDefaultOption,
    ),
  );
}

class _NotificationSoundPickerSheet extends StatefulWidget {
  final AppState state;
  final bool allowGlobalDefaultOption;

  const _NotificationSoundPickerSheet({
    required this.state,
    this.allowGlobalDefaultOption = false,
  });

  @override
  State<_NotificationSoundPickerSheet> createState() =>
      _NotificationSoundPickerSheetState();
}

class _NotificationSoundPickerSheetState
    extends State<_NotificationSoundPickerSheet> {
  late NotificationSoundSettings _draft;
  bool _applyAsDefault = false;
  bool _saving = false;
  String? _statusMsg;

  @override
  void initState() {
    super.initState();
    _draft = widget.state.soundSettings;
  }

  Future<void> _applyUpdate(NotificationSoundSettings next) async {
    setState(() {
      _draft = next;
      _saving = true;
      _statusMsg = null;
    });
    await widget.state.updateNotificationSoundSettings(
      next,
      applyAsDefault: _applyAsDefault,
    );
    if (!mounted) return;
    setState(() {
      _saving = false;
      _statusMsg = 'Sound preference saved';
    });
  }

  Future<void> _pickAudio() async {
    setState(() {
      _saving = true;
      _statusMsg = null;
    });
    try {
      final updated = await widget.state.pickCustomNotificationSound(
        applyAsDefault: _applyAsDefault,
      );
      if (!mounted) return;
      setState(() {
        _saving = false;
        if (updated != null) {
          _draft = updated;
          _statusMsg = 'Custom sound selected: ${updated.customSoundName}';
        }
      });
    } catch (e) {
      if (!mounted) return;
      setState(() {
        _saving = false;
        _statusMsg = 'Unable to pick audio file: $e';
      });
    }
  }

  @override
  Widget build(BuildContext context) {
    final maxHeight = MediaQuery.of(context).size.height * 0.78;
    return Container(
      constraints: BoxConstraints(maxHeight: maxHeight),
      decoration: const BoxDecoration(
        color: Colors.white,
        borderRadius: BorderRadius.vertical(top: Radius.circular(28)),
      ),
      child: SafeArea(
        top: false,
        child: Column(
          mainAxisSize: MainAxisSize.min,
          children: [
            Container(
              margin: const EdgeInsets.only(top: 12),
              width: 40,
              height: 4,
              decoration: BoxDecoration(
                color: const Color(0xFFCBD5E1),
                borderRadius: BorderRadius.circular(2),
              ),
            ),
            Padding(
              padding: const EdgeInsets.fromLTRB(20, 16, 20, 12),
              child: Row(
                children: [
                  Container(
                    padding: const EdgeInsets.all(8),
                    decoration: BoxDecoration(
                      color: const Color(0xFFEFF6FF),
                      borderRadius: BorderRadius.circular(12),
                    ),
                    child: const Icon(
                      Icons.music_note_rounded,
                      color: Color(0xFF1765B5),
                      size: 20,
                    ),
                  ),
                  const SizedBox(width: 12),
                  const Expanded(
                    child: Column(
                      crossAxisAlignment: CrossAxisAlignment.start,
                      children: [
                        Text(
                          'Homework Notification Sound',
                          style: TextStyle(
                            fontSize: 16,
                            fontWeight: FontWeight.w900,
                            color: Color(0xFF0F172A),
                          ),
                        ),
                        Text(
                          'Choose a built-in chime or upload your custom audio',
                          style: TextStyle(
                            fontSize: 11.5,
                            color: Color(0xFF64748B),
                          ),
                        ),
                      ],
                    ),
                  ),
                  IconButton(
                    icon: const Icon(Icons.close_rounded, color: Color(0xFF64748B)),
                    onPressed: () => Navigator.of(context).pop(),
                  ),
                ],
              ),
            ),
            const Divider(height: 1, color: Color(0xFFF1F5F9)),
            Flexible(
              child: ListView(
                shrinkWrap: true,
                padding: const EdgeInsets.fromLTRB(16, 12, 16, 20),
                children: [
                  SwitchListTile.adaptive(
                    contentPadding: const EdgeInsets.symmetric(horizontal: 6),
                    title: const Text(
                      'Enable Homework Alert Sound',
                      style: TextStyle(
                        fontSize: 13.5,
                        fontWeight: FontWeight.w700,
                        color: Color(0xFF0F172A),
                      ),
                    ),
                    subtitle: Text(
                      _draft.homeworkNotificationsEnabled
                          ? 'Plays "${_draft.displayLabel}" when homework is assigned'
                          : 'Alerts remain visual only',
                      style: const TextStyle(fontSize: 11.5, color: Color(0xFF64748B)),
                    ),
                    value: _draft.homeworkNotificationsEnabled,
                    activeTrackColor: const Color(0xFF1765B5),
                    onChanged: _saving
                        ? null
                        : (val) => _applyUpdate(
                              _draft.copyWith(homeworkNotificationsEnabled: val),
                            ),
                  ),
                  if (widget.allowGlobalDefaultOption)
                    CheckboxListTile(
                      contentPadding: const EdgeInsets.symmetric(horizontal: 6),
                      controlAffinity: ListTileControlAffinity.leading,
                      title: const Text(
                        'Set as school default sound for students',
                        style: TextStyle(
                          fontSize: 12.5,
                          fontWeight: FontWeight.w600,
                          color: Color(0xFF334155),
                        ),
                      ),
                      value: _applyAsDefault,
                      activeColor: const Color(0xFF1765B5),
                      onChanged: (val) =>
                          setState(() => _applyAsDefault = val ?? false),
                    ),
                  const SizedBox(height: 8),
                  ...kNotificationSoundPresets.map((preset) {
                    final selected = _draft.soundPreset == preset.id;
                    return Container(
                      margin: const EdgeInsets.only(bottom: 8),
                      decoration: BoxDecoration(
                        color: selected
                            ? const Color(0xFFEFF6FF)
                            : const Color(0xFFF8FAFC),
                        borderRadius: BorderRadius.circular(14),
                        border: Border.all(
                          color: selected
                              ? const Color(0xFF1765B5)
                              : const Color(0xFFE2E8F0),
                        ),
                      ),
                      child: ListTile(
                        dense: true,
                        onTap: _saving
                            ? null
                            : () async {
                                if (preset.id == 'custom' &&
                                    _draft.customSoundName.isEmpty) {
                                  await _pickAudio();
                                  return;
                                }
                                final next = _draft.copyWith(
                                  soundPreset: preset.id,
                                  homeworkNotificationsEnabled: preset.id != 'silent'
                                      ? true
                                      : _draft.homeworkNotificationsEnabled,
                                );
                                await _applyUpdate(next);
                                await widget.state.testNotificationSound(next);
                              },
                        leading: Icon(
                          selected
                              ? Icons.radio_button_checked_rounded
                              : Icons.radio_button_off_rounded,
                          color: selected
                              ? const Color(0xFF1765B5)
                              : const Color(0xFF94A3B8),
                        ),
                        title: Text(
                          preset.id == 'custom' && _draft.customSoundName.isNotEmpty
                              ? '${preset.label} (${_draft.customSoundName})'
                              : preset.label,
                          style: TextStyle(
                            fontSize: 13,
                            fontWeight: selected ? FontWeight.w800 : FontWeight.w600,
                            color: const Color(0xFF0F172A),
                          ),
                        ),
                        subtitle: Text(
                          preset.description,
                          style: const TextStyle(fontSize: 11, color: Color(0xFF64748B)),
                        ),
                        trailing: preset.id == 'silent'
                            ? null
                            : IconButton(
                                icon: const Icon(
                                  Icons.volume_up_rounded,
                                  size: 18,
                                  color: Color(0xFF1765B5),
                                ),
                                tooltip: 'Preview sound',
                                onPressed: () => widget.state.testNotificationSound(
                                  _draft.copyWith(soundPreset: preset.id),
                                ),
                              ),
                      ),
                    );
                  }),
                  const SizedBox(height: 6),
                  if (_draft.customSoundName.isNotEmpty) ...[
                    const SizedBox(height: 4),
                    Align(
                      alignment: Alignment.centerRight,
                      child: TextButton.icon(
                        onPressed: _saving
                            ? null
                            : () => _applyUpdate(
                                  _draft.copyWith(
                                    soundPreset: _draft.soundPreset == 'custom'
                                        ? 'warm_chime'
                                        : _draft.soundPreset,
                                    customSoundName: '',
                                    customSoundMime: '',
                                    customSoundData: '',
                                    customSoundPath: '',
                                  ),
                                ),
                        icon: const Icon(
                          Icons.delete_outline_rounded,
                          size: 16,
                          color: Color(0xFFDC2626),
                        ),
                        label: const Text(
                          'Remove Custom Sound',
                          style: TextStyle(color: Color(0xFFDC2626), fontSize: 12),
                        ),
                      ),
                    ),
                  ],
                  if (_statusMsg != null) ...[
                    const SizedBox(height: 6),
                    Text(
                      _statusMsg!,
                      textAlign: TextAlign.center,
                      style: const TextStyle(
                        fontSize: 11.5,
                        fontWeight: FontWeight.w600,
                        color: Color(0xFF059669),
                      ),
                    ),
                  ],
                ],
              ),
            ),
            Container(
              padding: const EdgeInsets.fromLTRB(16, 10, 16, 14),
              decoration: const BoxDecoration(
                color: Colors.white,
                border: Border(top: BorderSide(color: Color(0xFFF1F5F9))),
              ),
              child: Row(
                children: [
                  Expanded(
                    child: OutlinedButton.icon(
                      onPressed: _saving ? null : _pickAudio,
                      icon: const Icon(Icons.audio_file_rounded, size: 18),
                      label: Text(
                        _draft.customSoundName.isNotEmpty
                            ? 'Change Custom Audio'
                            : 'Pick Custom Audio File',
                      ),
                      style: OutlinedButton.styleFrom(
                        foregroundColor: const Color(0xFF1765B5),
                        side: const BorderSide(color: Color(0xFF1765B5)),
                        padding: const EdgeInsets.symmetric(vertical: 12),
                        shape: RoundedRectangleBorder(
                          borderRadius: BorderRadius.circular(14),
                        ),
                      ),
                    ),
                  ),
                  const SizedBox(width: 10),
                  ElevatedButton.icon(
                    onPressed: () => widget.state.testNotificationSound(_draft),
                    icon: const Icon(Icons.play_arrow_rounded, size: 18),
                    label: const Text('Test'),
                    style: ElevatedButton.styleFrom(
                      backgroundColor: const Color(0xFF1765B5),
                      foregroundColor: Colors.white,
                      elevation: 0,
                      padding: const EdgeInsets.symmetric(
                        horizontal: 16,
                        vertical: 12,
                      ),
                      shape: RoundedRectangleBorder(
                        borderRadius: BorderRadius.circular(14),
                      ),
                    ),
                  ),
                ],
              ),
            ),
          ],
        ),
      ),
    );
  }
}

class NotificationSheet extends StatelessWidget {
  final AppState state;

  const NotificationSheet({super.key, required this.state});

  @override
  Widget build(BuildContext context) {
    return ListenableBuilder(
      listenable: state,
      builder: (context, _) {
        final soundLabel = state.soundSettings.displayLabel;
        return Container(
          height: MediaQuery.of(context).size.height * 0.72,
          decoration: const BoxDecoration(
            color: Colors.white,
            borderRadius: BorderRadius.vertical(top: Radius.circular(28)),
          ),
          child: Column(
            children: [
              // Drag handle
              Container(
                margin: const EdgeInsets.only(top: 12),
                width: 40,
                height: 4,
                decoration: BoxDecoration(
                  color: const Color(0xFFCBD5E1),
                  borderRadius: BorderRadius.circular(2),
                ),
              ),
              Padding(
                padding: const EdgeInsets.fromLTRB(20, 16, 16, 12),
                child: Row(
                  mainAxisAlignment: MainAxisAlignment.spaceBetween,
                  children: [
                    Row(
                      children: [
                        const Text(
                          'Notifications',
                          style: TextStyle(
                            fontSize: 18,
                            fontWeight: FontWeight.w900,
                            color: Color(0xFF0F172A),
                          ),
                        ),
                        const SizedBox(width: 8),
                        Container(
                          padding: const EdgeInsets.symmetric(horizontal: 8, vertical: 2),
                          decoration: BoxDecoration(
                            color: const Color(0xFF1765B5).withValues(alpha: 0.1),
                            borderRadius: BorderRadius.circular(12),
                          ),
                          child: Text(
                            '${state.notifications.length}',
                            style: const TextStyle(
                              color: Color(0xFF1765B5),
                              fontWeight: FontWeight.bold,
                              fontSize: 12,
                            ),
                          ),
                        ),
                      ],
                    ),
                    TextButton(
                      onPressed: () => state.clearAllNotifications(),
                      child: const Text('Clear All', style: TextStyle(color: Color(0xFF64748B))),
                    ),
                  ],
                ),
              ),
              // Custom Notification Sound Bar
              Container(
                margin: const EdgeInsets.fromLTRB(16, 0, 16, 12),
                padding: const EdgeInsets.symmetric(horizontal: 12, vertical: 8),
                decoration: BoxDecoration(
                  color: const Color(0xFFF8FAFC),
                  borderRadius: BorderRadius.circular(14),
                  border: Border.all(color: const Color(0xFFE2E8F0)),
                ),
                child: Row(
                  children: [
                    const Icon(
                      Icons.volume_up_rounded,
                      size: 18,
                      color: Color(0xFF1765B5),
                    ),
                    const SizedBox(width: 8),
                    Expanded(
                      child: Text(
                        'Sound: $soundLabel',
                        maxLines: 1,
                        overflow: TextOverflow.ellipsis,
                        style: const TextStyle(
                          fontSize: 12,
                          fontWeight: FontWeight.w700,
                          color: Color(0xFF334155),
                        ),
                      ),
                    ),
                    TextButton(
                      onPressed: () => state.testNotificationSound(),
                      style: TextButton.styleFrom(
                        padding: const EdgeInsets.symmetric(horizontal: 8, vertical: 4),
                        minimumSize: Size.zero,
                        tapTargetSize: MaterialTapTargetSize.shrinkWrap,
                      ),
                      child: const Text('Test', style: TextStyle(fontSize: 11.5)),
                    ),
                    const SizedBox(width: 4),
                    FilledButton.tonal(
                      onPressed: () => showNotificationSoundPickerSheet(
                        context,
                        state,
                        allowGlobalDefaultOption:
                            state.authUser?.role.name != 'student',
                      ),
                      style: FilledButton.styleFrom(
                        backgroundColor: const Color(0xFFEFF6FF),
                        foregroundColor: const Color(0xFF1765B5),
                        padding: const EdgeInsets.symmetric(horizontal: 10, vertical: 4),
                        minimumSize: Size.zero,
                        tapTargetSize: MaterialTapTargetSize.shrinkWrap,
                        shape: RoundedRectangleBorder(
                          borderRadius: BorderRadius.circular(10),
                        ),
                      ),
                      child: const Text(
                        'Custom Sound',
                        style: TextStyle(fontSize: 11.5, fontWeight: FontWeight.w700),
                      ),
                    ),
                  ],
                ),
              ),
              const Divider(height: 1, color: Color(0xFFF1F5F9)),
              Expanded(
                child: state.notifications.isEmpty
                    ? const Center(
                        child: Text(
                          'No notifications yet',
                          style: TextStyle(color: Color(0xFF94A3B8)),
                        ),
                      )
                    : ListView.separated(
                        padding: const EdgeInsets.all(16),
                        itemCount: state.notifications.length,
                        separatorBuilder: (ctx, idx) => const SizedBox(height: 12),
                        itemBuilder: (context, index) {
                          final item = state.notifications[index];
                          return InkWell(
                            borderRadius: BorderRadius.circular(16),
                            onTap: () {
                              if (!item.isRead) {
                                state.markNotificationRead(item.id);
                              }
                              if (item.type == 'homework') {
                                Navigator.of(context).pop();
                                state.navigate('homework');
                              }
                            },
                            child: Container(
                              padding: const EdgeInsets.all(14),
                              decoration: BoxDecoration(
                                color: item.isRead
                                    ? const Color(0xFFF8FAFC)
                                    : const Color(0xFFEFF6FF),
                                borderRadius: BorderRadius.circular(16),
                                border: Border.all(
                                  color: item.isRead
                                      ? const Color(0xFFE2E8F0)
                                      : const Color(0xFFBFDBFE),
                                ),
                              ),
                              child: Row(
                                crossAxisAlignment: CrossAxisAlignment.start,
                                children: [
                                  Container(
                                    padding: const EdgeInsets.all(8),
                                    decoration: BoxDecoration(
                                      color: _getIconColor(item.type).withValues(alpha: 0.12),
                                      shape: BoxShape.circle,
                                    ),
                                    child: Icon(
                                      _getIcon(item.type),
                                      color: _getIconColor(item.type),
                                      size: 18,
                                    ),
                                  ),
                                  const SizedBox(width: 12),
                                  Expanded(
                                    child: Column(
                                      crossAxisAlignment: CrossAxisAlignment.start,
                                      children: [
                                        Text(
                                          item.title,
                                          style: TextStyle(
                                            fontWeight: item.isRead
                                                ? FontWeight.w600
                                                : FontWeight.w800,
                                            fontSize: 13,
                                            color: const Color(0xFF0F172A),
                                          ),
                                        ),
                                        const SizedBox(height: 3),
                                        Text(
                                          item.message,
                                          style: const TextStyle(
                                            fontSize: 12,
                                            color: Color(0xFF475569),
                                            height: 1.3,
                                          ),
                                        ),
                                        const SizedBox(height: 6),
                                        Text(
                                          item.time,
                                          style: const TextStyle(
                                            fontSize: 10,
                                            color: Color(0xFF94A3B8),
                                          ),
                                        ),
                                      ],
                                    ),
                                  ),
                                  if (!item.isRead)
                                    IconButton(
                                      icon: const Icon(
                                        Icons.check_rounded,
                                        size: 18,
                                        color: Color(0xFF1765B5),
                                      ),
                                      onPressed: () =>
                                          state.markNotificationRead(item.id),
                                    ),
                                ],
                              ),
                            ),
                          );
                        },
                      ),
              ),
            ],
          ),
        );
      },
    );
  }

  IconData _getIcon(String type) {
    switch (type) {
      case 'homework':
        return Icons.menu_book_rounded;
      case 'exam':
        return Icons.workspace_premium_rounded;
      case 'fee':
        return Icons.account_balance_wallet_rounded;
      case 'meeting':
        return Icons.people_rounded;
      default:
        return Icons.notifications_rounded;
    }
  }

  Color _getIconColor(String type) {
    switch (type) {
      case 'homework':
        return const Color(0xFFF59E0B);
      case 'exam':
        return const Color(0xFF3B82F6);
      case 'fee':
        return const Color(0xFF10B981);
      case 'meeting':
        return const Color(0xFF8B5CF6);
      default:
        return const Color(0xFF1765B5);
    }
  }
}
