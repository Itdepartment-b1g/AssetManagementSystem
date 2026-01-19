import * as XLSX from 'xlsx';
import { assetService } from './assetService';
import { employeeService } from './employeeService';
import { departmentService } from './departmentService';
import { conditionService } from './conditionService';
import { locationService } from './locationService';
import { legendService } from './legendService';
import { Asset } from '@/types/asset';
import { Employee, Department, ConditionOption, Location, Legend } from '@/types/employee';

export class ExportService {
  /**
   * Export all data to Excel file with separate sheets
   */
  static async exportAllDataToExcel(): Promise<void> {
    try {
      // Show loading indicator
      const loadingToast = document.createElement('div');
      loadingToast.className = 'fixed top-4 right-4 bg-blue-500 text-white p-4 rounded shadow-lg z-50';
      loadingToast.innerHTML = `
        <div class="flex items-center gap-2">
          <div class="animate-spin rounded-full h-4 w-4 border-b-2 border-white"></div>
          <span>Exporting data...</span>
        </div>
      `;
      document.body.appendChild(loadingToast);

      // Fetch all data in parallel
      const [
        assets,
        employees,
        departments,
        conditions,
        locations,
        legends
      ] = await Promise.all([
        assetService.getAllAssets(),
        employeeService.getAllEmployees(),
        departmentService.getAllDepartments(),
        conditionService.getAllConditions(),
        locationService.getAllLocations(),
        legendService.getAllLegends()
      ]);

      // Filter disposed assets
      const disposedAssets = assets.filter(asset => asset.isDisposed);
      const activeAssets = assets.filter(asset => !asset.isDisposed);

      // Create a new workbook
      const workbook = XLSX.utils.book_new();

      // Add Asset Identification sheet
      const assetSheet = this.createAssetSheet(activeAssets);
      XLSX.utils.book_append_sheet(workbook, assetSheet, 'Asset Identification');

      // Add Asset Disposal sheet
      const disposalSheet = this.createDisposalSheet(disposedAssets);
      XLSX.utils.book_append_sheet(workbook, disposalSheet, 'Asset Disposal');

      // Add Employee sheet
      const employeeSheet = this.createEmployeeSheet(employees);
      XLSX.utils.book_append_sheet(workbook, employeeSheet, 'Employees');

      // Add Department sheet
      const departmentSheet = this.createDepartmentSheet(departments);
      XLSX.utils.book_append_sheet(workbook, departmentSheet, 'Departments');

      // Add Condition sheet
      const conditionSheet = this.createConditionSheet(conditions);
      XLSX.utils.book_append_sheet(workbook, conditionSheet, 'Conditions');

      // Add Location sheet
      const locationSheet = this.createLocationSheet(locations);
      XLSX.utils.book_append_sheet(workbook, locationSheet, 'Locations');

      // Add Legend sheet
      const legendSheet = this.createLegendSheet(legends);
      XLSX.utils.book_append_sheet(workbook, legendSheet, 'Legends');

      // Generate filename with current date
      const now = new Date();
      const dateStr = now.toISOString().split('T')[0];
      const timeStr = now.toLocaleTimeString('en-US', { hour12: false }).replace(/:/g, '-');
      const filename = `Asset_Management_Export_${dateStr}_${timeStr}.xlsx`;

      // Save the file
      XLSX.writeFile(workbook, filename);

      // Remove loading indicator
      document.body.removeChild(loadingToast);

      // Show success message
      const successToast = document.createElement('div');
      successToast.className = 'fixed top-4 right-4 bg-green-500 text-white p-4 rounded shadow-lg z-50';
      successToast.innerHTML = `
        <div class="flex items-center gap-2">
          <div class="w-4 h-4 rounded-full bg-green-600 flex items-center justify-center">
            <svg class="w-3 h-3 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M5 13l4 4L19 7"></path>
            </svg>
          </div>
          <span>Export completed successfully!</span>
        </div>
      `;
      document.body.appendChild(successToast);

      // Remove success toast after 3 seconds
      setTimeout(() => {
        if (document.body.contains(successToast)) {
          document.body.removeChild(successToast);
        }
      }, 3000);

    } catch (error) {
      console.error('Export failed:', error);
      
      // Show error message
      const errorToast = document.createElement('div');
      errorToast.className = 'fixed top-4 right-4 bg-red-500 text-white p-4 rounded shadow-lg z-50';
      errorToast.innerHTML = `
        <div class="flex items-center gap-2">
          <div class="w-4 h-4 rounded-full bg-red-600 flex items-center justify-center">
            <svg class="w-3 h-3 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M6 18L18 6M6 6l12 12"></path>
            </svg>
          </div>
          <span>Export failed. Please try again.</span>
        </div>
      `;
      document.body.appendChild(errorToast);

      // Remove error toast after 5 seconds
      setTimeout(() => {
        if (document.body.contains(errorToast)) {
          document.body.removeChild(errorToast);
        }
      }, 5000);
    }
  }

