import { supabase } from '@/lib/supabase';
import { Asset, AssetDisposal, MaintenanceRecord, AssetDisposalRequest } from '@/types/asset';
import { getCurrentUser, hasRole } from '@/components/LoginForm';

// Helper to validate UUID
const isUUID = (str: string) => /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(str);

// Helper to get ID from Name (or return ID if already UUID)
async function resolveId(table: string, value: string | undefined | null): Promise<string | null> {
  if (!value) return null;
  if (isUUID(value)) return value;

  const { data } = await supabase.from(table).select('id').eq('name', value).single();
  return data?.id || null;
}

// Helper to map Supabase response to Asset type
const mapSupabaseAsset = (a: any): Asset => ({
  id: a.id,
  _id: a.id,
  assetName: a.asset_name,
  newCode: a.new_code,
  deviceId: a.device_id,
  purchaseDate: a.purchase_date,
  // warrantyDate removed as it is not in Asset interface
  currentCondition: a.current_condition?.name || '', // Map object to Name
  status: a.status,
  remarks: a.remarks || '',
  vendorName: a.vendor_name,
  costValue: a.cost_value,
  salvageValue: a.salvage_value,
  warrantyDurationMonths: a.warranty_duration_months,
  warrantyEndDate: a.warranty_end_date,
  warrantyStatus: a.warranty_status,
  warrantyPicture: a.warranty_picture,
  usefulLifeEndDate: a.useful_life_end_date,

  // Relationships mapped to Names (or ID for Legend as per mock)
  department: a.department?.name || '',
  location: a.location?.name || '',
  legend: a.legend_id, // Keep as ID
  conditionAtAssignment: a.condition_at_assignment?.name || '',
  originallyIssuedTo: a.originally_issued_to?.name || '',
  currentlyIssuedTo: a.currently_issued_to?.name || '',
  dateOfIssue: a.date_of_issue || '',

  // Disposal
  isDisposed: a.is_disposed,
  disposalDate: a.disposal_date,
  disposalMethod: a.disposal_method,
  disposalValue: a.disposal_value,
  disposalReason: a.disposal_reason,
  disposalApprovedBy: a.disposal_approved_by,
  disposalLegend: a.disposal_legend_id, // Keep as ID

  // Sub-tables
  maintenanceHistory: (a.maintenance_records || []).map((m: any) => ({
    id: m.id,
    dateOfRepair: m.date,
    typeOfRepair: m.description ? { id: 'manual', name: m.description } : null, // Fallback as schema lacks condition FK
    remarks: m.description, // Duplicated effectively
    repairPersonnel: m.technician,
    createdAt: m.created_at
  })),

  employeeAgreementForms: (a.employee_agreement_forms || []).map((f: any) => ({
    _id: f.id,
    id: f.id,
    filePath: f.file_path,
    fileName: f.file_name,
    uploadDate: f.upload_date,
    employeeName: f.employee_name,
    employeeId: f.employee_id,
    uploadedBy: f.uploaded_by,
    isActive: f.is_active
  })),

  // Asset Type (Category) is derived from Legend usually
  assetType: a.legend?.name || 'Unknown'
});

export interface ApiResponse<T> {
  success: boolean;
  message: string;
  data?: T;
  error?: string;
  details?: any;
}

// Simplified API response interface for clarity, though usage is abstracted
export interface AssetApiResponse extends Asset { }

export interface AssetsResponse {
  assets: Asset[];
  total: number;
  active: number;
  disposed: number;
}

class AssetService {
  // Get all assets
  async getAllAssets(filters?: {
    status?: string;
    department?: string;
    location?: string;
    disposed?: boolean;
  }): Promise<Asset[]> {
    let query = supabase.from('assets').select(`
      *,
      current_condition:conditions!current_condition_id(name),
      department:departments(name),
      location:locations(name),
      legend:legends!legend_id(id, name),
      condition_at_assignment:conditions!condition_at_assignment_id(name),
      originally_issued_to:employees!originally_issued_to_id(name),
      currently_issued_to:employees!currently_issued_to_id(name),
      maintenance_records(*),
      employee_agreement_forms(*)
    `).order('created_at', { ascending: false });

    // Apply strict filtering if provided
    if (filters?.disposed === undefined || filters?.disposed === false) {
      query = query.eq('is_disposed', false);
    } else if (filters?.disposed === true) {
      query = query.eq('is_disposed', true);
    }

    if (filters?.status) query = query.eq('status', filters.status);

    // For Department/Location filtering, we need to filter by the joined table, 
    // but Supabase filtering on joined tables is tricky with inner joins.
    // Instead we can filter if the column is ID, but here filters are Names (strings).
    // We'll filter in memory for complex joins or use !inner join with filter.
    // Given the scale, post-filtering is acceptable for now.

    const { data, error } = await query;
    if (error) throw new Error(error.message);

    let assets = data.map(mapSupabaseAsset);

    // In-memory filtering for text-based relations
    if (filters?.department) {
      assets = assets.filter(a => a.department === filters.department);
    }
    if (filters?.location) {
      assets = assets.filter(a => a.location === filters.location);
    }

    return assets;
  }

