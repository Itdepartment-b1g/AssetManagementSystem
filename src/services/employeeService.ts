import { Employee } from '@/types/employee';
import { mockEmployees } from './mockData';

export interface ApiResponse<T> {
  success: boolean;
  message: string;
  data?: T;
  error?: string;
  details?: any;
}

export interface EmployeeApiResponse {
  id: string;
  name: string;
  email: string;
  department: {
    id: string;
    name: string;
  };
  contact: string;
  createdAt: string;
  updatedAt: string;
}

export interface EmployeesResponse {
  employees: EmployeeApiResponse[];
  total: number;
  active: number;
  inactive: number;
}

class EmployeeService {
  // Get all employees
  async getAllEmployees(activeOnly: boolean = false): Promise<Employee[]> {
    await new Promise(resolve => setTimeout(resolve, 500));
    // Simulation: all mock employees are considered 'active' for now
    return [...mockEmployees];
  }

  // Get employee by ID
  async getEmployeeById(id: string): Promise<Employee> {
    await new Promise(resolve => setTimeout(resolve, 300));
    const employee = mockEmployees.find(e => e.id === id);
    if (!employee) throw new Error('Employee not found');
    return employee;
  }

  // Get employees by department
  async getEmployeesByDepartment(departmentId: string): Promise<Employee[]> {
    await new Promise(resolve => setTimeout(resolve, 400));
    return mockEmployees.filter(e => e.department.id === departmentId);
  }

  // Create new employee
  async createEmployee(employeeData: Omit<Employee, 'id'>): Promise<Employee> {
    await new Promise(resolve => setTimeout(resolve, 600));

    // Simulate API delay and creation
    const newEmployee: Employee = {
      ...employeeData,
      id: `emp-${Date.now()}`,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString()
    };

    mockEmployees.push(newEmployee);
    return newEmployee;
  }

  // Update employee
  async updateEmployee(id: string, employeeData: Partial<Omit<Employee, 'id'>>): Promise<Employee> {
    await new Promise(resolve => setTimeout(resolve, 500));

    const index = mockEmployees.findIndex(e => e.id === id);
    if (index === -1) throw new Error('Employee not found');

    mockEmployees[index] = {
      ...mockEmployees[index],
      ...employeeData,
      updatedAt: new Date().toISOString()
    };

    return mockEmployees[index];
  }

  // Delete employee
  async deleteEmployee(id: string): Promise<void> {
    await new Promise(resolve => setTimeout(resolve, 500));

    const index = mockEmployees.findIndex(e => e.id === id);
    if (index === -1) throw new Error('Employee not found');

    mockEmployees.splice(index, 1);
  }
}

// Export singleton instance
export const employeeService = new EmployeeService();
export default employeeService; 