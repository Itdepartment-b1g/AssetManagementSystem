export interface Asset {
  id: string;
  _id?: string; // Original MongoDB ObjectId for API calls
  // Asset Information
  assetName: string;
  assetType: string; // Changed from enum to string to allow any category
  newCode: string; // Auto-generated: B1G-{NAME}-{BRAND}-{NUMBER}
  assetCodeName?: string; // Manual input for name part of code
  assetCodeBrand?: string; // Manual input for brand part of code
  deviceId: string;
  purchaseDate: string;

  // Asset Condition and Status
  currentCondition: string;
  status: 'Active' | 'Inactive' | 'Repairing' | 'Stored';
  remarks: string;

  // Purchase Details
  vendorName: string;
  costValue: number;
  salvageValue: number;

  // Warranty Information
  warrantyDurationMonths?: number;
  warrantyEndDate?: string;
  warrantyStatus?: 'Active' | 'Expired' | 'Near Expiration' | 'Not Applicable';
  warrantyPicture?: string; // File path for warranty document/image

  // Useful Life Information
  usefulLifeEndDate?: string;

  // Employee Agreement Forms (multiple forms history)
  employeeAgreementForms: EmployeeAgreementForm[];

  // Asset Assignment and Location
  originallyIssuedTo: string;
  currentlyIssuedTo: string;
  department: string;
  location: string;
  conditionAtAssignment: string;
  dateOfIssue: string;
  maintenanceHistory: MaintenanceRecord[];
  legend?: string;

  // Disposal Information
  isDisposed?: boolean;
  disposalDate?: string;
  disposalMethod?: 'Sale' | 'Donation' | 'Recycling' | 'Destruction';
  disposalValue?: number;
  disposalReason?: string;
  disposalApprovedBy?: string;
  disposalLegend?: string;
}

export interface MaintenanceRecord {
  id: string;
  dateOfRepair: string;
  typeOfRepair: {
    id: string;
    name: string;
  } | null;
  remarks?: string;
  repairPersonnel: string;
  createdAt: string;
}

// New maintenance form data interface that matches backend model
export interface MaintenanceFormData {
  dateOfRepair: string;
  typeOfRepair: string; // Condition ID from ConditionModel
  remarks?: string;
  repairPersonnel: string;
}

export interface EmployeeAgreementForm {
  _id?: string;
  filePath: string;
  fileName: string;
  uploadDate: string;
  employeeName: string;
  employeeId: string;
  uploadedBy?: string;
  isActive: boolean;
}

export interface AssetMovement {
  id: string;
  assetId: string;
  fromLocation: string;
  toLocation: string;
  fromUser: string;
  toUser: string;
  movementDate: string;
  reason: string;
  approvedBy: string;
}

export interface AssetDisposal {
  id: string;
  assetId: string;
  disposalDate: string;
  disposalMethod: 'Sale' | 'Donation' | 'Recycling' | 'Destruction';
  reason: string;
  approvedBy: string;
  disposalValue: number;
}

export interface AssetDisposalRequest {
  disposalDate: string;
  disposalMethod: 'Sale' | 'Donation' | 'Recycling' | 'Destruction';
  disposalValue: number;
  disposalReason: string;
  disposalApprovedBy: string;
  disposalLegend: string;
}
