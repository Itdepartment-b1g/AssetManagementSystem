import { supabase } from '@/lib/supabase';

export interface User {
  _id: string;
  fullName: string;
  email: string;
  contact: string;
  address: string;
  role: 'Admin' | 'Manager' | 'User';
  createdAt: string;
  updatedAt: string;
}

export interface CreateUserRequest {
  fullName: string;
  email: string;
  contact: string;
  address: string;
  role: 'Admin' | 'Manager' | 'User';
  password: string;
}

export interface UpdateUserRequest {
  fullName?: string;
  email?: string;
  contact?: string;
  address?: string;
  role?: 'Admin' | 'Manager' | 'User';
}

class UserService {
  // Get current user profile 
  async getCurrentUser(): Promise<User | null> {
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) return null;

    return this.getUserById(user.id);
  }

  // Get all users (profiles)
  async getAllUsers(): Promise<User[]> {
    const { data, error } = await supabase
      .from('profiles')
      .select('*');

    if (error) {
      console.error('Error fetching users:', error);
      return [];
    }

    return data.map(profile => ({
      _id: profile.id,
      fullName: profile.full_name,
      email: profile.email,
      contact: profile.contact || '',
      address: profile.address || '',
      role: profile.role,
      createdAt: profile.created_at,
      updatedAt: profile.updated_at
    }));
  }

  // Get user by ID
  async getUserById(id: string): Promise<User | null> {
    const { data, error } = await supabase
      .from('profiles')
      .select('*')
      .eq('id', id)
      .single();

    if (error || !data) {
      if (error?.code !== 'PGRST116') { // Ignore not found error
        console.error('Error fetching user:', error);
      }
      return null;
    }

    return {
      _id: data.id,
      fullName: data.full_name,
      email: data.email,
      contact: data.contact || '',
      address: data.address || '',
      role: data.role,
      createdAt: data.created_at,
      updatedAt: data.updated_at
    };
  }

  // Create new user (Sign up via Supabase Auth)
  async createUser(userData: CreateUserRequest): Promise<User> {
    // 1. Create Auth User
    const { data, error } = await supabase.auth.signUp({
      email: userData.email,
      password: userData.password,
      options: {
        data: {
          full_name: userData.fullName
        }
      }
    });

    if (error) throw new Error(error.message);
    if (!data.user) throw new Error('Failed to create user');

    // 2. Profile is created automatically via Trigger (handle_new_user)
    // But we might need to update extra fields like contact/address/role if trigger only sets defaults
    // Note: Trigger usually sets Role to 'User'. Need to update if admin wants to create Admin/Manager.

    // Wait a bit for trigger? Or just update.

    const updates: any = {
      full_name: userData.fullName,
      role: userData.role,
      contact: userData.contact,
      address: userData.address,
      updated_at: new Date().toISOString()
    };

    const { data: profile, error: profileError } = await supabase
      .from('profiles')
      .update(updates)
      .eq('id', data.user.id)
      .select()
      .single();

    if (profileError) throw new Error(profileError.message);

    return {
      _id: profile.id,
      fullName: profile.full_name,
      email: profile.email,
      contact: profile.contact || '',
      address: profile.address || '',
      role: profile.role,
      createdAt: profile.created_at,
      updatedAt: profile.updated_at
    };
  }

  // Update user
  async updateUser(id: string, userData: UpdateUserRequest): Promise<User> {
    const updates: any = {
      updated_at: new Date().toISOString()
    };

    if (userData.fullName) updates.full_name = userData.fullName;
    if (userData.contact) updates.contact = userData.contact;
    if (userData.address) updates.address = userData.address;
    if (userData.role) updates.role = userData.role;
    // Email update is complex in Supabase (requires confirmation), skipping for simple profile update

    const { data: profile, error } = await supabase
      .from('profiles')
      .update(updates)
      .eq('id', id)
      .select()
      .single();

    if (error) throw new Error(error.message);

    return {
      _id: profile.id,
      fullName: profile.full_name,
      email: profile.email,
      contact: profile.contact || '',
      address: profile.address || '',
      role: profile.role,
      createdAt: profile.created_at,
      updatedAt: profile.updated_at
    };
  }

  // Delete user (Delete from Auth)
  async deleteUser(id: string): Promise<boolean> {
    // Requires Service Role key usually to delete users from client-side
    // But assuming we might have an Edge Function or just deleting profile?
    // "delete cascade" in schema means if we delete from auth, profile goes.
    // Client SDK shouldn't delete other users unless admin. 
    // Supabase Admin API is needed for this.
    // For now, we'll try API call or just throw not implemented for client-side strictly.
    // Actually, let's assume we can only delete PROFILE for now if policies allow, 
    // but schema says profile is cascade from auth.
    // We cannot delete from auth.users via client SDK for OTHER users.

    console.warn('Deleting users via client SDK requires Admin API. Deleting profile only if allowed.');

    // Try deleting profile (if policy allows)
    const { error } = await supabase
      .from('profiles')
      .delete()
      .eq('id', id);

    return !error;
  }

  // Update current user profile
  async updateProfile(userData: UpdateUserRequest): Promise<User> {
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) throw new Error('Not authenticated');

    return this.updateUser(user.id, userData);
  }

  // Change password
  async changePassword(currentPassword: string, newPassword: string): Promise<boolean> {
    const { error } = await supabase.auth.updateUser({ password: newPassword });
    return !error;
  }

  // Reset user password to default (Admin function?)
  async resetPassword(userId: string): Promise<boolean> {
    // Admin action typically. Not strictly possible via client SDK for other users without Admin API.
    // Could trigger password reset email.
    const user = await this.getUserById(userId);
    if (user) {
      const { error } = await supabase.auth.resetPasswordForEmail(user.email);
      return !error;
    }
    return false;
  }
}

export const userService = new UserService(); 