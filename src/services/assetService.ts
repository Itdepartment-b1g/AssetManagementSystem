import { Asset } from '@/types/asset';
import { getCurrentUser, hasRole } from '@/components/LoginForm';
import { pendingRequestService } from './pendingRequestService';
import { mockAssets, mockConditions, mockLegends, mockDepartments, mockLocations } from './mockData';



export interface ApiResponse<T> {
  success: boolean;
  message: string;
  data?: T;
  error?: string;
  details?: any;
}

// API response types (MongoDB returns _id instead of id)
export interface AssetApiResponse {
  _id: string;
  id: string; // Backend now sends both _id and id
  assetName: string;
  newCode: string;
  deviceId: string;
  purchaseDate: string;
  warrantyDate?: string;
  currentCondition: {
    id: string;
    name: string;
  } | null;
  status: string;
  remarks?: string;
  vendorName: string;
  costValue: number;
  salvageValue: number;
  warrantyDurationMonths?: number;
  warrantyEndDate?: string;
  warrantyStatus?: string;
  warrantyPicture?: string;
  usefulLifeEndDate?: string;
  employeeAgreementForms: Array<{
    _id: string;
    filePath: string;
    fileName: string;
    uploadDate: string;
    employeeName: string;
    employeeId: string;
    uploadedBy?: string;
    isActive: boolean;
  }>;
  originallyIssuedTo: {
    id: string;
    name: string;
    email: string;
  } | null;
  currentlyIssuedTo: {
    id: string;
    name: string;
    email: string;
  } | null;
  department: {
    id: string;
    name: string;
  } | null;
  location: {
    id: string;
    name: string;
    parentId?: string;
  } | null;
  legend: {
    id: string;
    name: string;
    color: string;
  } | null;
  conditionAtAssignment: {
    id: string;
    name: string;
  } | null;
  dateOfIssue: string;
  maintenanceHistory: Array<{
    id: string;
    dateOfRepair: string;
    typeOfRepair: {
      id: string;
      name: string;
    } | null;
    remarks?: string;
    repairPersonnel: string;
    createdAt: string;
  }>;
  // Disposal fields
  isDisposed: boolean;
  disposalDate?: string;
  disposalMethod?: string;
  disposalValue?: number;
  disposalReason?: string;
  disposalApprovedBy?: string;
  disposalLegend?: {
    id: string;
    name: string;
    color: string;
  } | null;
  createdAt: string;
  updatedAt: string;
}

export interface AssetsResponse {
  assets: AssetApiResponse[];
  total: number;
  active: number;
  disposed: number;
}

export interface AssetDisposalRequest {
  disposalDate: string;
  disposalMethod: 'Sale' | 'Donation' | 'Recycling' | 'Destruction';
  disposalValue: number;
  disposalReason: string;
  disposalApprovedBy: string;
  disposalLegend: string;
}

