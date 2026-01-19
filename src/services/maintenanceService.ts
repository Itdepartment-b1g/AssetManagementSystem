import { MaintenanceFormData } from '@/types/asset';
import { mockAssets } from './mockData';

export interface MaintenanceRecord {
  id: string;
  asset: {
    id: string;
    name: string;
    code: string;
    deviceId: string;
  };
  dateOfRepair: string;
  typeOfRepair: {
    id: string;
    name: string;
  };
  remarks?: string;
  repairPersonnel: string;
  createdAt: string;
  updatedAt: string;
}

export interface MaintenanceResponse {
  maintenances: MaintenanceRecord[];
  pagination?: {
    currentPage: number;
    totalPages: number;
    totalRecords: number;
    recordsPerPage: number;
    hasNextPage: boolean;
    hasPrevPage: boolean;
  };
}

export interface AssetMaintenanceResponse {
  asset: {
    id: string;
    name: string;
    code: string;
  };
  maintenances: MaintenanceRecord[];
  totalRecords: number;
}

interface ApiResponse<T> {
  success: boolean;
  message: string;
  data: T;
  error?: string;
}

class MaintenanceService {
  // Helper to get all maintenance records from all assets
  private getAllMockMaintenanceRecords(): MaintenanceRecord[] {
    const allRecords: MaintenanceRecord[] = [];
    mockAssets.forEach(asset => {
      if (asset.maintenanceHistory) {
        asset.maintenanceHistory.forEach(record => {
          // Need to reconstruct the full record structure expected by UI
          // mockData might have simplified structure, so we adapt it
          const fullRecord: MaintenanceRecord = {
            id: record.id,
            asset: {
              id: asset.id,
              name: asset.assetName,
              code: asset.newCode,
              deviceId: asset.deviceId
            },
            dateOfRepair: record.dateOfRepair,
            typeOfRepair: record.typeOfRepair || { id: 'unknown', name: 'Unknown' },
            remarks: record.remarks,
            repairPersonnel: record.repairPersonnel,
            createdAt: record.createdAt || new Date().toISOString(),
            updatedAt: new Date().toISOString()
          };
          allRecords.push(fullRecord);
        });
      }
    });
    return allRecords;
  }

  // Get all maintenance records with filters
  async getAllMaintenance(filters: {
    asset?: string;
    type?: string;
    personnel?: string;
    startDate?: string;
    endDate?: string;
    page?: number;
    limit?: number;
  } = {}): Promise<MaintenanceResponse> {
    await new Promise(resolve => setTimeout(resolve, 500));

    let records = this.getAllMockMaintenanceRecords();

    // Apply filters
    if (filters.asset) {
      records = records.filter(r => r.asset.id === filters.asset || r.asset.name.includes(filters.asset!));
    }
    if (filters.type) {
      records = records.filter(r => r.typeOfRepair.name === filters.type); // Simplistic match
    }
    if (filters.personnel) {
      records = records.filter(r => r.repairPersonnel.toLowerCase().includes(filters.personnel!.toLowerCase()));
    }
    if (filters.startDate) {
      records = records.filter(r => new Date(r.dateOfRepair) >= new Date(filters.startDate!));
    }
    if (filters.endDate) {
      records = records.filter(r => new Date(r.dateOfRepair) <= new Date(filters.endDate!));
    }

    // Pagination
    const page = filters.page || 1;
    const limit = filters.limit || 10;
    const totalRecords = records.length;
    const totalPages = Math.ceil(totalRecords / limit);

    const startIndex = (page - 1) * limit;
    const paginatedRecords = records.slice(startIndex, startIndex + limit);

    return {
      maintenances: paginatedRecords,
      pagination: {
        currentPage: page,
        totalPages,
        totalRecords,
        recordsPerPage: limit,
        hasNextPage: page < totalPages,
        hasPrevPage: page > 1
      }
    };
  }

  // Get maintenance history for specific asset
  async getAssetMaintenanceHistory(assetId: string): Promise<AssetMaintenanceResponse> {
    await new Promise(resolve => setTimeout(resolve, 300));

    const asset = mockAssets.find(a => a.id === assetId || a._id === assetId);
    if (!asset) throw new Error('Asset not found');

    const records = this.getAllMockMaintenanceRecords().filter(r => r.asset.id === asset.id);

    return {
      asset: {
        id: asset.id,
        name: asset.assetName,
        code: asset.newCode
      },
      maintenances: records,
      totalRecords: records.length
    };
  }

  // Get maintenance record by ID
  async getMaintenanceById(id: string): Promise<MaintenanceRecord> {
    await new Promise(resolve => setTimeout(resolve, 300));
    const records = this.getAllMockMaintenanceRecords();
    const record = records.find(r => r.id === id);
    if (!record) throw new Error('Maintenance record not found');
    return record;
  }

