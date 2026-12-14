import '../models/models.dart';
import 'api_client.dart';

class LoginResult {
  final AuthUser user;
  final String token;
  final int? expiresAt;

  const LoginResult({
    required this.user,
    required this.token,
    this.expiresAt,
  });
}

class AuthService {
  final ApiClient _client;

  AuthService(this._client);

  Future<LoginResult> login({
    required String email,
    required String password,
  }) async {
    final data = await _client.post(
      '/auth/login',
      body: {
        'email': email.trim(),
        'password': password,
      },
      suppressUnauthorizedCallback: true,
    );

    final userJson = data['user'];
    final token = (data['token'] ?? '').toString();
    if (userJson is! Map<String, dynamic> || token.isEmpty) {
      throw const ApiException(500, 'Invalid login response from server.');
    }

    final user = AuthUser.fromJson(userJson);
    _client.setToken(token);

    return LoginResult(
      user: user,
      token: token,
      expiresAt: (data['expiresAt'] as num?)?.toInt(),
    );
  }

  Future<AuthUser> me() async {
    final data = await _client.get('/auth/me');
    final userJson = data['user'];
    if (userJson is! Map<String, dynamic>) {
      throw const ApiException(500, 'Invalid user profile response.');
    }
    return AuthUser.fromJson(userJson);
  }

  Future<void> logout() async {
    try {
      await _client.post('/auth/logout', suppressUnauthorizedCallback: true);
    } finally {
      _client.setToken(null);
    }
  }

  Future<bool> checkHealth() async {
    try {
      final data = await _client.get('/health');
      return data['status'] == 'ok';
    } catch (_) {
      return false;
    }
  }
}
