import 'package:jhschool/services/api_client.dart';

class LeaveService {
  final ApiClient _client;

  LeaveService(this._client);

  Future<Map<String, dynamic>> fetchLeaveBootstrap({
    String status = 'all',
    String branchId = 'all',
  }) async {
    return _client.get(
      '/leave-requests/bootstrap',
      query: {
        'status': status,
        'branchId': branchId,
      },
    );
  }

  Future<Map<String, dynamic>> createLeaveRequest(
    Map<String, dynamic> payload,
  ) async {
    return _client.post('/leave-requests', body: payload);
  }

  Future<Map<String, dynamic>> reviewLeaveRequest({
    required String id,
    required String action,
    String reviewRemarks = '',
  }) async {
    return _client.put(
      '/leave-requests/${Uri.encodeComponent(id)}/review',
      body: {
        'action': action,
        if (reviewRemarks.isNotEmpty) 'reviewRemarks': reviewRemarks,
      },
    );
  }

  Future<void> deleteLeaveRequest(String id) async {
    await _client.delete('/leave-requests/${Uri.encodeComponent(id)}');
  }
}
