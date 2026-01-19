import { mockPendingRequests } from './mockData';

export interface ApiResponse<T> {
  success: boolean;
  message: string;
  data?: T;
  error?: string;
}

export enum RequestType {
  CREATE_ASSET = 'CREATE_ASSET',
  UPDATE_ASSET = 'UPDATE_ASSET',
  DELETE_ASSET = 'DELETE_ASSET',
  CREATE_DROPDOWN = 'CREATE_DROPDOWN',
  UPDATE_DROPDOWN = 'UPDATE_DROPDOWN',
  DELETE_DROPDOWN = 'DELETE_DROPDOWN'
}

export enum RequestStatus {
  PENDING = 'PENDING',
  APPROVED = 'APPROVED',
  REJECTED = 'REJECTED'
}

export interface PendingRequest {
  id: string;
  requestType: RequestType;
  status: RequestStatus;
  requestedBy: {
    id: string;
    name: string;
    email: string;
    role: string;
  };
  assetId?: string;
  assetData?: any;
  originalData?: any;
  dropdownType?: 'department' | 'location' | 'condition' | 'legend' | 'employee';
  dropdownData?: any;
  reason?: string;
  rejectionReason?: string;
  submittedAt: string;
  reviewedAt?: string;
  reviewedBy?: {
    id: string;
    name: string;
    email: string;
  };
  createdAt: string;
  updatedAt: string;
}