  // Get active assets only
  async getActiveAssets(): Promise<Asset[]> {
    return this.getAllAssets({ status: 'Active', disposed: false });
  }

  // Get disposed assets only
  async getDisposedAssets(): Promise<Asset[]> {
    return this.getAllAssets({ disposed: true });
  }

  // Get asset by ID
  async getAssetById(id: string): Promise<Asset> {
    const { data, error } = await supabase.from('assets').select(`
      *,
      current_condition:conditions!current_condition_id(name),
      department:departments(name),
      location:locations(name),
      legend:legends!legend_id(id, name),
      condition_at_assignment:conditions!condition_at_assignment_id(name),
      originally_issued_to:employees!originally_issued_to_id(name),
      currently_issued_to:employees!currently_issued_to_id(name),
      maintenance_records(*),
      employee_agreement_forms(*)
    `).eq('id', id).single();

    if (error) throw new Error(error.message);
    return mapSupabaseAsset(data);
  }

  // Get next available asset number
  async getNextAssetNumber(name: string, brand: string): Promise<string> {
    const prefix = `B1G-${name.toUpperCase()}-${brand.toUpperCase()}`;

    // We only need the latest code that matches this pattern
    const { data, error } = await supabase
      .from('assets')
      .select('new_code')
      .ilike('new_code', `${prefix}%`)
      .order('new_code', { ascending: false })
      .limit(1);

    if (error) console.error('Error fetching max code:', error);

    if (!data || data.length === 0) {
      return `${prefix}-001`;
    }

    const latestCode = data[0].new_code;
    const match = latestCode.match(/-(\d{3})$/);
    const currentNum = match ? parseInt(match[1], 10) : 0;
    const nextNum = currentNum + 1;

    return `${prefix}-${nextNum.toString().padStart(3, '0')}`;
  }

  // Create new asset
  async createAsset(assetData: Omit<Asset, 'id'>, warrantyPictureFile?: File, employeeAgreementFile?: File): Promise<Asset> {
    // Check permission
    const isManager = hasRole('Manager');
    if (isManager) {
      // Mock pending logic
      console.log('Manager Request: Asset creation pending approval');
      return {
        ...assetData,
        id: 'pending',
        _id: 'pending',
        isDisposed: false,
      } as Asset;
    }

    // Resolve IDs
    const currentConditionId = await resolveId('conditions', assetData.currentCondition);
    const departmentId = await resolveId('departments', assetData.department);
    const locationId = await resolveId('locations', assetData.location);
    const legendId = assetData.legend; // Already ID
    const conditionAtAssignmentId = await resolveId('conditions', assetData.conditionAtAssignment);
    const originallyIssuedToId = await resolveId('employees', assetData.originallyIssuedTo); // Assuming Name passed, need ID?
    // Note: Employee select might be passing ID? If name, lookup. 
    // Assuming Name based on mock.
    // Wait, employees table has name, but lookup by name is risky (duplicates). 
    // Ideally frontend passes ID. Assuming resolveId handles UUID pass-through.

    const currentlyIssuedToId = await resolveId('employees', assetData.currentlyIssuedTo);


    // Insert Asset
    const { data: newAsset, error } = await supabase.from('assets').insert([{
      asset_name: assetData.assetName,
      new_code: assetData.newCode,
      device_id: assetData.deviceId,
      purchase_date: assetData.purchaseDate,
      current_condition_id: currentConditionId,
      status: assetData.status,
      remarks: assetData.remarks,
      vendor_name: assetData.vendorName,
      cost_value: assetData.costValue,
      salvage_value: assetData.salvageValue,
      warranty_duration_months: assetData.warrantyDurationMonths,
      warranty_end_date: assetData.warrantyEndDate,
      warranty_status: assetData.warrantyStatus,
      warranty_picture: assetData.warrantyPicture, // TODO: Upload file if provided
      useful_life_end_date: assetData.usefulLifeEndDate,
      department_id: departmentId,
      location_id: locationId,
      legend_id: legendId,
      condition_at_assignment_id: conditionAtAssignmentId,
      originally_issued_to_id: originallyIssuedToId,
      currently_issued_to_id: currentlyIssuedToId,
      date_of_issue: assetData.dateOfIssue,
      is_disposed: false
    }]).select().single();

    if (error) throw new Error(error.message);

    // TODO: Handle Maintenance History insert (if any provided initially)
    // TODO: Handle File Uploads (Storage) -> Update asset record

    return this.getAssetById(newAsset.id);
  }

