import 'dart:convert';
import 'dart:math' as math;
import 'package:audioplayers/audioplayers.dart';
import 'package:file_picker/file_picker.dart';
import 'package:flutter/foundation.dart';
import 'package:flutter/services.dart';
import 'package:shared_preferences/shared_preferences.dart';

class NotificationSoundPreset {
  final String id;
  final String label;
  final String description;

  const NotificationSoundPreset({
    required this.id,
    required this.label,
    required this.description,
  });
}

const List<NotificationSoundPreset> kNotificationSoundPresets = [
  NotificationSoundPreset(
    id: 'warm_chime',
    label: 'Warm Chime (Default)',
    description: 'Gentle two-tone school chime',
  ),
  NotificationSoundPreset(
    id: 'school_bell',
    label: 'School Bell',
    description: 'Bright classic school bell ring',
  ),
  NotificationSoundPreset(
    id: 'crystal_ping',
    label: 'Crystal Ping',
    description: 'Clear high-clarity ping alert',
  ),
  NotificationSoundPreset(
    id: 'soft_ding',
    label: 'Soft Ding',
    description: 'Minimal subtle alert tone',
  ),
  NotificationSoundPreset(
    id: 'ascending_notes',
    label: 'Ascending Notes',
    description: 'Three uplifting harmonic notes',
  ),
  NotificationSoundPreset(
    id: 'custom',
    label: 'Custom Audio File',
    description: 'Use your own MP3, WAV, OGG, or M4A sound',
  ),
  NotificationSoundPreset(
    id: 'silent',
    label: 'Silent (Mute)',
    description: 'Visual alerts without notification sound',
  ),
];

class NotificationSoundSettings {
  final bool homeworkNotificationsEnabled;
  final String soundPreset;
  final String customSoundName;
  final String customSoundMime;
  final String customSoundData;
  final String customSoundPath;

  const NotificationSoundSettings({
    this.homeworkNotificationsEnabled = true,
    this.soundPreset = 'warm_chime',
    this.customSoundName = '',
    this.customSoundMime = '',
    this.customSoundData = '',
    this.customSoundPath = '',
  });

  factory NotificationSoundSettings.fromJson(Map<String, dynamic> json) {
    final preset = (json['soundPreset'] ?? 'warm_chime').toString();
    final validPreset = kNotificationSoundPresets.any((p) => p.id == preset)
        ? preset
        : 'warm_chime';
    return NotificationSoundSettings(
      homeworkNotificationsEnabled: json['homeworkNotificationsEnabled'] != false &&
          json['homeworkNotificationsEnabled'] != 0,
      soundPreset: validPreset,
      customSoundName: (json['customSoundName'] ?? '').toString(),
      customSoundMime: (json['customSoundMime'] ?? '').toString(),
      customSoundData: (json['customSoundData'] ?? '').toString(),
      customSoundPath: (json['customSoundPath'] ?? '').toString(),
    );
  }

  Map<String, dynamic> toJson({bool applyAsDefault = false}) => {
        'homeworkNotificationsEnabled': homeworkNotificationsEnabled,
        'soundPreset': soundPreset,
        'customSoundName': customSoundName,
        'customSoundMime': customSoundMime,
        'customSoundData': customSoundData,
        'customSoundPath': customSoundPath,
        if (applyAsDefault) 'applyAsDefault': true,
      };

  NotificationSoundSettings copyWith({
    bool? homeworkNotificationsEnabled,
    String? soundPreset,
    String? customSoundName,
    String? customSoundMime,
    String? customSoundData,
    String? customSoundPath,
  }) {
    return NotificationSoundSettings(
      homeworkNotificationsEnabled:
          homeworkNotificationsEnabled ?? this.homeworkNotificationsEnabled,
      soundPreset: soundPreset ?? this.soundPreset,
      customSoundName: customSoundName ?? this.customSoundName,
      customSoundMime: customSoundMime ?? this.customSoundMime,
      customSoundData: customSoundData ?? this.customSoundData,
      customSoundPath: customSoundPath ?? this.customSoundPath,
    );
  }

