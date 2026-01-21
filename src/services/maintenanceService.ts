import { supabase } from '@/lib/supabase';
import { MaintenanceFormData } from '@/types/asset';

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

// Helper to map DB record to MaintenanceRecord
const mapMaintenanceRecord = (m: any): MaintenanceRecord => ({
  id: m.id,
  asset: {
    id: m.asset?.id || '',
    name: m.asset?.asset_name || '',
    code: m.asset?.new_code || '',
    deviceId: m.asset?.device_id || ''
  },
  dateOfRepair: m.date,
  // Fallback for typeOfRepair as schema stores description, not FK
  typeOfRepair: { id: 'manual', name: m.description || 'Unknown' },
  remarks: m.description,
  repairPersonnel: m.technician,
  createdAt: m.created_at,
  updatedAt: m.created_at // fallback
});

class MaintenanceService {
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
    let query = supabase.from('maintenance_records').select(`
      *,
      asset:assets(id, asset_name, new_code, device_id)
    `, { count: 'exact' });

    // Apply filters
    if (filters.asset) {
      // Filter by asset ID or text. Complex in Supabase without full text search setup.
      // We will filter by ID if it looks like UUID, else we might not be able to filter efficiently on joined name.
      // For MVP, if filter.asset is provided, we can try to filter on asset_id if it's a UUID.
      // If it's a search string, we'll have to rely on client side or specific logic.
      // The mock did: id === filters.asset || name.includes(filters.asset)
      // Here, let's assume filtering by asset_id (common case)
      if (/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(filters.asset)) {
        query = query.eq('asset_id', filters.asset);
      }
    }

    if (filters.personnel) {
      query = query.ilike('technician', `%${filters.personnel}%`);
    }
    if (filters.startDate) {
      query = query.gte('date', filters.startDate);
    }
    if (filters.endDate) {
      query = query.lte('date', filters.endDate);
    }

    // Pagination
    const page = filters.page || 1;
    const limit = filters.limit || 10;
    const from = (page - 1) * limit;
    const to = from + limit - 1;

    query = query.range(from, to).order('date', { ascending: false });

    const { data, count, error } = await query;
    if (error) throw new Error(error.message);

    let records = data.map(mapMaintenanceRecord);

    // Client-side filter for Asset Name if provided and not handled by DB (since we can't easily ILIKE joined table)
    if (filters.asset && !/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(filters.asset)) {
      records = records.filter(r => r.asset.name.toLowerCase().includes(filters.asset!.toLowerCase()));
    }

    // Client-side filter for Type (Description)
    if (filters.type) {
      records = records.filter(r => r.typeOfRepair.name === filters.type);
    }

    const totalRecords = count || 0;
    const totalPages = Math.ceil(totalRecords / limit);

    return {
      maintenances: records,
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
    const { data, count, error } = await supabase
      .from('maintenance_records')
      .select(`
          *,
          asset:assets(id, asset_name, new_code)
        `, { count: 'exact' })
      .eq('asset_id', assetId)
      .order('date', { ascending: false });

    if (error) throw new Error(error.message);

    const records = data.map(mapMaintenanceRecord);

    // Get asset details from the first record or fetch separately if no records
    let assetDetails = records.length > 0 ? records[0].asset : null;
    if (!assetDetails) {
      const { data: a } = await supabase.from('assets').select('id, asset_name, new_code').eq('id', assetId).single();
      if (a) assetDetails = { id: a.id, name: a.asset_name, code: a.new_code, deviceId: '' };
      else throw new Error('Asset not found');
    }

    return {
      asset: {
        id: assetDetails.id,
        name: assetDetails.name,
        code: assetDetails.code
      },
      maintenances: records,
      totalRecords: count || 0
    };
  }

  // Get maintenance record by ID
  async getMaintenanceById(id: string): Promise<MaintenanceRecord> {
    const { data, error } = await supabase
      .from('maintenance_records')
      .select(`
          *,
          asset:assets(id, asset_name, new_code, device_id)
        `)
      .eq('id', id)
      .single();

    if (error) throw new Error(error.message);
    return mapMaintenanceRecord(data);
  }

  // Create new maintenance record
  async createMaintenance(maintenanceData: {
    asset: string;
    dateOfRepair: string;
    typeOfRepair: string;
    remarks?: string;
    repairPersonnel: string;
  }): Promise<MaintenanceRecord> {
    const { data, error } = await supabase.from('maintenance_records').insert([{
      asset_id: maintenanceData.asset,
      date: maintenanceData.dateOfRepair,
      description: maintenanceData.remarks || maintenanceData.typeOfRepair, // Map remarks/type
      technician: maintenanceData.repairPersonnel,
      cost: 0 // Default cost
    }]).select(`
          *,
          asset:assets(id, asset_name, new_code, device_id)
    `).single();

    if (error) throw new Error(error.message);
    return mapMaintenanceRecord(data);
  }

  // Update maintenance record
  async updateMaintenance(id: string, maintenanceData: Partial<{
    asset: string;
    dateOfRepair: string;
    typeOfRepair: string;
    remarks?: string;
    repairPersonnel: string;
  }>): Promise<MaintenanceRecord> {
    const updates: any = {};
    if (maintenanceData.dateOfRepair) updates.date = maintenanceData.dateOfRepair;
    if (maintenanceData.repairPersonnel) updates.technician = maintenanceData.repairPersonnel;
    if (maintenanceData.remarks) updates.description = maintenanceData.remarks;
    // Note: typeOfRepair logic is illustrative as schema uses description

    const { data, error } = await supabase.from('maintenance_records')
      .update(updates)
      .eq('id', id)
      .select(`
          *,
          asset:assets(id, asset_name, new_code, device_id)
        `).single();

    if (error) throw new Error(error.message);
    return mapMaintenanceRecord(data);
  }

  // Delete maintenance record
  async deleteMaintenance(id: string): Promise<void> {
    const { error } = await supabase.from('maintenance_records').delete().eq('id', id);
    if (error) throw new Error(error.message);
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
    // For MVP, we fetch all (with limit) or aggregated data.
    // Fetching basic stats efficiently requires tailored queries.
    // We'll do a simple fetch of recent records and counts.

    // Total records
    const { count: totalRecords } = await supabase.from('maintenance_records').select('*', { count: 'exact', head: true });

    // Recent repairs (last 30 days)
    const lastMonth = new Date();
    lastMonth.setMonth(lastMonth.getMonth() - 1);
    const { count: recentRepairs } = await supabase.from('maintenance_records')
      .select('*', { count: 'exact', head: true })
      .gte('date', lastMonth.toISOString());

    // Top Repair Types (group by description/type)
    // Supabase JS doesn't support GROUP BY well. We'll fetch latest 100 records and aggregate.
    const { data: records } = await supabase.from('maintenance_records').select('description, technician').limit(100);

    const repairTypeCount: { [key: string]: number } = {};
    const personnelCount: { [key: string]: number } = {};

    (records || []).forEach(r => {
      const type = r.description || 'Unknown';
      repairTypeCount[type] = (repairTypeCount[type] || 0) + 1;
      personnelCount[r.technician] = (personnelCount[r.technician] || 0) + 1;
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
      totalRecords: totalRecords || 0,
      recentRepairs: recentRepairs || 0,
      topRepairTypes,
      topPersonnel
    };
  }
}

// Export singleton instance
export const maintenanceService = new MaintenanceService();
export default maintenanceService;