  // Update asset
  async updateAsset(id: string, assetData: Partial<Omit<Asset, 'id'>>, warrantyPictureFile?: File, employeeAgreementFile?: File): Promise<Asset> {
    const updates: any = { updated_at: new Date().toISOString() };

    if (assetData.assetName) updates.asset_name = assetData.assetName;
    if (assetData.currentCondition) updates.current_condition_id = await resolveId('conditions', assetData.currentCondition);
    if (assetData.department) updates.department_id = await resolveId('departments', assetData.department);
    if (assetData.location) updates.location_id = await resolveId('locations', assetData.location);
    if (assetData.legend) updates.legend_id = assetData.legend; // ID
    if (assetData.status) updates.status = assetData.status;
    // ... map other fields as needed
    if (assetData.currentlyIssuedTo) updates.currently_issued_to_id = await resolveId('employees', assetData.currentlyIssuedTo);

    const { error } = await supabase.from('assets').update(updates).eq('id', id);
    if (error) throw new Error(error.message);

    return this.getAssetById(id);
  }

  // Dispose asset
  async disposeAsset(id: string, disposalData: AssetDisposalRequest): Promise<Asset> {
    const isManager = hasRole('Manager');
    if (isManager) {
      console.log('Manager Request: Asset disposal waiting approval');
      // Mock call to pending request
      return this.getAssetById(id);
    }

    const { error } = await supabase.from('assets').update({
      is_disposed: true,
      disposal_date: disposalData.disposalDate,
      disposal_method: disposalData.disposalMethod,
      disposal_value: disposalData.disposalValue,
      disposal_reason: disposalData.disposalReason,
      disposal_approved_by: disposalData.disposalApprovedBy,
      disposal_legend_id: disposalData.disposalLegend // Assumed ID
    }).eq('id', id);

    if (error) throw new Error(error.message);
    return this.getAssetById(id);
  }

  // Retrieve disposed asset
  async retrieveAsset(id: string): Promise<Asset> {
    const { error } = await supabase.from('assets').update({
      is_disposed: false,
      disposal_date: null,
      disposal_method: null,
      disposal_value: 0,
      disposal_reason: null,
      disposal_approved_by: null,
      disposal_legend_id: null
    }).eq('id', id);

    if (error) throw new Error(error.message);
    return this.getAssetById(id);
  }

  // Get employee agreement forms
  async getEmployeeAgreementForms(assetId: string) {
    const asset = await this.getAssetById(assetId);
    return {
      asset: { id: asset.id, assetName: asset.assetName, newCode: asset.newCode },
      agreementForms: asset.employeeAgreementForms || [],
      total: (asset.employeeAgreementForms || []).length
    };
  }

  // Delete employee agreement form
  async deleteEmployeeAgreementForm(assetId: string, formId: string) {
    const { error } = await supabase.from('employee_agreement_forms').delete().eq('id', formId);
    if (error) throw new Error(error.message);

    const asset = await this.getAssetById(assetId);
    return {
      deletedForm: { _id: formId, fileName: 'deleted', employeeName: 'unknown' },
      remainingForms: asset.employeeAgreementForms.length
    };
  }
  // Delete asset (Hard delete)
  async deleteAsset(id: string): Promise<void> {
    const { error } = await supabase.from('assets').delete().eq('id', id);
    if (error) throw new Error(error.message);
  }
}

export const assetService = new AssetService();
export default assetService; 