  String get displayLabel {
    if (!homeworkNotificationsEnabled || soundPreset == 'silent') {
      return 'Muted';
    }
    if (soundPreset == 'custom' && customSoundName.isNotEmpty) {
      return customSoundName;
    }
    final match = kNotificationSoundPresets.where((p) => p.id == soundPreset);
    return match.isNotEmpty ? match.first.label : 'Warm Chime';
  }
}

class _ToneNote {
  final double freq;
  final double delaySec;
  final double durationSec;
  final double amplitude;

  const _ToneNote({
    required this.freq,
    this.delaySec = 0,
    this.durationSec = 0.22,
    this.amplitude = 0.45,
  });
}

class NotificationSoundService {
  static const String _prefsKey = 'jh_notification_sound_settings';
  static final NotificationSoundService instance = NotificationSoundService._();

  NotificationSoundService._();

  AudioPlayer? _player;
  Future<void> Function(NotificationSoundSettings settings, String preset)? testPlayHook;

  Future<NotificationSoundSettings> loadLocal() async {
    try {
      final prefs = await SharedPreferences.getInstance();
      final raw = prefs.getString(_prefsKey);
      if (raw != null && raw.isNotEmpty) {
        final decoded = jsonDecode(raw);
        if (decoded is Map<String, dynamic>) {
          return NotificationSoundSettings.fromJson(decoded);
        }
      }
    } catch (_) {}
    return const NotificationSoundSettings();
  }

  Future<void> saveLocal(NotificationSoundSettings settings) async {
    try {
      final prefs = await SharedPreferences.getInstance();
      await prefs.setString(_prefsKey, jsonEncode(settings.toJson()));
    } catch (_) {}
  }

  Future<NotificationSoundSettings?> pickCustomAudioFile(
    NotificationSoundSettings current,
  ) async {
    final result = await FilePicker.platform.pickFiles(
      type: FileType.audio,
      withData: true,
    );
    if (result == null || result.files.isEmpty) return null;
    final picked = result.files.first;
    final name = picked.name;
    final bytes = picked.bytes;
    final path = kIsWeb ? '' : (picked.path ?? '');

    String dataUrl = '';
    String mime = 'audio/mpeg';
    final lower = name.toLowerCase();
    if (lower.endsWith('.wav')) {
      mime = 'audio/wav';
    } else if (lower.endsWith('.ogg')) {
      mime = 'audio/ogg';
    } else if (lower.endsWith('.m4a') || lower.endsWith('.aac')) {
      mime = 'audio/mp4';
    }

    if (bytes != null && bytes.isNotEmpty && bytes.length <= 1024 * 1024) {
      dataUrl = 'data:$mime;base64,${base64Encode(bytes)}';
    }

    return current.copyWith(
      homeworkNotificationsEnabled: true,
      soundPreset: 'custom',
      customSoundName: name,
      customSoundMime: mime,
      customSoundData: dataUrl,
      customSoundPath: path,
    );
  }

  Future<void> playForNotification(
    NotificationSoundSettings settings, {
    String? overridePreset,
    bool forcePreview = false,
  }) async {
    if (!forcePreview && !settings.homeworkNotificationsEnabled) return;
    final preset = (overridePreset == null || overridePreset.isEmpty)
        ? settings.soundPreset
        : overridePreset;
    if (preset == 'silent') return;

    if (testPlayHook != null) {
      await testPlayHook!(settings, preset);
      return;
    }

    try {
      _player ??= AudioPlayer();
      await _player!.stop();

      if (preset == 'custom') {
        final dataBytes = _decodeDataUrlBytes(settings.customSoundData);
        if (dataBytes != null && dataBytes.isNotEmpty) {
          await _player!.play(BytesSource(dataBytes));
          return;
        }
        if (!kIsWeb && settings.customSoundPath.isNotEmpty) {
          await _player!.play(DeviceFileSource(settings.customSoundPath));
          return;
        }
      }

      final wavBytes = buildPresetWavBytes(preset);
      await _player!.play(BytesSource(wavBytes, mimeType: 'audio/wav'));
    } catch (_) {
      try {
        await SystemSound.play(SystemSoundType.alert);
      } catch (_) {}
    }
  }

  static Uint8List? _decodeDataUrlBytes(String dataUrl) {
    final trimmed = dataUrl.trim();
    if (trimmed.isEmpty) return null;
    final idx = trimmed.indexOf('base64,');
    if (idx == -1) return null;
    try {
      return base64Decode(trimmed.substring(idx + 7));
    } catch (_) {
      return null;
    }
  }