  // Create new maintenance record
  async createMaintenance(maintenanceData: {
    asset: string;
    dateOfRepair: string;
    typeOfRepair: string;
    remarks?: string;
    repairPersonnel: string;
  }): Promise<MaintenanceRecord> {
    await new Promise(resolve => setTimeout(resolve, 600));

    const assetIndex = mockAssets.findIndex(a => a.id === maintenanceData.asset || a._id === maintenanceData.asset);
    if (assetIndex === -1) throw new Error('Asset not found');

    const newRecordId = `maint-${Date.now()}`;
    const newHistoryItem = {
      id: newRecordId,
      dateOfRepair: maintenanceData.dateOfRepair,
      typeOfRepair: { id: 'mock-type-id', name: maintenanceData.typeOfRepair }, // Mocking type object
      remarks: maintenanceData.remarks,
      repairPersonnel: maintenanceData.repairPersonnel,
      createdAt: new Date().toISOString()
    };

    if (!mockAssets[assetIndex].maintenanceHistory) {
      mockAssets[assetIndex].maintenanceHistory = [];
    }

    // Check if we need to update asset status? Maintenance usually puts asset mostly in Repairing often?
    // But backend logic handles it.
    // For now we just push the history.

    // Note: TypeScript conflict might occur if mockAssets type is strict about maintenanceHistory items
    // In mockData.ts, maintenanceHistory is inside Asset type.
    // We assume it accepts objects compatible with what we push.
    (mockAssets[assetIndex].maintenanceHistory as any[]).push(newHistoryItem);

    const asset = mockAssets[assetIndex];
    return {
      id: newRecordId,
      asset: {
        id: asset.id,
        name: asset.assetName,
        code: asset.newCode,
        deviceId: asset.deviceId
      },
      dateOfRepair: maintenanceData.dateOfRepair,
      typeOfRepair: { id: 'mock-type-id', name: maintenanceData.typeOfRepair },
      remarks: maintenanceData.remarks,
      repairPersonnel: maintenanceData.repairPersonnel,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString()
    };
  }

  // Update maintenance record
  async updateMaintenance(id: string, maintenanceData: Partial<{
    asset: string;
    dateOfRepair: string;
    typeOfRepair: string;
    remarks?: string;
    repairPersonnel: string;
  }>): Promise<MaintenanceRecord> {
    await new Promise(resolve => setTimeout(resolve, 500));

    // Find asset containing this record
    let foundAssetIndex = -1;
    let foundRecordIndex = -1;

    mockAssets.some((asset, aIdx) => {
      if (asset.maintenanceHistory) {
        const rIdx = asset.maintenanceHistory.findIndex(r => r.id === id);
        if (rIdx !== -1) {
          foundAssetIndex = aIdx;
          foundRecordIndex = rIdx;
          return true;
        }
      }
      return false;
    });

    if (foundAssetIndex === -1) throw new Error('Maintenance record not found');

    const record = mockAssets[foundAssetIndex].maintenanceHistory[foundRecordIndex];
    const updatedRecord = {
      ...record,
      ...maintenanceData,
      // If typeOfRepair is string, convert to object if needed, but mockData handles what it handles
      typeOfRepair: maintenanceData.typeOfRepair ? { id: 'mock-updated', name: maintenanceData.typeOfRepair } : record.typeOfRepair
    };

    mockAssets[foundAssetIndex].maintenanceHistory[foundRecordIndex] = updatedRecord;

    const asset = mockAssets[foundAssetIndex];
    return {
      id: record.id,
      asset: {
        id: asset.id,
        name: asset.assetName,
        code: asset.newCode,
        deviceId: asset.deviceId
      },
      dateOfRepair: updatedRecord.dateOfRepair,
      typeOfRepair: updatedRecord.typeOfRepair,
      remarks: updatedRecord.remarks,
      repairPersonnel: updatedRecord.repairPersonnel,
      createdAt: updatedRecord.createdAt,
      updatedAt: new Date().toISOString()
    };
  }

  // Delete maintenance record
  async deleteMaintenance(id: string): Promise<void> {
    await new Promise(resolve => setTimeout(resolve, 500));

    mockAssets.forEach(asset => {
      if (asset.maintenanceHistory) {
        asset.maintenanceHistory = asset.maintenanceHistory.filter(r => r.id !== id);
      }
    });
  }

  // Format maintenance record for display
  static formatMaintenanceRecord(maintenance: MaintenanceRecord): {
    id: string;
    assetName: string;
    assetCode: string;
    dateOfRepair: string;
    typeOfRepair: string;
    repairPersonnel: string;
    remarks: string;
    formattedDate: string;
  } {
    return {
      id: maintenance.id,
      assetName: maintenance.asset.name,
      assetCode: maintenance.asset.code,
      dateOfRepair: maintenance.dateOfRepair,
      typeOfRepair: maintenance.typeOfRepair.name,
      repairPersonnel: maintenance.repairPersonnel,
      remarks: maintenance.remarks || 'No remarks',
      formattedDate: new Date(maintenance.dateOfRepair).toLocaleDateString()
    };
  }

  // Get maintenance stats
  async getMaintenanceStats(): Promise<{
    totalRecords: number;
    recentRepairs: number;
    topRepairTypes: Array<{ type: string; count: number }>;
    topPersonnel: Array<{ personnel: string; count: number }>;
  }> {
    await new Promise(resolve => setTimeout(resolve, 500));

    const records = this.getAllMockMaintenanceRecords();
    const totalRecords = records.length;
    const lastMonth = new Date();
    lastMonth.setMonth(lastMonth.getMonth() - 1);

    const recentRepairs = records.filter(
      record => new Date(record.dateOfRepair) >= lastMonth
    ).length;

    // Count repair types
    const repairTypeCount: { [key: string]: number } = {};
    const personnelCount: { [key: string]: number } = {};

    records.forEach(record => {
      const type = record.typeOfRepair.name;
      const personnel = record.repairPersonnel;

      repairTypeCount[type] = (repairTypeCount[type] || 0) + 1;
      personnelCount[personnel] = (personnelCount[personnel] || 0) + 1;
    });

    const topRepairTypes = Object.entries(repairTypeCount)
      .map(([type, count]) => ({ type, count }))
      .sort((a, b) => b.count - a.count)
      .slice(0, 5);

    const topPersonnel = Object.entries(personnelCount)
      .map(([personnel, count]) => ({ personnel, count }))
      .sort((a, b) => b.count - a.count)
      .slice(0, 5);

    return {
      totalRecords,
      recentRepairs,
      topRepairTypes,
      topPersonnel
    };
  }
}

// Export singleton instance
export const maintenanceService = new MaintenanceService(); 