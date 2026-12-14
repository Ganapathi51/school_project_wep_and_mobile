import 'dart:async';
import 'dart:convert';
import 'dart:io';
import 'package:http/http.dart' as http;
import '../config/api_config.dart';

class ApiException implements Exception {
  final int statusCode;
  final String message;
  final bool isNetworkError;

  const ApiException(
    this.statusCode,
    this.message, {
    this.isNetworkError = false,
  });

  @override
  String toString() => 'ApiException($statusCode): $message';
}

class ApiClient {
  final String baseUrl;
  final http.Client _http;
  final Duration timeout;
  String? _token;
  void Function()? onUnauthorized;

  ApiClient({
    String? baseUrl,
    http.Client? httpClient,
    this.timeout = const Duration(seconds: 15),
    this.onUnauthorized,
  })  : baseUrl = (baseUrl ?? ApiConfig.baseUrl).replaceAll(RegExp(r'/+$'), ''),
        _http = httpClient ?? http.Client();

  String? get token => _token;

  void setToken(String? token) {
    final trimmed = token?.trim();
    _token = (trimmed == null || trimmed.isEmpty) ? null : trimmed;
  }

  Uri _buildUri(String path, [Map<String, dynamic>? query]) {
    final normalizedPath = path.startsWith('/') ? path : '/$path';
    final uri = Uri.parse('$baseUrl$normalizedPath');
    if (query == null || query.isEmpty) return uri;
    final params = <String, String>{};
    query.forEach((key, value) {
      if (value != null) params[key] = value.toString();
    });
    return uri.replace(queryParameters: params.isEmpty ? null : params);
  }

  Map<String, String> _headers({bool hasBody = false}) {
    final headers = <String, String>{
      'Accept': 'application/json',
    };
    if (hasBody) {
      headers['Content-Type'] = 'application/json';
    }
    if (_token != null) {
      headers['Authorization'] = 'Bearer $_token';
    }
    return headers;
  }

  Future<Map<String, dynamic>> get(
    String path, {
    Map<String, dynamic>? query,
  }) =>
      _send('GET', path, query: query);

  Future<Map<String, dynamic>> post(
    String path, {
    Object? body,
    Map<String, dynamic>? query,
    bool suppressUnauthorizedCallback = false,
  }) =>
      _send(
        'POST',
        path,
        body: body,
        query: query,
        suppressUnauthorizedCallback: suppressUnauthorizedCallback,
      );

  Future<Map<String, dynamic>> put(
    String path, {
    Object? body,
    Map<String, dynamic>? query,
  }) =>
      _send('PUT', path, body: body, query: query);

  Future<Map<String, dynamic>> delete(
    String path, {
    Map<String, dynamic>? query,
  }) =>
      _send('DELETE', path, query: query);

  Future<Map<String, dynamic>> _send(
    String method,
    String path, {
    Object? body,
    Map<String, dynamic>? query,
    bool suppressUnauthorizedCallback = false,
  }) async {
    final uri = _buildUri(path, query);
    final hasBody = body != null;
    final headers = _headers(hasBody: hasBody);
    final encodedBody = hasBody ? jsonEncode(body) : null;

    http.Response response;
    try {
      switch (method) {
        case 'GET':
          response = await _http.get(uri, headers: headers).timeout(timeout);
          break;
        case 'POST':
          response = await _http
              .post(uri, headers: headers, body: encodedBody)
              .timeout(timeout);
          break;
        case 'PUT':
          response = await _http
              .put(uri, headers: headers, body: encodedBody)
              .timeout(timeout);
          break;
        case 'DELETE':
          response = await _http.delete(uri, headers: headers).timeout(timeout);
          break;
        default:
          throw ApiException(0, 'Unsupported HTTP method: $method');
      }
    } on TimeoutException {
      throw const ApiException(
        0,
        'Server request timed out. Please check your connection.',
        isNetworkError: true,
      );
    } on SocketException {
      throw ApiException(
        0,
        'Unable to reach server at $baseUrl. Make sure the backend is running.',
        isNetworkError: true,
      );
    } on http.ClientException catch (e) {
      throw ApiException(
        0,
        'Network error: ${e.message}',
        isNetworkError: true,
      );
    }

    if (response.statusCode == 204 || response.body.trim().isEmpty) {
      if (response.statusCode >= 200 && response.statusCode < 300) {
        return <String, dynamic>{};
      }
      throw ApiException(response.statusCode, 'Request failed (${response.statusCode}).');
    }

    dynamic decoded;
    try {
      decoded = jsonDecode(response.body);
    } catch (_) {
      decoded = null;
    }

    if (response.statusCode >= 200 && response.statusCode < 300) {
      if (decoded is Map<String, dynamic>) return decoded;
      return <String, dynamic>{'data': decoded};
    }

    if (response.statusCode == 401 && !suppressUnauthorizedCallback) {
      onUnauthorized?.call();
    }

    final message = (decoded is Map && decoded['message'] != null)
        ? decoded['message'].toString()
        : 'Request failed (${response.statusCode}).';

    throw ApiException(response.statusCode, message);
  }
}
