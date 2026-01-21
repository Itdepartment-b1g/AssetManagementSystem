import { supabase } from '@/lib/supabase';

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

// Helper to map DB row to PendingRequest
const mapPendingRequest = (r: any): PendingRequest => ({
  id: r.id,
  requestType: r.request_type as RequestType,
  status: r.status as RequestStatus,
  requestedBy: r.requested_by, // stored as jsonb
  assetId: r.asset_id,
  assetData: r.asset_data,
  originalData: r.original_data,
  dropdownType: r.dropdown_type,
  dropdownData: r.dropdown_data,
  reason: r.reason,
  rejectionReason: r.rejection_reason,
  submittedAt: r.submitted_at,
  reviewedAt: r.reviewed_at,
  reviewedBy: r.reviewed_by,
  createdAt: r.created_at,
  updatedAt: r.updated_at
});

export const pendingRequestService = {
  // Get all pending requests (Admin only)
  async getPendingRequests(): Promise<PendingRequest[]> {
    const { data, error } = await supabase
      .from('pending_requests')
      .select('*')
      .eq('status', RequestStatus.PENDING)
      .order('submitted_at', { ascending: false });

    if (error) throw new Error(error.message);
    return data.map(mapPendingRequest);
  },

  // Get all requests with filters (Admin only)
  async getAllRequests(filters?: {
    status?: RequestStatus;
    requestType?: RequestType;
    requestedBy?: string;
  }): Promise<PendingRequest[]> {
    let query = supabase.from('pending_requests').select('*').order('submitted_at', { ascending: false });

    if (filters) {
      if (filters.status) query = query.eq('status', filters.status);
      if (filters.requestType) query = query.eq('request_type', filters.requestType);
      if (filters.requestedBy) {
        // Query JSONB column
        query = query.eq('requested_by->>id', filters.requestedBy);
      }
    }

    const { data, error } = await query;
    if (error) throw new Error(error.message);
    return data.map(mapPendingRequest);
  },

  // Get my requests (Manager only)
  async getMyRequests(): Promise<PendingRequest[]> {
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) throw new Error('User not authenticated');

    const { data, error } = await supabase
      .from('pending_requests')
      .select('*')
      .eq('requested_by->>id', user.id)
      .order('submitted_at', { ascending: false });

    if (error) throw new Error(error.message);
    return data.map(mapPendingRequest);
  },

  // Create asset request (Manager only)
  async createAssetRequest(assetData: any, reason?: string): Promise<PendingRequest> {
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) throw new Error('User not authenticated');

    // Get profile for full details
    const { data: profile } = await supabase.from('profiles').select('*').eq('id', user.id).single();

    const requester = {
      id: user.id,
      name: profile?.full_name || user.email || 'Unknown',
      email: user.email || '',
      role: profile?.role || 'Manager'
    };

    const { data, error } = await supabase.from('pending_requests').insert([{
      request_type: RequestType.CREATE_ASSET,
      status: RequestStatus.PENDING,
      requested_by: requester,
      asset_data: assetData,
      reason,
      submitted_at: new Date().toISOString()
    }]).select().single();

    if (error) throw new Error(error.message);
    return mapPendingRequest(data);
  },

  // Create asset update request (Manager only)
  async updateAssetRequest(assetId: string, assetData: any, reason?: string): Promise<PendingRequest> {
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) throw new Error('User not authenticated');

    const { data: profile } = await supabase.from('profiles').select('*').eq('id', user.id).single();

    const requester = {
      id: user.id,
      name: profile?.full_name || user.email || 'Unknown',
      email: user.email || '',
      role: profile?.role || 'Manager'
    };

    const { data, error } = await supabase.from('pending_requests').insert([{
      request_type: RequestType.UPDATE_ASSET,
      status: RequestStatus.PENDING,
      requested_by: requester,
      asset_id: assetId,
      asset_data: assetData,
      reason,
      submitted_at: new Date().toISOString()
    }]).select().single();

    if (error) throw new Error(error.message);
    return mapPendingRequest(data);
  },

  // Create asset delete request (Manager only)
  async deleteAssetRequest(assetId: string, reason?: string): Promise<PendingRequest> {
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) throw new Error('User not authenticated');

    const { data: profile } = await supabase.from('profiles').select('*').eq('id', user.id).single();

    const requester = {
      id: user.id,
      name: profile?.full_name || user.email || 'Unknown',
      email: user.email || '',
      role: profile?.role || 'Manager'
    };

    const { data, error } = await supabase.from('pending_requests').insert([{
      request_type: RequestType.DELETE_ASSET,
      status: RequestStatus.PENDING,
      requested_by: requester,
      asset_id: assetId,
      reason,
      submitted_at: new Date().toISOString()
    }]).select().single();

    if (error) throw new Error(error.message);
    return mapPendingRequest(data);
  },

  // Approve request (Admin only)
  async approveRequest(requestId: string): Promise<{ request: PendingRequest; result: any }> {
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) throw new Error('User not authenticated');

    const { data: profile } = await supabase.from('profiles').select('*').eq('id', user.id).single();

    const reviewer = {
      id: user.id,
      name: profile?.full_name || 'Admin',
      email: user.email || ''
    };

    const { data, error } = await supabase
      .from('pending_requests')
      .update({
        status: RequestStatus.APPROVED,
        reviewed_at: new Date().toISOString(),
        reviewed_by: reviewer
      })
      .eq('id', requestId)
      .select()
      .single();

    if (error) throw new Error(error.message);

    // Note: Actual Execution of the request (creating/updating asset) 
    // should be handled by the caller or a separate trigger/function.
    // For now, we just mark it approved.

    return {
      request: mapPendingRequest(data),
      result: { success: true, message: 'Request approved' }
    };
  },

  // Reject request (Admin only)
  async rejectRequest(requestId: string, rejectionReason: string): Promise<PendingRequest> {
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) throw new Error('User not authenticated');

    const { data: profile } = await supabase.from('profiles').select('*').eq('id', user.id).single();

    const reviewer = {
      id: user.id,
      name: profile?.full_name || 'Admin',
      email: user.email || ''
    };

    const { data, error } = await supabase
      .from('pending_requests')
      .update({
        status: RequestStatus.REJECTED,
        rejection_reason: rejectionReason,
        reviewed_at: new Date().toISOString(),
        reviewed_by: reviewer
      })
      .eq('id', requestId)
      .select()
      .single();

    if (error) throw new Error(error.message);
    return mapPendingRequest(data);
  },

  // Dropdown Management Requests (Manager only) - reuse similar logic
  // Skipping explicit implementation of every dropdown method for brevity 
  // but mapping them to same insert pattern if used.
  // Implementing generic 'createDropdownRequest' for completeness:

  async createDropdownRequest(
    dropdownType: 'department' | 'location' | 'condition' | 'legend' | 'employee',
    dropdownData: any,
    reason?: string
  ): Promise<PendingRequest> {
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) throw new Error('User not authenticated');

    const { data: profile } = await supabase.from('profiles').select('*').eq('id', user.id).single();
    const requester = {
      id: user.id,
      name: profile?.full_name || 'Manager',
      email: user.email || '',
      role: profile?.role || 'Manager'
    };

    const { data, error } = await supabase.from('pending_requests').insert([{
      request_type: RequestType.CREATE_DROPDOWN,
      status: RequestStatus.PENDING,
      requested_by: requester,
      dropdown_type: dropdownType,
      dropdown_data: dropdownData,
      reason,
      submitted_at: new Date().toISOString()
    }]).select().single();

    if (error) throw new Error(error.message);
    return mapPendingRequest(data);
  },

  async updateDropdownRequest(
    dropdownType: 'department' | 'location' | 'condition' | 'legend' | 'employee',
    dropdownId: string,
    dropdownData: any,
    reason?: string
  ): Promise<PendingRequest> {
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) throw new Error('User not authenticated');

    const { data: profile } = await supabase.from('profiles').select('*').eq('id', user.id).single();
    const requester = {
      id: user.id,
      name: profile?.full_name || 'Manager',
      email: user.email || '',
      role: profile?.role || 'Manager'
    };

    const { data, error } = await supabase.from('pending_requests').insert([{
      request_type: RequestType.UPDATE_DROPDOWN,
      status: RequestStatus.PENDING,
      requested_by: requester,
      dropdown_type: dropdownType,
      dropdown_data: { ...dropdownData, id: dropdownId },
      reason,
      submitted_at: new Date().toISOString()
    }]).select().single();

    if (error) throw new Error(error.message);
    return mapPendingRequest(data);
  },

  async deleteDropdownRequest(
    dropdownType: 'department' | 'location' | 'condition' | 'legend' | 'employee',
    dropdownId: string,
    reason?: string
  ): Promise<PendingRequest> {
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) throw new Error('User not authenticated');

    const { data: profile } = await supabase.from('profiles').select('*').eq('id', user.id).single();
    const requester = {
      id: user.id,
      name: profile?.full_name || 'Manager',
      email: user.email || '',
      role: profile?.role || 'Manager'
    };

    const { data, error } = await supabase.from('pending_requests').insert([{
      request_type: RequestType.DELETE_DROPDOWN,
      status: RequestStatus.PENDING,
      requested_by: requester,
      dropdown_type: dropdownType,
      dropdown_data: { id: dropdownId },
      reason,
      submitted_at: new Date().toISOString()
    }]).select().single();

    if (error) throw new Error(error.message);
    return mapPendingRequest(data);
  }
}; 