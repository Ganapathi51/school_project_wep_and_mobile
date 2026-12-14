import 'package:jhschool_admin/modules/admin/services/admin_service.dart';
import 'package:jhschool_admin/services/api_client.dart';

/// API facade scoped for School Owner (Super Admin) multi-branch operations.
class SuperAdminService {
  final AdminService _adminService;

  SuperAdminService(ApiClient client, {AdminService? adminService})
      : _adminService = adminService ?? AdminService(client);

  Future<List<AdminBranchItem>> fetchBranches() =>
      _adminService.fetchBranches();

  Future<AdminSummaryData> fetchGlobalSummary({String branchId = 'all'}) =>
      _adminService.fetchReportSummary(branchId: branchId);

  Future<Map<String, dynamic>> fetchSettingsBootstrap() =>
      _adminService.fetchSettingsBootstrap();
}