  /**
   * Create Asset Identification sheet
   */
  private static createAssetSheet(assets: Asset[]): XLSX.WorkSheet {
    const data = assets.map(asset => ({
      'Asset Code': asset.newCode,
      'Asset Name': asset.assetName,
      'Device ID': asset.deviceId,
      'Asset Type': asset.assetType,
      'Purchase Date': asset.purchaseDate ? new Date(asset.purchaseDate).toLocaleDateString() : '',
      'Vendor Name': asset.vendorName,
      'Cost Value': asset.costValue,
      'Current Condition': asset.currentCondition,
      'Status': asset.status,
      'Department': asset.department,
      'Location': asset.location,
      'Originally Issued To': asset.originallyIssuedTo,
      'Currently Issued To': asset.currentlyIssuedTo,
      'Date of Issue': asset.dateOfIssue ? new Date(asset.dateOfIssue).toLocaleDateString() : '',
      'Condition at Assignment': asset.conditionAtAssignment,
      'Legend': asset.legend,
      'Remarks': asset.remarks,
      'Maintenance Records': asset.maintenanceHistory?.length || 0
    }));

    return XLSX.utils.json_to_sheet(data);
  }

  /**
   * Create Asset Disposal sheet
   */
  private static createDisposalSheet(disposedAssets: Asset[]): XLSX.WorkSheet {
    const data = disposedAssets.map(asset => ({
      'Asset Code': asset.newCode,
      'Asset Name': asset.assetName,
      'Device ID': asset.deviceId,
      'Asset Type': asset.assetType,
      'Purchase Date': asset.purchaseDate ? new Date(asset.purchaseDate).toLocaleDateString() : '',
      'Original Cost': asset.costValue,
      'Disposal Date': asset.disposalDate ? new Date(asset.disposalDate).toLocaleDateString() : '',
      'Disposal Method': asset.disposalMethod,
      'Disposal Value': asset.disposalValue || 0,
      'Disposal Reason': asset.disposalReason,
      'Approved By': asset.disposalApprovedBy,
      'Disposal Legend': asset.disposalLegend,
      'Department': asset.department,
      'Location': asset.location,
      'Last Issued To': asset.currentlyIssuedTo,
      'Years of Service': asset.disposalDate && asset.purchaseDate ? 
        Math.floor((new Date(asset.disposalDate).getTime() - new Date(asset.purchaseDate).getTime()) / (365.25 * 24 * 60 * 60 * 1000)) : 0,
      'Value Recovery %': asset.costValue ? Math.round(((asset.disposalValue || 0) / asset.costValue) * 100) : 0
    }));

    return XLSX.utils.json_to_sheet(data);
  }

  /**
   * Create Employee sheet
   */
  private static createEmployeeSheet(employees: Employee[]): XLSX.WorkSheet {
    const data = employees.map(employee => ({
      'Employee ID': employee.id,
      'Name': employee.name,
      'Email': employee.email,
      'Contact': employee.contact,
      'Department': employee.department?.name || '',
      'Created Date': employee.createdAt ? new Date(employee.createdAt).toLocaleDateString() : '',
      'Updated Date': employee.updatedAt ? new Date(employee.updatedAt).toLocaleDateString() : ''
    }));

    return XLSX.utils.json_to_sheet(data);
  }

  /**
   * Create Department sheet
   */
  private static createDepartmentSheet(departments: Department[]): XLSX.WorkSheet {
    const data = departments.map(dept => ({
      'Department ID': dept.id,
      'Department Name': dept.name,
      'Status': dept.active ? 'Active' : 'Inactive'
    }));

    return XLSX.utils.json_to_sheet(data);
  }

  /**
   * Create Condition sheet
   */
  private static createConditionSheet(conditions: ConditionOption[]): XLSX.WorkSheet {
    const data = conditions.map(condition => ({
      'Condition ID': condition.id,
      'Condition Name': condition.name,
      'Status': condition.active ? 'Active' : 'Inactive'
    }));

    return XLSX.utils.json_to_sheet(data);
  }

  /**
   * Create Location sheet
   */
  private static createLocationSheet(locations: Location[]): XLSX.WorkSheet {
    const data = locations.map(location => ({
      'Location ID': location.id,
      'Location Name': location.name,
      'Parent Location': location.parentId ? locations.find(l => l.id === location.parentId)?.name || location.parentId : '',
      'Status': location.active ? 'Active' : 'Inactive'
    }));

    return XLSX.utils.json_to_sheet(data);
  }

  /**
   * Create Legend sheet
   */
  private static createLegendSheet(legends: Legend[]): XLSX.WorkSheet {
    const data = legends.map(legend => ({
      'Legend ID': legend.id,
      'Legend Name': legend.name,
      'Color': legend.color,
      'Status': legend.active ? 'Active' : 'Inactive'
    }));

    return XLSX.utils.json_to_sheet(data);
  }
}

export default ExportService; 