import { mockDepartments } from './mockData';
import { Department } from '@/types/employee';

const API_BASE_URL = import.meta.env.VITE_API_URL || 'http://localhost:5000/api';

export interface ApiResponse<T> {
  success: boolean;
  message: string;
  data?: T;
  error?: string;
  details?: any;
}

// API response types (Backend already transforms _id to id)
export interface DepartmentApiResponse {
  id: string;
  name: string;
  employeeCount: number;
  createdAt: string;
  updatedAt: string;
}

export interface DepartmentsResponse {
  departments: DepartmentApiResponse[];
  total: number;
  active: number;
  inactive: number;
}

export interface DepartmentStatsResponse {
  totalDepartments: number;
  activeDepartments: number;
  inactiveDepartments: number;
  totalEmployees: number;
  departmentEmployeeCounts: Array<{
    departmentId: string;
    departmentName: string;
    employeeCount: number;
  }>;
}

class DepartmentService {
  // Get all departments
  async getAllDepartments(activeOnly: boolean = false): Promise<Department[]> {
    await new Promise(resolve => setTimeout(resolve, 300));
    let depts = [...mockDepartments];
    if (activeOnly) {
      depts = depts.filter(d => d.active);
    }
    return depts;
  }

  // Get department by ID
  async getDepartmentById(id: string): Promise<Department> {
    await new Promise(resolve => setTimeout(resolve, 200));
    const dept = mockDepartments.find(d => d.id === id);
    if (!dept) throw new Error('Department not found');
    return dept;
  }

  // Get department statistics (Mock)
  async getDepartmentStats(): Promise<DepartmentStatsResponse> {
    await new Promise(resolve => setTimeout(resolve, 300));
    return {
      totalDepartments: mockDepartments.length,
      activeDepartments: mockDepartments.filter(d => d.active).length,
      inactiveDepartments: mockDepartments.filter(d => !d.active).length,
      totalEmployees: 0, // Mocked 0 for now as we don't have mock employees linked yet
      departmentEmployeeCounts: mockDepartments.map(d => ({
        departmentId: d.id,
        departmentName: d.name,
        employeeCount: 0
      }))
    };
  }

  // Create new department
  async createDepartment(departmentData: Omit<Department, 'id'>): Promise<Department> {
    await new Promise(resolve => setTimeout(resolve, 500));
    const newDept: Department = {
      id: `dept-${Date.now()}`,
      ...departmentData,
      active: true
    };
    mockDepartments.push(newDept);
    return newDept;
  }

  // Update department
  async updateDepartment(id: string, departmentData: Partial<Omit<Department, 'id'>>): Promise<Department> {
    await new Promise(resolve => setTimeout(resolve, 500));
    const index = mockDepartments.findIndex(d => d.id === id);
    if (index === -1) throw new Error('Department not found');

    mockDepartments[index] = { ...mockDepartments[index], ...departmentData };
    return mockDepartments[index];
  }

  // Delete department
  async deleteDepartment(id: string, options?: { transferTo?: string; forceDelete?: boolean }): Promise<void> {
    await new Promise(resolve => setTimeout(resolve, 500));
    const index = mockDepartments.findIndex(d => d.id === id);
    if (index === -1) throw new Error('Department not found');
    mockDepartments.splice(index, 1);
  }
}

// Export singleton instance
export const departmentService = new DepartmentService();
export default departmentService;