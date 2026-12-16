import 'dart:convert';
import 'package:flutter/material.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:http/http.dart' as http;
import 'package:http/testing.dart';
import 'package:shared_preferences/shared_preferences.dart';
import 'package:jhschool/services/api_client.dart';
import 'package:jhschool/services/notification_sound_service.dart';
import 'package:jhschool/state/app_state.dart';
import 'package:jhschool/widgets/notification_sheet.dart';

void main() {
  setUp(() {
    SharedPreferences.setMockInitialValues({});
    NotificationSoundService.instance.testPlayHook = null;
  });

  tearDown(() {
    NotificationSoundService.instance.testPlayHook = null;
  });

  test('buildPresetWavBytes generates valid RIFF WAVE buffers for presets', () {
    for (final preset in const [
      'warm_chime',
      'school_bell',
      'crystal_ping',
      'soft_ding',
      'ascending_notes',
    ]) {
      final bytes = NotificationSoundService.buildPresetWavBytes(preset);
      expect(bytes.length, greaterThan(44));
      expect(String.fromCharCodes(bytes.sublist(0, 4)), 'RIFF');
      expect(String.fromCharCodes(bytes.sublist(8, 12)), 'WAVE');
    }
  });

  test('AppState maps homework notifications, plays custom sound on newly arrived homework, and persists settings', () async {
    int pollCount = 0;
    Map<String, dynamic> serverSound = {
      'homeworkNotificationsEnabled': true,
      'soundPreset': 'school_bell',
      'customSoundName': '',
      'customSoundMime': '',
      'customSoundData': '',
    };

    final mockHttp = MockClient((request) async {
      final path = request.url.path;
      if (path.endsWith('/auth/login')) {
        return http.Response(
          jsonEncode({
            'token': 'stu_tok',
            'user': {
              'id': 9,
              'email': 'student@jhschool.local',
              'role': 'student',
              'displayName': 'Ayaan Ahmed (Student)',
              'branchId': '1',
              'studentId': 'JH-2026-001',
            },
          }),
          200,
          headers: {'content-type': 'application/json'},
        );
      }
      if (path.endsWith('/notifications/sound-settings') && request.method == 'GET') {
        return http.Response(
          jsonEncode({'settings': serverSound}),
          200,
          headers: {'content-type': 'application/json'},
        );
      }
      if (path.endsWith('/notifications/sound-settings') && request.method == 'PUT') {
        serverSound = jsonDecode(request.body) as Map<String, dynamic>;
        return http.Response(
          jsonEncode({'settings': serverSound}),
          200,
          headers: {'content-type': 'application/json'},
        );
      }
      if (path.endsWith('/notifications') && request.method == 'GET') {
        pollCount++;
        final list = [
          {
            'id': 'NTF-OLD-1',
            'title': 'Fee Payment Reminder',
            'message': 'Term fee pending',
            'type': 'fee',
            'isRead': false,
            'time': 'Yesterday',
          },
          if (pollCount >= 2)
            {
              'id': 'NTF-HW-NEW',
              'title': 'New Homework: Mathematics',
              'message': 'Algebra Worksheet assigned',
              'type': 'homework',
              'category': 'homework_assigned',
              'soundPreset': 'custom',
              'customSoundName': 'bell.mp3',
              'isRead': false,
              'time': 'Just now',
            },
        ];
        return http.Response(
          jsonEncode({'notifications': list}),
          200,
          headers: {'content-type': 'application/json'},
        );
      }
      return http.Response('{}', 200, headers: {'content-type': 'application/json'});
    });

    final playedEvents = <String>[];
    NotificationSoundService.instance.testPlayHook = (settings, preset) async {
      playedEvents.add('$preset:${settings.customSoundName}');
    };

    final state = AppState(apiClient: ApiClient(httpClient: mockHttp));
    await state.loginWithCredentials(
      email: 'student@jhschool.local',
      password: 'pass',
      rememberMe: false,
    );
    await Future<void>.delayed(Duration.zero);

    // Initial load has no homework notification yet -> no sound played.
    expect(playedEvents, isEmpty);
    expect(state.soundSettings.soundPreset, 'school_bell');

    // Update to a custom uploaded audio sound and save.
    await state.updateNotificationSoundSettings(
      state.soundSettings.copyWith(
        soundPreset: 'custom',
        customSoundName: 'my_chime.wav',
        customSoundMime: 'audio/wav',
        customSoundData: 'data:audio/wav;base64,UklGRg==',
      ),
    );
    expect(state.soundSettings.displayLabel, 'my_chime.wav');

    // Second refresh receives new unread homework notification -> plays custom sound once.
    await state.refreshNotifications();
    expect(playedEvents, ['custom:my_chime.wav']);
    expect(state.notifications.any((n) => n.type == 'homework' && n.id == 'NTF-HW-NEW'), isTrue);

    // Third refresh with same notification already seen -> does not replay sound.
    await state.refreshNotifications();
    expect(playedEvents.length, 1);

    state.dispose();
  });

  testWidgets('NotificationSheet renders custom sound bar and opens sound picker', (tester) async {
    final state = AppState();
    await tester.pumpWidget(
      MaterialApp(
        home: Scaffold(
          body: NotificationSheet(state: state),
        ),
      ),
    );
    await tester.pumpAndSettle();

    expect(find.text('Custom Sound'), findsOneWidget);
    expect(find.text('Sound: Warm Chime (Default)'), findsOneWidget);

    await tester.tap(find.text('Custom Sound'));
    await tester.pumpAndSettle();

    expect(find.text('Homework Notification Sound'), findsOneWidget);
    expect(find.text('Pick Custom Audio File'), findsOneWidget);
    expect(find.text('School Bell'), findsOneWidget);
  });
}