class AssetService {
  // Get all assets
  async getAllAssets(filters?: {
    status?: string;
    department?: string;
    location?: string;
    disposed?: boolean;
  }): Promise<Asset[]> {
    await new Promise(resolve => setTimeout(resolve, 500));

    let assets = [...mockAssets];

    // Default filter for non-disposed unless specified
    if (filters?.disposed === undefined || filters?.disposed === false) {
      assets = assets.filter(a => !a.isDisposed);
    } else if (filters?.disposed === true) {
      assets = assets.filter(a => a.isDisposed);
    }

    if (filters) {
      if (filters.status) {
        assets = assets.filter(a => a.status === filters.status);
      }
      if (filters.department) {
        assets = assets.filter(a => a.department === filters.department);
      }
      if (filters.location) {
        assets = assets.filter(a => a.location === filters.location);
      }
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
    await new Promise(resolve => setTimeout(resolve, 300));
    // Check both id and _id for compatibility
    const asset = mockAssets.find(a => a.id === id || a._id === id);
    if (!asset) throw new Error('Asset not found');
    return asset;
  }

  // Get next available asset number
  async getNextAssetNumber(name: string, brand: string): Promise<string> {
    await new Promise(resolve => setTimeout(resolve, 300));

    const prefix = `B1G-${name.toUpperCase()}-${brand.toUpperCase()}`;
    const allAssets = mockAssets;

    if (allAssets.length === 0) {
      return `${prefix}-001`;
    }

    const numbers = allAssets
      .map(asset => {
        const match = asset.newCode.match(/-(\d{3})$/);
        return match ? parseInt(match[1], 10) : 0;
      })
      .filter(num => !isNaN(num));

    const highestNumber = numbers.length > 0 ? Math.max(...numbers) : 0;
    const nextNumber = highestNumber + 1;

    return `${prefix}-${nextNumber.toString().padStart(3, '0')}`;
  }

  // Create new asset
  async createAsset(assetData: Omit<Asset, 'id'>, warrantyPictureFile?: File, employeeAgreementFile?: File): Promise<Asset> {
    await new Promise(resolve => setTimeout(resolve, 800));

    const isManager = hasRole('Manager');
    if (isManager) {
      // For now, mock pending request creation by just logging
      console.log('Manager Request: Asset creation pending approval');
      // We could call pendingRequestService mock if we implemented it
      await pendingRequestService.createAssetRequest(assetData);
      return {
        ...assetData,
        id: 'pending',
        _id: 'pending',
        isDisposed: false,
      } as Asset;
    }

    const newAsset: Asset = {
      id: `asset-${Date.now()}`,
      _id: `asset-${Date.now()}`,
      ...assetData,
      isDisposed: false,
      maintenanceHistory: assetData.maintenanceHistory || [],
      employeeAgreementForms: assetData.employeeAgreementForms || []
    };

    // Simulate file upload by just setting the filename if provided
    if (warrantyPictureFile) {
      newAsset.warrantyPicture = `uploads/${warrantyPictureFile.name}`;
    }

    mockAssets.push(newAsset);
    return newAsset;
  }

  // Update asset
  async updateAsset(id: string, assetData: Partial<Omit<Asset, 'id'>>, warrantyPictureFile?: File, employeeAgreementFile?: File): Promise<Asset> {
    await new Promise(resolve => setTimeout(resolve, 500));

    const index = mockAssets.findIndex(a => a.id === id || a._id === id);
    if (index === -1) throw new Error('Asset not found');

    mockAssets[index] = {
      ...mockAssets[index],
      ...assetData
    };

    if (warrantyPictureFile) {
      mockAssets[index].warrantyPicture = `uploads/${warrantyPictureFile.name}`;
    }

    return mockAssets[index];
  }

  // Dispose asset
  async disposeAsset(id: string, disposalData: AssetDisposalRequest): Promise<Asset> {
    await new Promise(resolve => setTimeout(resolve, 500));

    const index = mockAssets.findIndex(a => a.id === id || a._id === id);
    if (index === -1) throw new Error('Asset not found');

    const isManager = hasRole('Manager');
    if (isManager) {
      console.log('Manager Request: Asset disposal waiting approval');
      await pendingRequestService.deleteAssetRequest(id, disposalData.disposalReason);
      // Return current asset state but hypothetically it would be pending
      return mockAssets[index];
    }

    mockAssets[index] = {
      ...mockAssets[index],
      isDisposed: true,
      disposalDate: disposalData.disposalDate,
      disposalMethod: disposalData.disposalMethod,
      disposalValue: disposalData.disposalValue,
      disposalReason: disposalData.disposalReason,
      disposalApprovedBy: disposalData.disposalApprovedBy,
      disposalLegend: disposalData.disposalLegend
    };

    return mockAssets[index];
  }

  // Retrieve disposed asset
  async retrieveAsset(id: string): Promise<Asset> {
    await new Promise(resolve => setTimeout(resolve, 500));

    const index = mockAssets.findIndex(a => a.id === id || a._id === id);
    if (index === -1) throw new Error('Asset not found');

    mockAssets[index] = {
      ...mockAssets[index],
      isDisposed: false,
      disposalDate: undefined,
      disposalMethod: undefined,
      disposalValue: undefined,
      disposalReason: undefined,
      disposalApprovedBy: undefined
    };

    return mockAssets[index];
  }

  // Get employee agreement forms
  async getEmployeeAgreementForms(assetId: string) {
    await new Promise(resolve => setTimeout(resolve, 300));
    const asset = mockAssets.find(a => a.id === assetId || a._id === assetId);
    if (!asset) throw new Error('Asset not found');

    return {
      asset: { id: asset.id, assetName: asset.assetName, newCode: asset.newCode },
      agreementForms: asset.employeeAgreementForms || [],
      total: (asset.employeeAgreementForms || []).length
    };
  }

  // Delete employee agreement form
  async deleteEmployeeAgreementForm(assetId: string, formId: string) {
    await new Promise(resolve => setTimeout(resolve, 300));

    const index = mockAssets.findIndex(a => a.id === assetId || a._id === assetId);
    if (index === -1) throw new Error('Asset not found');

    const asset = mockAssets[index];
    const initialCount = (asset.employeeAgreementForms || []).length;

    mockAssets[index].employeeAgreementForms = (asset.employeeAgreementForms || []).filter(
      f => f._id !== formId
    );

    if (mockAssets[index].employeeAgreementForms.length === initialCount) {
      throw new Error('Agreement form not found');
    }

    return {
      deletedForm: {
        _id: formId,
        fileName: 'mock-file.pdf',
        employeeName: 'Mock Employee'
      },
      remainingForms: mockAssets[index].employeeAgreementForms.length
    };
  }
}

// Export singleton instance
export const assetService = new AssetService();
export default assetService; 