  static Uint8List buildPresetWavBytes(String preset) {
    final List<_ToneNote> notes;
    switch (preset) {
      case 'school_bell':
        notes = const [
          _ToneNote(freq: 880.0, delaySec: 0.0, durationSec: 0.20, amplitude: 0.45),
          _ToneNote(freq: 1174.66, delaySec: 0.07, durationSec: 0.20, amplitude: 0.35),
          _ToneNote(freq: 880.0, delaySec: 0.22, durationSec: 0.25, amplitude: 0.45),
          _ToneNote(freq: 1174.66, delaySec: 0.29, durationSec: 0.28, amplitude: 0.35),
        ];
        break;
      case 'crystal_ping':
        notes = const [
          _ToneNote(freq: 1318.51, delaySec: 0.0, durationSec: 0.24, amplitude: 0.42),
          _ToneNote(freq: 1975.53, delaySec: 0.06, durationSec: 0.26, amplitude: 0.30),
        ];
        break;
      case 'soft_ding':
        notes = const [
          _ToneNote(freq: 783.99, delaySec: 0.0, durationSec: 0.24, amplitude: 0.38),
        ];
        break;
      case 'ascending_notes':
        notes = const [
          _ToneNote(freq: 523.25, delaySec: 0.0, durationSec: 0.16, amplitude: 0.36),
          _ToneNote(freq: 659.25, delaySec: 0.11, durationSec: 0.16, amplitude: 0.38),
          _ToneNote(freq: 783.99, delaySec: 0.22, durationSec: 0.25, amplitude: 0.42),
        ];
        break;
      case 'warm_chime':
      default:
        notes = const [
          _ToneNote(freq: 659.25, delaySec: 0.0, durationSec: 0.20, amplitude: 0.40),
          _ToneNote(freq: 987.77, delaySec: 0.12, durationSec: 0.28, amplitude: 0.42),
        ];
        break;
    }

    const sampleRate = 22050;
    double totalDuration = 0.3;
    for (final n in notes) {
      final end = n.delaySec + n.durationSec;
      if (end > totalDuration) totalDuration = end;
    }
    final numSamples = ((totalDuration + 0.04) * sampleRate).round();
    final pcmBytes = numSamples * 2;
    final buffer = ByteData(44 + pcmBytes);

    // RIFF WAV header
    final riff = 'RIFF'.codeUnits;
    for (var i = 0; i < 4; i++) {
      buffer.setUint8(i, riff[i]);
    }
    buffer.setUint32(4, 36 + pcmBytes, Endian.little);
    final wave = 'WAVEfmt '.codeUnits;
    for (var i = 0; i < 8; i++) {
      buffer.setUint8(8 + i, wave[i]);
    }
    buffer.setUint32(16, 16, Endian.little); // PCM chunk size
    buffer.setUint16(20, 1, Endian.little); // AudioFormat = PCM
    buffer.setUint16(22, 1, Endian.little); // Channels = Mono
    buffer.setUint32(24, sampleRate, Endian.little);
    buffer.setUint32(28, sampleRate * 2, Endian.little);
    buffer.setUint16(32, 2, Endian.little);
    buffer.setUint16(34, 16, Endian.little);
    final dataTag = 'data'.codeUnits;
    for (var i = 0; i < 4; i++) {
      buffer.setUint8(36 + i, dataTag[i]);
    }
    buffer.setUint32(40, pcmBytes, Endian.little);

    for (var i = 0; i < numSamples; i++) {
      final t = i / sampleRate;
      double mix = 0.0;
      for (final n in notes) {
        final localT = t - n.delaySec;
        if (localT >= 0 && localT <= n.durationSec) {
          final attack = localT < 0.015 ? (localT / 0.015) : 1.0;
          final decay = math.exp(-5.0 * localT / n.durationSec);
          mix += math.sin(2.0 * math.pi * n.freq * localT) * n.amplitude * attack * decay;
        }
      }
      final clamped = mix.clamp(-0.98, 0.98);
      buffer.setInt16(44 + i * 2, (clamped * 32767).round(), Endian.little);
    }

    return buffer.buffer.asUint8List();
  }
}
