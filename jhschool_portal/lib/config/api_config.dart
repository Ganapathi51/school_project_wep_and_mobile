class ApiConfig {
  static const String _defaultBaseUrl =
      'https://phpstack-1694295-6816855.cloudwaysapps.com/backend/api';
  static const String _envBaseUrl = String.fromEnvironment('API_BASE_URL');
  static const String _envShowDemo = String.fromEnvironment('SHOW_DEMO_LOGIN');

  /// Base URL for the JH School Express API (`/api`).
  ///
  /// Defaults to the live Cloudways backend; override at build/run time with:
  /// `flutter run --dart-define=API_BASE_URL=http://<LAN-IP>:3001/api`
  static String get baseUrl {
    if (_envBaseUrl.isNotEmpty) {
      return _normalize(_envBaseUrl);
    }
    return _normalize(_defaultBaseUrl);
  }

  static bool get isLiveHttps => baseUrl.toLowerCase().startsWith('https://');

  static bool get showDemoLogin {
    if (_envShowDemo.isNotEmpty) {
      return _envShowDemo.toLowerCase() == 'true';
    }
    return !isLiveHttps;
  }

  static String _normalize(String url) {
    final trimmed = url.trim().replaceAll(RegExp(r'/+$'), '');
    return trimmed.endsWith('/api') ? trimmed : '$trimmed/api';
  }
}