export const pendingRequestService = {
  // Get all pending requests (Admin only)
  async getPendingRequests(): Promise<PendingRequest[]> {
    await new Promise(resolve => setTimeout(resolve, 500));
    return mockPendingRequests.filter(r => r.status === RequestStatus.PENDING) as unknown as PendingRequest[];
  },

  // Get all requests with filters (Admin only)
  async getAllRequests(filters?: {
    status?: RequestStatus;
    requestType?: RequestType;
    requestedBy?: string;
  }): Promise<PendingRequest[]> {
    await new Promise(resolve => setTimeout(resolve, 500));
    let requests = [...mockPendingRequests];

    if (filters) {
      if (filters.status) requests = requests.filter(r => r.status === filters.status);
      if (filters.requestType) requests = requests.filter(r => r.requestType === filters.requestType);
      if (filters.requestedBy) requests = requests.filter(r => r.requestedBy.id === filters.requestedBy);
    }

    return requests as unknown as PendingRequest[];
  },

  // Get my requests (Manager only)
  async getMyRequests(): Promise<PendingRequest[]> {
    await new Promise(resolve => setTimeout(resolve, 300));
    // Simulation: assumes current user is the manager from mock data
    return mockPendingRequests.filter(r => r.requestedBy.role === 'Manager') as unknown as PendingRequest[];
  },

  // Create asset request (Manager only)
  async createAssetRequest(assetData: any, reason?: string): Promise<PendingRequest> {
    await new Promise(resolve => setTimeout(resolve, 500));
    const newRequest = {
      id: `req-${Date.now()}`,
      requestType: RequestType.CREATE_ASSET,
      status: RequestStatus.PENDING,
      requestedBy: {
        id: 'user-002',
        name: 'Manager User',
        email: 'manager@b1g.com',
        role: 'Manager'
      },
      assetData,
      reason,
      submittedAt: new Date().toISOString(),
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString()
    };
    mockPendingRequests.push(newRequest);
    return newRequest as unknown as PendingRequest;
  },

  // Create asset update request (Manager only)
  async updateAssetRequest(assetId: string, assetData: any, reason?: string): Promise<PendingRequest> {
    await new Promise(resolve => setTimeout(resolve, 500));
    const newRequest = {
      id: `req-${Date.now()}`,
      requestType: RequestType.UPDATE_ASSET,
      status: RequestStatus.PENDING,
      requestedBy: {
        id: 'user-002',
        name: 'Manager User',
        email: 'manager@b1g.com',
        role: 'Manager'
      },
      assetId,
      assetData,
      reason,
      submittedAt: new Date().toISOString(),
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString()
    };
    mockPendingRequests.push(newRequest);
    return newRequest as unknown as PendingRequest;
  },

  // Create asset delete request (Manager only)
  async deleteAssetRequest(assetId: string, reason?: string): Promise<PendingRequest> {
    await new Promise(resolve => setTimeout(resolve, 500));
    const newRequest = {
      id: `req-${Date.now()}`,
      requestType: RequestType.DELETE_ASSET,
      status: RequestStatus.PENDING,
      requestedBy: {
        id: 'user-002',
        name: 'Manager User',
        email: 'manager@b1g.com',
        role: 'Manager'
      },
      assetId,
      reason,
      submittedAt: new Date().toISOString(),
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString()
    };
    mockPendingRequests.push(newRequest);
    return newRequest as unknown as PendingRequest;
  },

  // Approve request (Admin only)
  async approveRequest(requestId: string): Promise<{ request: PendingRequest; result: any }> {
    await new Promise(resolve => setTimeout(resolve, 500));
    const index = mockPendingRequests.findIndex(r => r.id === requestId);
    if (index === -1) throw new Error('Request not found');

    mockPendingRequests[index] = {
      ...mockPendingRequests[index],
      status: 'APPROVED',
      reviewedAt: new Date().toISOString(),
      reviewedBy: {
        id: 'user-001',
        name: 'Admin User',
        email: 'admin@b1g.com'
      }
    };

    return {
      request: mockPendingRequests[index] as unknown as PendingRequest,
      result: { success: true, message: 'Request approved' }
    };
  },

  // Reject request (Admin only)
  async rejectRequest(requestId: string, rejectionReason: string): Promise<PendingRequest> {
    await new Promise(resolve => setTimeout(resolve, 500));
    const index = mockPendingRequests.findIndex(r => r.id === requestId);
    if (index === -1) throw new Error('Request not found');

    // Fix: rejectionReason should be part of the object
    const updatedRequest = {
      ...mockPendingRequests[index],
      status: 'REJECTED',
      rejectionReason,
      reviewedAt: new Date().toISOString(),
      reviewedBy: {
        id: 'user-001',
        name: 'Admin User',
        email: 'admin@b1g.com'
      }
    };

    mockPendingRequests[index] = updatedRequest;

    return mockPendingRequests[index] as unknown as PendingRequest;
  },

  // Dropdown Management Requests (Manager only)

  // Create dropdown request
  async createDropdownRequest(
    dropdownType: 'department' | 'location' | 'condition' | 'legend' | 'employee',
    dropdownData: any,
    reason?: string
  ): Promise<PendingRequest> {
    await new Promise(resolve => setTimeout(resolve, 500));
    const newRequest = {
      id: `req-${Date.now()}`,
      requestType: RequestType.CREATE_DROPDOWN,
      status: RequestStatus.PENDING,
      requestedBy: {
        id: 'user-002',
        name: 'Manager User',
        email: 'manager@b1g.com',
        role: 'Manager'
      },
      dropdownType,
      dropdownData,
      reason,
      submittedAt: new Date().toISOString(),
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString()
    };
    mockPendingRequests.push(newRequest);
    return newRequest as unknown as PendingRequest;
  },

  // Update dropdown request
  async updateDropdownRequest(
    dropdownType: 'department' | 'location' | 'condition' | 'legend' | 'employee',
    dropdownId: string,
    dropdownData: any,
    reason?: string
  ): Promise<PendingRequest> {
    await new Promise(resolve => setTimeout(resolve, 500));
    const newRequest = {
      id: `req-${Date.now()}`,
      requestType: RequestType.UPDATE_DROPDOWN,
      status: RequestStatus.PENDING,
      requestedBy: {
        id: 'user-002',
        name: 'Manager User',
        email: 'manager@b1g.com',
        role: 'Manager'
      },
      dropdownType,
      dropdownData: { ...dropdownData, id: dropdownId },
      reason,
      submittedAt: new Date().toISOString(),
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString()
    };
    mockPendingRequests.push(newRequest);
    return newRequest as unknown as PendingRequest;
  },

  // Delete dropdown request
  async deleteDropdownRequest(
    dropdownType: 'department' | 'location' | 'condition' | 'legend' | 'employee',
    dropdownId: string,
    reason?: string
  ): Promise<PendingRequest> {
    await new Promise(resolve => setTimeout(resolve, 500));
    const newRequest = {
      id: `req-${Date.now()}`,
      requestType: RequestType.DELETE_DROPDOWN,
      status: RequestStatus.PENDING,
      requestedBy: {
        id: 'user-002',
        name: 'Manager User',
        email: 'manager@b1g.com',
        role: 'Manager'
      },
      dropdownType,
      dropdownData: { id: dropdownId },
      reason,
      submittedAt: new Date().toISOString(),
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString()
    };
    mockPendingRequests.push(newRequest);
    return newRequest as unknown as PendingRequest;
  },
}; 