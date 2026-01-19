import { mockUsers } from './mockData';
const API_BASE_URL = import.meta.env.VITE_API_URL || 'http://localhost:5000/api';

console.log('🔗 UserService API Base URL:', API_BASE_URL);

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

export interface ApiResponse<T> {
  success: boolean;
  message: string;
  data?: T;
  error?: string;
  details?: any;
}

// API Helper function
const apiCall = async (endpoint: string, options: RequestInit = {}) => {
  try {
    const response = await fetch(`${API_BASE_URL}${endpoint}`, {
      credentials: 'include',
      headers: {
        'Content-Type': 'application/json',
        ...options.headers,
      },
      ...options,
    });

    const data = await response.json();

    if (!response.ok) {
      // Enhanced error handling with detailed validation errors
      let errorMessage = data.message || `HTTP error! status: ${response.status}`;

      if (data.details && Array.isArray(data.details)) {
        const validationErrors = data.details.map((detail: any) =>
          `${detail.field}: ${detail.message}`
        ).join(', ');
        errorMessage = `Validation errors: ${validationErrors}`;
      }

      console.error(`API Error Details (${endpoint}):`, {
        status: response.status,
        message: data.message,
        error: data.error,
        details: data.details
      });

      throw new Error(errorMessage);
    }

    return data;
  } catch (error) {
    console.error(`API Error (${endpoint}):`, error);
    throw error;
  }
};

class UserService {
  // Get current user profile (Mock: always return the first admin user)
  async getCurrentUser(): Promise<User | null> {
    // Simulate API delay
    await new Promise(resolve => setTimeout(resolve, 500));
    const token = localStorage.getItem('token');

    // Simple mock auth logic: if token exists, return mock user, else null
    // In a real app we'd decode the token
    if (token) {
      // Return Admin by default for development convenience
      return mockUsers[0];
    }
    return null;
  }

  // Get all users (team members)
  async getAllUsers(): Promise<User[]> {
    await new Promise(resolve => setTimeout(resolve, 500));
    return [...mockUsers];
  }

  // Get user by ID
  async getUserById(id: string): Promise<User | null> {
    await new Promise(resolve => setTimeout(resolve, 200));
    return mockUsers.find(u => u._id === id) || null;
  }

  // Create new user
  async createUser(userData: CreateUserRequest): Promise<User> {
    await new Promise(resolve => setTimeout(resolve, 800));

    const newUser: User = {
      _id: `user-${Date.now()}`,
      fullName: userData.fullName,
      email: userData.email,
      contact: userData.contact,
      address: userData.address,
      role: userData.role,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString()
    };

    mockUsers.push(newUser);
    return newUser;
  }

  // Update user
  async updateUser(id: string, userData: UpdateUserRequest): Promise<User> {
    await new Promise(resolve => setTimeout(resolve, 500));

    const userIndex = mockUsers.findIndex(u => u._id === id);
    if (userIndex === -1) throw new Error('User not found');

    mockUsers[userIndex] = {
      ...mockUsers[userIndex],
      ...userData,
      updatedAt: new Date().toISOString()
    };

    return mockUsers[userIndex];
  }

  // Delete user
  async deleteUser(id: string): Promise<boolean> {
    await new Promise(resolve => setTimeout(resolve, 500));
    const userIndex = mockUsers.findIndex(u => u._id === id);
    if (userIndex === -1) return false;

    mockUsers.splice(userIndex, 1);
    return true;
  }

  // Update current user profile
  async updateProfile(userData: UpdateUserRequest): Promise<User> {
    // For mock, just update the first user (acting as current user)
    return this.updateUser(mockUsers[0]._id, userData);
  }

  // Change password
  async changePassword(currentPassword: string, newPassword: string): Promise<boolean> {
    await new Promise(resolve => setTimeout(resolve, 500));
    return true; // Mock success
  }

  // Reset user password to default
  async resetPassword(userId: string): Promise<boolean> {
    await new Promise(resolve => setTimeout(resolve, 500));
    return true; // Mock success
  }
}

export const userService = new UserService(); 