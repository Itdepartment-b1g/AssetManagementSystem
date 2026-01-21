import React, { useState, useEffect } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Plus, Edit, Trash2, ArrowLeft, Loader2 } from 'lucide-react';
import { useToast } from '@/hooks/use-toast';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle, AlertDialogTrigger } from '@/components/ui/alert-dialog';
import { Employee, Department, ConditionOption, Location, Legend } from '@/types/employee';
import { legendService } from '@/services/legendService';
import { locationService } from '@/services/locationService';
import { conditionService } from '@/services/conditionService';
import { pendingRequestService } from '@/services/pendingRequestService';
import { getCurrentUser, hasRole } from './LoginForm';
import { employeeService } from '@/services/employeeService';
import { departmentService } from '@/services/departmentService';

interface BackendEmployee {
  id: string;
  name: string;
  email: string;
  contact: string;
  department: {
    id: string;
    name: string;
  };
  createdAt: string;
  updatedAt: string;
}

interface BackendDepartment {
  id: string;
  name: string;
  employeeCount: number;
  createdAt: string;
  updatedAt: string;
}

interface DropdownManagementProps {
  employees: Employee[];
  departments: Department[];
  onEmployeeUpdate: (employees: Employee[]) => void;
  onDepartmentUpdate: (departments: Department[]) => void;
  onLegendUpdate: (legends: Legend[]) => void;
  onBack: () => void;
}

const DropdownManagement = ({
  employees,
  departments,
  onEmployeeUpdate,
  onDepartmentUpdate,
  onLegendUpdate,
  onBack
}: DropdownManagementProps) => {
  // Check user role
  const isAdmin = hasRole('Admin');
  const isManager = hasRole('Manager');
  const hasAccess = isAdmin || isManager;
  const currentUser = getCurrentUser();

  // If user doesn't have access, show access denied
  if (!hasAccess) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <Card className="w-full max-w-md">
          <CardHeader>
            <CardTitle className="text-center text-red-600">Access Denied</CardTitle>
            <CardDescription className="text-center">
              You don't have permission to access this page. Only administrators and managers can manage dropdown data.
            </CardDescription>
          </CardHeader>
          <CardContent className="text-center">
            <Button onClick={onBack} variant="outline">
              <ArrowLeft className="w-4 h-4 mr-2" />
              Go Back
            </Button>
          </CardContent>
        </Card>
      </div>
    );
  }

  {
    isManager && (
      <div className="bg-yellow-50 border border-yellow-200 rounded-lg p-4 mb-4">
        <p className="text-yellow-800 text-sm">
          Note: As a manager, your changes will require admin approval before taking effect.
        </p>
      </div>
    )
  }

  const { toast } = useToast();

  // Backend data states
  const [backendEmployees, setBackendEmployees] = useState<Employee[]>([]);
  const [backendDepartments, setBackendDepartments] = useState<Department[]>([]);

  // Loading states
  const [employeesLoading, setEmployeesLoading] = useState(false);
  const [departmentsLoading, setDepartmentsLoading] = useState(false);
  const [operationLoading, setOperationLoading] = useState(false);

  // Editing states
  const [editingEmployee, setEditingEmployee] = useState<Employee | null>(null);
  const [editingDepartment, setEditingDepartment] = useState<Department | null>(null);
  const [editingCondition, setEditingCondition] = useState<ConditionOption | null>(null);
  const [editingLocation, setEditingLocation] = useState<Location | null>(null);
  const [editingLegend, setEditingLegend] = useState<Legend | null>(null);

  // New item states
  const [newEmployee, setNewEmployee] = useState({ name: '', email: '', contact: '+63', department: '' });
  const [newDepartment, setNewDepartment] = useState('');
  const [newCondition, setNewCondition] = useState('');
  const [newLocation, setNewLocation] = useState({ name: '', parentId: '' });
  const [newLegend, setNewLegend] = useState({ name: '', color: '#3b82f6' });

  // Legend-specific state
  const [legends, setLegends] = useState<Legend[]>([]);
  const [legendsLoading, setLegendsLoading] = useState(true);
  const [legendsError, setLegendsError] = useState<string | null>(null);

  // Location-specific state
  const [locations, setLocations] = useState<Location[]>([]);
  const [locationsLoading, setLocationsLoading] = useState(true);
  const [locationsError, setLocationsError] = useState<string | null>(null);

  // Condition-specific state
  const [conditions, setConditions] = useState<ConditionOption[]>([]);
  const [conditionsLoading, setConditionsLoading] = useState(true);
  const [conditionsError, setConditionsError] = useState<string | null>(null);

  // Delete confirmation states
  const [departmentToDelete, setDepartmentToDelete] = useState<Department | null>(null);
  const [employeeToDelete, setEmployeeToDelete] = useState<Employee | null>(null);
  const [conditionToDelete, setConditionToDelete] = useState<ConditionOption | null>(null);
  const [locationToDelete, setLocationToDelete] = useState<Location | null>(null);
  const [legendToDelete, setLegendToDelete] = useState<Legend | null>(null);

  // Mobile tab state
  const [currentTab, setCurrentTab] = useState<string>('employees');

  // Mobile Tab Selector Component
  const MobileTabSelector = ({
    currentTab,
    onTabChange,
    employeeCount,
    departmentCount,
    conditionCount,
    locationCount,
    legendCount
  }: {
    currentTab: string;
    onTabChange: (tab: string) => void;
    employeeCount: number;
    departmentCount: number;
    conditionCount: number;
    locationCount: number;
    legendCount: number;
  }) => {
    const tabOptions = [
      { value: 'employees', label: `Employees (${employeeCount})` },
      { value: 'departments', label: `Departments (${departmentCount})` },
      { value: 'conditions', label: `Conditions (${conditionCount})` },
      { value: 'locations', label: `Locations (${locationCount})` },
      { value: 'legends', label: `Legends (${legendCount})` }
    ];

    return (
      <div className="w-full">
        <Select value={currentTab} onValueChange={onTabChange}>
          <SelectTrigger className="w-full">
            <SelectValue placeholder="Select category" />
          </SelectTrigger>
          <SelectContent>
            {tabOptions.map((option) => (
              <SelectItem key={option.value} value={option.value}>
                {option.label}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>
    );
  };

  // Fetch legends, locations, and conditions on component mount
  useEffect(() => {
    fetchLegends();
    fetchLocations();
    fetchConditions();
    loadEmployees();
    loadDepartments();
  }, []);

  const fetchLegends = async () => {
    try {
      setLegendsLoading(true);
      setLegendsError(null);
      const fetchedLegends = await legendService.getAllLegends();
      setLegends(fetchedLegends);
    } catch (error) {
      console.error('Error fetching legends:', error);
      setLegendsError(error instanceof Error ? error.message : 'Failed to fetch legends');
    } finally {
      setLegendsLoading(false);
    }
  };

  const fetchLocations = async () => {
    try {
      setLocationsLoading(true);
      setLocationsError(null);
      const fetchedLocations = await locationService.getAllLocations();
      setLocations(fetchedLocations);
    } catch (error) {
      console.error('Error fetching locations:', error);
      setLocationsError(error instanceof Error ? error.message : 'Failed to fetch locations');
    } finally {
      setLocationsLoading(false);
    }
  };

  const fetchConditions = async () => {
    try {
      setConditionsLoading(true);
      setConditionsError(null);
      const fetchedConditions = await conditionService.getDropdownConditions();
      setConditions(fetchedConditions);
    } catch (error) {
      console.error('Error fetching conditions:', error);
      setConditionsError(error instanceof Error ? error.message : 'Failed to fetch conditions');
    } finally {
      setConditionsLoading(false);
    }
  };

  // Load employees from backend
  const loadEmployees = async () => {
    setEmployeesLoading(true);
    try {
      const data = await employeeService.getAllEmployees();
      setBackendEmployees(data);
      onEmployeeUpdate(data);
    } catch (error) {
      toast({
        title: "Error loading employees",
        description: error instanceof Error ? error.message : "Failed to load employees",
        variant: "destructive",
      });
    } finally {
      setEmployeesLoading(false);
    }
  };

  // Load departments from backend
  const loadDepartments = async () => {
    setDepartmentsLoading(true);
    try {
      const data = await departmentService.getAllDepartments();
      setBackendDepartments(data);
      onDepartmentUpdate(data);
    } catch (error) {
      toast({
        title: "Error loading departments",
        description: error instanceof Error ? error.message : "Failed to load departments",
        variant: "destructive",
      });
    } finally {
      setDepartmentsLoading(false);
    }
  };

  // Employee CRUD Operations
  const handleAddEmployee = async () => {
    if (!newEmployee.name || !newEmployee.email || !newEmployee.contact || !newEmployee.department) {
      toast({
        title: "Validation Error",
        description: "Please fill in all required fields",
        variant: "destructive",
      });
      return;
    }

    setOperationLoading(true);
    try {
      const isManager = hasRole('Manager');
      const selectedDepartment = departments.find(d => d.id === newEmployee.department);

      const employeeData = {
        name: newEmployee.name,
        email: newEmployee.email,
        contact: newEmployee.contact,
        department: {
          id: newEmployee.department,
          name: selectedDepartment?.name || 'Unknown'
        },
      };

      if (isManager) {
        // Submit as a pending request
        await pendingRequestService.createDropdownRequest('employee', employeeData, `Create new employee: ${newEmployee.name}`);
        toast({
          title: "Request Submitted",
          description: "Your request to add an employee has been submitted for admin approval.",
          variant: "default",
        });
      } else {
        // Direct call for admins
        await employeeService.createEmployee(employeeData);
        toast({
          title: "Success",
          description: "Employee created successfully",
          variant: "default",
        });
        await loadEmployees();
        await loadDepartments(); // Refresh departments to update counts if needed
      }

      setNewEmployee({ name: '', email: '', contact: '+63', department: '' });
    } catch (error) {
      toast({
        title: "Error",
        description: error instanceof Error ? error.message : "Failed to create employee",
        variant: "destructive",
      });
    } finally {
      setOperationLoading(false);
    }
  };

  const handleUpdateEmployee = async () => {
    if (!editingEmployee) return;

    setOperationLoading(true);
    try {
      const isManager = hasRole('Manager');
      const selectedDepartment = departments.find(d => d.name === editingEmployee.department.name); // editingEmployee.department might be object or string depending on previous loads?
      // Wait, editingEmployee comes from backendEmployees which is Employee[].

      const updateData = {
        name: editingEmployee.name,
        email: editingEmployee.email,
        contact: editingEmployee.contact,
        department: editingEmployee.department, // Keep existing department object
      };

      if (isManager) {
        // Submit as a pending request
        await pendingRequestService.updateDropdownRequest(
          'employee',
          editingEmployee.id,
          updateData,
          `Update employee: ${editingEmployee.name}`
        );
        toast({
          title: "Request Submitted",
          description: "Your request to update the employee has been submitted for admin approval.",
          variant: "default",
        });
      } else {
        // Direct call for admins
        await employeeService.updateEmployee(editingEmployee.id, updateData);
        toast({
          title: "Success",
          description: "Employee updated successfully",
          variant: "default",
        });
        await loadEmployees();
        await loadDepartments();
      }

      setEditingEmployee(null);
    } catch (error) {
      toast({
        title: "Error",
        description: error instanceof Error ? error.message : "Failed to update employee",
        variant: "destructive",
      });
    } finally {
      setOperationLoading(false);
    }
  };

  const handleDeleteEmployee = async (id: string, name: string) => {
    setOperationLoading(true);
    try {
      const isManager = hasRole('Manager');

      if (isManager) {
        // Submit as a pending request
        await pendingRequestService.deleteDropdownRequest('employee', id, `Delete employee: ${name}`);
        toast({
          title: "Request Submitted",
          description: "Your request to delete the employee has been submitted for admin approval.",
          variant: "default",
        });
      } else {
        // Direct call for admins
        await employeeService.deleteEmployee(id);
        toast({
          title: "Success",
          description: "Employee deleted successfully",
          variant: "default",
        });
        await loadEmployees();
        await loadDepartments();
      }

      setEmployeeToDelete(null);
    } catch (error) {
      toast({
        title: "Error",
        description: error instanceof Error ? error.message : "Failed to delete employee",
        variant: "destructive",
      });
    } finally {
      setOperationLoading(false);
    }
  };

  // Department CRUD Operations
  const handleAddDepartment = async () => {
    if (!newDepartment.trim()) {
      toast({
        title: "Validation Error",
        description: "Please enter a department name",
        variant: "destructive",
      });
      return;
    }

    setOperationLoading(true);
    try {
      const isManager = hasRole('Manager');

      if (isManager) {
        // Submit as a pending request
        await pendingRequestService.createDropdownRequest(
          'department',
          { name: newDepartment.trim() },
          `Create new department: ${newDepartment.trim()}`
        );
        toast({
          title: "Request Submitted",
          description: "Your request to add a department has been submitted for admin approval.",
          variant: "default",
        });
      } else {
        // Direct call for admins
        await departmentService.createDepartment({ name: newDepartment.trim() });
        toast({
          title: "Success",
          description: "Department created successfully",
          variant: "default",
        });
        await loadDepartments();
      }

      setNewDepartment('');
    } catch (error) {
      toast({
        title: "Error",
        description: error instanceof Error ? error.message : "Failed to create department",
        variant: "destructive",
      });
    } finally {
      setOperationLoading(false);
    }
  };

  const handleUpdateDepartment = async () => {
    if (!editingDepartment) return;

    setOperationLoading(true);
    try {
      const isManager = hasRole('Manager');

      if (isManager) {
        // Submit as a pending request
        await pendingRequestService.updateDropdownRequest(
          'department',
          editingDepartment.id,
          { name: editingDepartment.name },
          `Update department: ${editingDepartment.name}`
        );
        toast({
          title: "Request Submitted",
          description: "Your request to update the department has been submitted for admin approval.",
          variant: "default",
        });
      } else {
        // Direct call for admins
        await departmentService.updateDepartment(editingDepartment.id, { name: editingDepartment.name });
        toast({
          title: "Success",
          description: "Department updated successfully",
          variant: "default",
        });
        await loadDepartments();
        await loadEmployees(); // Refresh likely needed for counts or consistency
      }

      setEditingDepartment(null);
    } catch (error) {
      toast({
        title: "Error",
        description: error instanceof Error ? error.message : "Failed to update department",
        variant: "destructive",
      });
    } finally {
      setOperationLoading(false);
    }
  };

  const handleDeleteDepartment = async (id: string) => {
    try {
      const isManager = hasRole('Manager');
      setDepartmentsLoading(true);

      if (isManager) {
        // Submit as a pending request
        await pendingRequestService.deleteDropdownRequest(
          'department',
          id,
          `Delete department: ${departmentToDelete?.name || 'Unknown'}`
        );
        toast({
          title: "Request Submitted",
          description: "Your request to delete the department has been submitted for admin approval.",
          variant: "default",
        });
      } else {
        // Direct call for admins
        await departmentService.deleteDepartment(id);

        // Update local status
        onDepartmentUpdate(departments.filter(dept => dept.id !== id));
        await loadDepartments();

        toast({
          title: "Success",
          description: `Department "${departmentToDelete?.name || 'Unknown'}" has been deleted successfully.`,
          variant: "default",
        });
      }

      setDepartmentToDelete(null);
    } catch (error) {
      console.error('Error deleting department:', error);
      toast({
        title: "Error",
        description: error instanceof Error ? error.message : "Failed to delete department",
        variant: "destructive",
      });
    } finally {
      setDepartmentsLoading(false);
    }
  };

  // Condition CRUD Operations
  const handleAddCondition = async () => {
    if (!newCondition.trim()) {
      toast({
        title: "Validation Error",
        description: "Please enter a condition name",
        variant: "destructive",
      });
      return;
    }

    setOperationLoading(true);
    try {
      const isManager = hasRole('Manager');

      if (isManager) {
        // Submit as a pending request
        await pendingRequestService.createDropdownRequest(
          'condition',
          { name: newCondition.trim() },
          `Create new condition: ${newCondition.trim()}`
        );
        toast({
          title: "Request Submitted",
          description: "Your request to add a condition has been submitted for admin approval.",
          variant: "default",
        });
      } else {
        // Direct call for admins
        await conditionService.createCondition({ name: newCondition.trim(), active: true });
        toast({
          title: "Success",
          description: "Condition created successfully",
          variant: "default",
        });
        await fetchConditions();
      }

      setNewCondition('');
    } catch (error) {
      toast({
        title: "Error",
        description: error instanceof Error ? error.message : "Failed to create condition",
        variant: "destructive",
      });
    } finally {
      setOperationLoading(false);
    }
  };

  const handleUpdateCondition = async () => {
    if (!editingCondition) return;

    setOperationLoading(true);
    try {
      const isManager = hasRole('Manager');

      if (isManager) {
        // Submit as a pending request
        await pendingRequestService.updateDropdownRequest(
          'condition',
          editingCondition.id,
          { name: editingCondition.name },
          `Update condition: ${editingCondition.name}`
        );
        toast({
          title: "Request Submitted",
          description: "Your request to update the condition has been submitted for admin approval.",
          variant: "default",
        });
      } else {
        // Direct call for admins
        await conditionService.updateCondition(editingCondition.id, { name: editingCondition.name });
        toast({
          title: "Success",
          description: "Condition updated successfully",
          variant: "default",
        });
        await fetchConditions();
      }

      setEditingCondition(null);
    } catch (error) {
      toast({
        title: "Error",
        description: error instanceof Error ? error.message : "Failed to update condition",
        variant: "destructive",
      });
    } finally {
      setOperationLoading(false);
    }
  };

  const handleDeleteCondition = async (id: string) => {
    setOperationLoading(true);
    try {
      const isManager = hasRole('Manager');

      if (isManager) {
        // Submit as a pending request
        await pendingRequestService.deleteDropdownRequest(
          'condition',
          id,
          `Delete condition: ${conditionToDelete?.name || 'Unknown'}`
        );
        toast({
          title: "Request Submitted",
          description: "Your request to delete the condition has been submitted for admin approval.",
          variant: "default",
        });
      } else {
        // Direct call for admins
        await conditionService.deleteCondition(id);
        toast({
          title: "Success",
          description: "Condition deleted successfully",
          variant: "default",
        });
        await fetchConditions();
      }

      setConditionToDelete(null);
    } catch (error) {
      toast({
        title: "Error",
        description: error instanceof Error ? error.message : "Failed to delete condition",
        variant: "destructive",
      });
    } finally {
      setOperationLoading(false);
    }
  };

  // Location CRUD Operations
  const handleAddLocation = async () => {
    if (!newLocation.name.trim()) {
      toast({
        title: "Validation Error",
        description: "Please enter a location name",
        variant: "destructive",
      });
      return;
    }

    setOperationLoading(true);
    try {
      const isManager = hasRole('Manager');
      const locationData = {
        name: newLocation.name,
        parentId: newLocation.parentId || undefined,
        active: true
      };

      if (isManager) {
        // Submit as a pending request
        await pendingRequestService.createDropdownRequest(
          'location',
          locationData,
          `Create new location: ${newLocation.name}`
        );
        toast({
          title: "Request Submitted",
          description: "Your request to add a location has been submitted for admin approval.",
          variant: "default",
        });
      } else {
        // Direct call for admins
        await locationService.createLocation(locationData);
        toast({
          title: "Success",
          description: "Location created successfully",
          variant: "default",
        });
        await fetchLocations();
      }

      setNewLocation({ name: '', parentId: '' });
    } catch (error) {
      toast({
        title: "Error",
        description: error instanceof Error ? error.message : "Failed to create location",
        variant: "destructive",
      });
    } finally {
      setOperationLoading(false);
    }
  };

  const handleUpdateLocation = async () => {
    if (!editingLocation) return;

    setOperationLoading(true);
    try {
      const isManager = hasRole('Manager');
      const updateData = {
        name: editingLocation.name,
        parentId: editingLocation.parentId || undefined
      };

      if (isManager) {
        // Submit as a pending request
        await pendingRequestService.updateDropdownRequest(
          'location',
          editingLocation.id,
          updateData,
          `Update location: ${editingLocation.name}`
        );
        toast({
          title: "Request Submitted",
          description: "Your request to update the location has been submitted for admin approval.",
          variant: "default",
        });
      } else {
        // Direct call for admins
        await locationService.updateLocation(editingLocation.id, updateData);
        toast({
          title: "Success",
          description: "Location updated successfully",
          variant: "default",
        });
        await fetchLocations();
      }

      setEditingLocation(null);
    } catch (error) {
      toast({
        title: "Error",
        description: error instanceof Error ? error.message : "Failed to update location",
        variant: "destructive",
      });
    } finally {
      setOperationLoading(false);
    }
  };

  const handleDeleteLocation = async (id: string) => {
    setOperationLoading(true);
    try {
      const isManager = hasRole('Manager');

      if (isManager) {
        // Submit as a pending request
        await pendingRequestService.deleteDropdownRequest(
          'location',
          id,
          `Delete location: ${locationToDelete?.name || 'Unknown'}`
        );
        toast({
          title: "Request Submitted",
          description: "Your request to delete the location has been submitted for admin approval.",
          variant: "default",
        });
      } else {
        // Direct call for admins
        await locationService.deleteLocation(id);
        toast({
          title: "Success",
          description: "Location deleted successfully",
          variant: "default",
        });
        await fetchLocations();
      }

      setLocationToDelete(null);
    } catch (error) {
      toast({
        title: "Error",
        description: error instanceof Error ? error.message : "Failed to delete location",
        variant: "destructive",
      });
    } finally {
      setOperationLoading(false);
    }
  };

  // Legend CRUD Operations
  const handleAddLegend = async () => {
    if (!newLegend.name.trim() || !newLegend.color) {
      toast({
        title: "Validation Error",
        description: "Please enter a legend name and select a color",
        variant: "destructive",
      });
      return;
    }

    setOperationLoading(true);
    try {
      const isManager = hasRole('Manager');
      const legendData = {
        name: newLegend.name,
        color: newLegend.color,
        active: true
      };

      if (isManager) {
        // Submit as a pending request
        await pendingRequestService.createDropdownRequest(
          'legend',
          legendData,
          `Create new legend: ${newLegend.name}`
        );
        toast({
          title: "Request Submitted",
          description: "Your request to add a legend has been submitted for admin approval.",
          variant: "default",
        });
      } else {
        // Direct call for admins
        await legendService.createLegend(legendData);
        toast({
          title: "Success",
          description: "Legend created successfully",
          variant: "default",
        });
        await fetchLegends();
        // Notify parent to refresh legends
        onLegendUpdate(await legendService.getAllLegends());
      }

      setNewLegend({ name: '', color: '#3b82f6' });
    } catch (error) {
      toast({
        title: "Error",
        description: error instanceof Error ? error.message : "Failed to create legend",
        variant: "destructive",
      });
    } finally {
      setOperationLoading(false);
    }
  };

  const handleUpdateLegend = async () => {
    if (!editingLegend) return;

    setOperationLoading(true);
    try {
      const isManager = hasRole('Manager');
      const updateData = {
        name: editingLegend.name,
        color: editingLegend.color
      };

      if (isManager) {
        // Submit as a pending request
        await pendingRequestService.updateDropdownRequest(
          'legend',
          editingLegend.id,
          updateData,
          `Update legend: ${editingLegend.name}`
        );
        toast({
          title: "Request Submitted",
          description: "Your request to update the legend has been submitted for admin approval.",
          variant: "default",
        });
      } else {
        // Direct call for admins
        await legendService.updateLegend(editingLegend.id, updateData);
        toast({
          title: "Success",
          description: "Legend updated successfully",
          variant: "default",
        });
        await fetchLegends();
        // Notify parent
        onLegendUpdate(await legendService.getAllLegends());
      }

      setEditingLegend(null);
    } catch (error) {
      toast({
        title: "Error",
        description: error instanceof Error ? error.message : "Failed to update legend",
        variant: "destructive",
      });
    } finally {
      setOperationLoading(false);
    }
  };

  const handleDeleteLegend = async (id: string) => {
    setOperationLoading(true);
    try {
      const isManager = hasRole('Manager');

      if (isManager) {
        // Submit as a pending request
        await pendingRequestService.deleteDropdownRequest(
          'legend',
          id,
          `Delete legend: ${legendToDelete?.name || 'Unknown'}`
        );
        toast({
          title: "Request Submitted",
          description: "Your request to delete the legend has been submitted for admin approval.",
          variant: "default",
        });
      } else {
        // Direct call for admins
        await legendService.deleteLegend(id);
        toast({
          title: "Success",
          description: "Legend deleted successfully",
          variant: "default",
        });
        await fetchLegends();
        // Notify parent
        onLegendUpdate(await legendService.getAllLegends());
      }

      setLegendToDelete(null);
    } catch (error) {
      toast({
        title: "Error",
        description: error instanceof Error ? error.message : "Failed to delete legend",
        variant: "destructive",
      });
    } finally {
      setOperationLoading(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="bg-white rounded-xl border border-zinc-200 shadow-sm overflow-hidden">
        <Tabs value={currentTab} onValueChange={setCurrentTab} className="w-full">
          {/* Header & Tabs */}
          <div className="border-b border-zinc-100 px-6 py-4 flex flex-col md:flex-row gap-4 justify-between items-center">
            <div>
              <h2 className="text-lg font-bold text-zinc-900">Manage System Data</h2>
              <p className="text-sm text-zinc-500">Configure employees, locations, and asset categories</p>
            </div>

            {/* Desktop Tabs */}
            <TabsList className="hidden md:inline-flex bg-zinc-100/50 p-1 rounded-xl">
              <TabsTrigger value="employees" className="rounded-lg px-4 py-2 text-sm font-medium data-[state=active]:bg-white data-[state=active]:text-indigo-600 data-[state=active]:shadow-sm transition-all">
                Employees ({backendEmployees.length})
              </TabsTrigger>
              <TabsTrigger value="departments" className="rounded-lg px-4 py-2 text-sm font-medium data-[state=active]:bg-white data-[state=active]:text-indigo-600 data-[state=active]:shadow-sm transition-all">
                Departments ({backendDepartments.length})
              </TabsTrigger>
              <TabsTrigger value="conditions" className="rounded-lg px-4 py-2 text-sm font-medium data-[state=active]:bg-white data-[state=active]:text-indigo-600 data-[state=active]:shadow-sm transition-all">
                Conditions
              </TabsTrigger>
              <TabsTrigger value="locations" className="rounded-lg px-4 py-2 text-sm font-medium data-[state=active]:bg-white data-[state=active]:text-indigo-600 data-[state=active]:shadow-sm transition-all">
                Locations
              </TabsTrigger>
              <TabsTrigger value="legends" className="rounded-lg px-4 py-2 text-sm font-medium data-[state=active]:bg-white data-[state=active]:text-indigo-600 data-[state=active]:shadow-sm transition-all">
                Legends
              </TabsTrigger>
            </TabsList>

            {/* Mobile Dropdown */}
            <div className="md:hidden w-full">
              <MobileTabSelector
                currentTab={currentTab}
                onTabChange={setCurrentTab}
                employeeCount={backendEmployees.length}
                departmentCount={backendDepartments.length}
                conditionCount={conditions.length}
                locationCount={locations.length}
                legendCount={legends.length}
              />
            </div>
          </div>

          <div className="p-6">

            <TabsContent value="employees">
              <div className="space-y-4">
                <Card>
                  <CardHeader>
                    <CardTitle>Add New Employee</CardTitle>
                  </CardHeader>
                  <CardContent>
                    <div className="grid grid-cols-2 gap-4">
                      <div>
                        <Label htmlFor="empName">Name *</Label>
                        <Input
                          id="empName"
                          value={newEmployee.name}
                          onChange={(e) => setNewEmployee({ ...newEmployee, name: e.target.value })}
                          placeholder="Employee name"
                          disabled={operationLoading}
                        />
                      </div>
                      <div>
                        <Label htmlFor="empEmail">Email *</Label>
                        <Input
                          id="empEmail"
                          value={newEmployee.email}
                          onChange={(e) => setNewEmployee({ ...newEmployee, email: e.target.value })}
                          placeholder="Employee email"
                          disabled={operationLoading}
                        />
                      </div>
                      <div>
                        <Label htmlFor="empContact">Contact *</Label>
                        <Input
                          id="empContact"
                          value={newEmployee.contact}
                          onChange={(e) => {
                            let value = e.target.value;

                            // Ensure prefix
                            if (!value.startsWith('+63')) {
                              value = '+63' + value.replace(/^\+?63?/, '');
                            }

                            // Clean and limit length
                            const prefix = '+63';
                            const rest = value.substring(3).replace(/\D/g, ''); // Remove non-digits

                            // Limit to 10 digits
                            const truncatedRest = rest.slice(0, 10);

                            setNewEmployee({ ...newEmployee, contact: prefix + truncatedRest });
                          }}
                          placeholder="+639123456789"
                          disabled={operationLoading}
                        />
                      </div>
                      <div>
                        <Label htmlFor="empDept">Department *</Label>
                        <Select
                          value={newEmployee.department}
                          onValueChange={(value) => setNewEmployee({ ...newEmployee, department: value })}
                          disabled={operationLoading}
                        >
                          <SelectTrigger>
                            <SelectValue placeholder="Select department" />
                          </SelectTrigger>
                          <SelectContent>
                            {backendDepartments.map((dept) => (
                              <SelectItem key={dept.id} value={dept.id}>
                                {dept.name} ({dept.employeeCount} employees)
                              </SelectItem>
                            ))}
                          </SelectContent>
                        </Select>
                      </div>
                    </div>
                    <Button
                      className="mt-4"
                      onClick={handleAddEmployee}
                      disabled={operationLoading}
                    >
                      {operationLoading ? (
                        <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                      ) : (
                        <Plus className="w-4 h-4 mr-2" />
                      )}
                      Add Employee
                    </Button>
                  </CardContent>
                </Card>

                {employeesLoading ? (
                  <div className="flex items-center justify-center p-8">
                    <Loader2 className="w-6 h-6 animate-spin mr-2" />
                    Loading employees...
                  </div>
                ) : (
                  <Table>
                    <TableHeader>
                      <TableRow>
                        <TableHead>Name</TableHead>
                        <TableHead>Email</TableHead>
                        <TableHead>Contact</TableHead>
                        <TableHead>Department</TableHead>
                        <TableHead>Actions</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {backendEmployees.map((employee) => (
                        <TableRow key={employee.id}>
                          <TableCell>
                            {editingEmployee?.id === employee.id ? (
                              <Input
                                value={editingEmployee.name}
                                onChange={(e) => setEditingEmployee({ ...editingEmployee, name: e.target.value })}
                                disabled={operationLoading}
                              />
                            ) : (
                              employee.name
                            )}
                          </TableCell>
                          <TableCell>
                            {editingEmployee?.id === employee.id ? (
                              <Input
                                value={editingEmployee.email}
                                onChange={(e) => setEditingEmployee({ ...editingEmployee, email: e.target.value })}
                                disabled={operationLoading}
                              />
                            ) : (
                              employee.email
                            )}
                          </TableCell>
                          <TableCell>
                            {editingEmployee?.id === employee.id ? (
                              <Input
                                value={editingEmployee.contact}
                                onChange={(e) => {
                                  let value = e.target.value;

                                  // Ensure prefix
                                  if (!value.startsWith('+63')) {
                                    value = '+63' + value.replace(/^\+?63?/, '');
                                  }

                                  // Clean and limit length
                                  const prefix = '+63';
                                  const rest = value.substring(3).replace(/\D/g, ''); // Remove non-digits

                                  // Limit to 10 digits
                                  const truncatedRest = rest.slice(0, 10);

                                  setEditingEmployee({ ...editingEmployee, contact: prefix + truncatedRest });
                                }}
                                disabled={operationLoading}
                              />
                            ) : (
                              employee.contact
                            )}
                          </TableCell>
                          <TableCell>
                            {editingEmployee?.id === employee.id ? (
                              <Select
                                value={editingEmployee.department.name}
                                onValueChange={(value) => setEditingEmployee({
                                  ...editingEmployee,
                                  department: { ...editingEmployee.department, name: value }
                                })}
                                disabled={operationLoading}
                              >
                                <SelectTrigger className="w-full">
                                  <SelectValue />
                                </SelectTrigger>
                                <SelectContent>
                                  {backendDepartments.map((dept) => (
                                    <SelectItem key={dept.id} value={dept.name}>
                                      {dept.name} ({dept.employeeCount} employees)
                                    </SelectItem>
                                  ))}
                                </SelectContent>
                              </Select>
                            ) : (
                              employee.department.name
                            )}
                          </TableCell>
                          <TableCell>
                            <div className="flex space-x-2">
                              {editingEmployee?.id === employee.id ? (
                                <Button
                                  size="sm"
                                  onClick={handleUpdateEmployee}
                                  disabled={operationLoading}
                                >
                                  {operationLoading ? (
                                    <Loader2 className="w-4 h-4 animate-spin" />
                                  ) : (
                                    'Save'
                                  )}
                                </Button>
                              ) : (
                                <Button
                                  variant="outline"
                                  size="sm"
                                  onClick={() => setEditingEmployee(employee)}
                                  disabled={operationLoading}
                                >
                                  <Edit className="w-4 h-4" />
                                </Button>
                              )}
                              <AlertDialog>
                                <AlertDialogTrigger asChild>
                                  <Button
                                    variant="outline"
                                    size="sm"
                                    onClick={() => setEmployeeToDelete(employee)}
                                    disabled={operationLoading}
                                  >
                                    <Trash2 className="w-4 h-4" />
                                  </Button>
                                </AlertDialogTrigger>
                                <AlertDialogContent>
                                  <AlertDialogHeader>
                                    <AlertDialogTitle>Are you sure you want to delete?</AlertDialogTitle>
                                    <AlertDialogDescription>
                                      This will permanently delete the employee "{employee.name}". This action cannot be undone.
                                    </AlertDialogDescription>
                                  </AlertDialogHeader>
                                  <AlertDialogFooter>
                                    <AlertDialogCancel onClick={() => setEmployeeToDelete(null)}>No</AlertDialogCancel>
                                    <AlertDialogAction
                                      onClick={() => handleDeleteEmployee(employee.id, employee.name)}
                                      className="bg-red-600 hover:bg-red-700"
                                    >
                                      Yes
                                    </AlertDialogAction>
                                  </AlertDialogFooter>
                                </AlertDialogContent>
                              </AlertDialog>
                            </div>
                          </TableCell>
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
                )}
              </div>
            </TabsContent>

            <TabsContent value="departments">
              <div className="space-y-4">
                <Card>
                  <CardHeader>
                    <CardTitle>Add New Department</CardTitle>
                  </CardHeader>
                  <CardContent>
                    <div className="flex gap-4">
                      <Input
                        value={newDepartment}
                        onChange={(e) => setNewDepartment(e.target.value)}
                        placeholder="Department name"
                        disabled={operationLoading}
                      />
                      <Button
                        onClick={handleAddDepartment}
                        disabled={operationLoading}
                      >
                        {operationLoading ? (
                          <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                        ) : (
                          <Plus className="w-4 h-4 mr-2" />
                        )}
                        Add Department
                      </Button>
                    </div>
                  </CardContent>
                </Card>

                {departmentsLoading ? (
                  <div className="flex items-center justify-center p-8">
                    <Loader2 className="w-6 h-6 animate-spin mr-2" />
                    Loading departments...
                  </div>
                ) : (
                  <Table>
                    <TableHeader>
                      <TableRow>
                        <TableHead>Department Name</TableHead>
                        <TableHead>Employee Count</TableHead>
                        <TableHead>Actions</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {backendDepartments.map((department) => (
                        <TableRow key={department.id}>
                          <TableCell>
                            {editingDepartment?.id === department.id ? (
                              <Input
                                value={editingDepartment.name}
                                onChange={(e) => setEditingDepartment({ ...editingDepartment, name: e.target.value })}
                                disabled={operationLoading}
                              />
                            ) : (
                              department.name
                            )}
                          </TableCell>
                          <TableCell>
                            <span className="text-sm text-gray-600">
                              {department.employeeCount} employee{department.employeeCount !== 1 ? 's' : ''}
                            </span>
                          </TableCell>
                          <TableCell>
                            <div className="flex space-x-2">
                              {editingDepartment?.id === department.id ? (
                                <Button
                                  size="sm"
                                  onClick={handleUpdateDepartment}
                                  disabled={operationLoading}
                                >
                                  {operationLoading ? (
                                    <Loader2 className="w-4 h-4 animate-spin" />
                                  ) : (
                                    'Save'
                                  )}
                                </Button>
                              ) : (
                                <Button
                                  variant="outline"
                                  size="sm"
                                  onClick={() => setEditingDepartment(department)}
                                  disabled={operationLoading}
                                >
                                  <Edit className="w-4 h-4" />
                                </Button>
                              )}
                              <AlertDialog>
                                <AlertDialogTrigger asChild>
                                  <Button
                                    variant="outline"
                                    size="sm"
                                    onClick={() => setDepartmentToDelete(department)}
                                    disabled={operationLoading}
                                  >
                                    <Trash2 className="w-4 h-4" />
                                  </Button>
                                </AlertDialogTrigger>
                                <AlertDialogContent>
                                  <AlertDialogHeader>
                                    <AlertDialogTitle>Are you sure you want to delete?</AlertDialogTitle>
                                    <AlertDialogDescription>
                                      This will permanently delete the department "{department.name}". This action cannot be undone.
                                    </AlertDialogDescription>
                                  </AlertDialogHeader>
                                  <AlertDialogFooter>
                                    <AlertDialogCancel onClick={() => setDepartmentToDelete(null)}>No</AlertDialogCancel>
                                    <AlertDialogAction
                                      onClick={() => handleDeleteDepartment(department.id)}
                                      className="bg-red-600 hover:bg-red-700"
                                    >
                                      Yes
                                    </AlertDialogAction>
                                  </AlertDialogFooter>
                                </AlertDialogContent>
                              </AlertDialog>
                            </div>
                          </TableCell>
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
                )}
              </div>
            </TabsContent>

            <TabsContent value="conditions">
              <div className="space-y-4">
                {conditionsError && (
                  <div className="bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded">
                    <strong>Error:</strong> {conditionsError}
                    <Button
                      variant="outline"
                      size="sm"
                      className="ml-2"
                      onClick={fetchConditions}
                    >
                      Retry
                    </Button>
                  </div>
                )}

                <Card>
                  <CardHeader>
                    <CardTitle>Add New Condition</CardTitle>
                  </CardHeader>
                  <CardContent>
                    <div className="flex gap-4">
                      <Input
                        value={newCondition}
                        onChange={(e) => setNewCondition(e.target.value)}
                        placeholder="Condition name"
                        disabled={conditionsLoading}
                      />
                      <Button onClick={handleAddCondition} disabled={conditionsLoading}>
                        {conditionsLoading ? (
                          <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                        ) : (
                          <Plus className="w-4 h-4 mr-2" />
                        )}
                        Add Condition
                      </Button>
                    </div>
                  </CardContent>
                </Card>

                {conditionsLoading ? (
                  <div className="flex items-center justify-center py-8">
                    <Loader2 className="w-8 h-8 animate-spin" />
                    <span className="ml-2">Loading conditions...</span>
                  </div>
                ) : (
                  <Table>
                    <TableHeader>
                      <TableRow>
                        <TableHead>Condition Name</TableHead>
                        <TableHead>Actions</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {conditions.map((condition) => (
                        <TableRow key={condition.id}>
                          <TableCell>
                            {editingCondition?.id === condition.id ? (
                              <Input
                                value={editingCondition.name}
                                onChange={(e) => setEditingCondition({ ...editingCondition, name: e.target.value })}
                              />
                            ) : (
                              condition.name
                            )}
                          </TableCell>
                          <TableCell>
                            <div className="flex space-x-2">
                              {editingCondition?.id === condition.id ? (
                                <Button size="sm" onClick={handleUpdateCondition}>
                                  Save
                                </Button>
                              ) : (
                                <Button
                                  variant="outline"
                                  size="sm"
                                  onClick={() => setEditingCondition(condition)}
                                >
                                  <Edit className="w-4 h-4" />
                                </Button>
                              )}
                              <AlertDialog>
                                <AlertDialogTrigger asChild>
                                  <Button
                                    variant="outline"
                                    size="sm"
                                    onClick={() => setConditionToDelete(condition)}
                                  >
                                    <Trash2 className="w-4 h-4" />
                                  </Button>
                                </AlertDialogTrigger>
                                <AlertDialogContent>
                                  <AlertDialogHeader>
                                    <AlertDialogTitle>Are you sure you want to delete?</AlertDialogTitle>
                                    <AlertDialogDescription>
                                      This will permanently delete the condition "{condition.name}". This action cannot be undone.
                                    </AlertDialogDescription>
                                  </AlertDialogHeader>
                                  <AlertDialogFooter>
                                    <AlertDialogCancel onClick={() => setConditionToDelete(null)}>No</AlertDialogCancel>
                                    <AlertDialogAction
                                      onClick={() => handleDeleteCondition(condition.id)}
                                      className="bg-red-600 hover:bg-red-700"
                                    >
                                      Yes
                                    </AlertDialogAction>
                                  </AlertDialogFooter>
                                </AlertDialogContent>
                              </AlertDialog>
                            </div>
                          </TableCell>
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
                )}
              </div>
            </TabsContent>

            <TabsContent value="locations">
              <div className="space-y-4">
                {locationsError && (
                  <div className="bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded">
                    <strong>Error:</strong> {locationsError}
                    <Button
                      variant="outline"
                      size="sm"
                      className="ml-2"
                      onClick={fetchLocations}
                    >
                      Retry
                    </Button>
                  </div>
                )}

                <Card>
                  <CardHeader>
                    <CardTitle>Add New Location</CardTitle>
                  </CardHeader>
                  <CardContent>
                    <div className="flex gap-4">
                      <Input
                        value={newLocation.name}
                        onChange={(e) => setNewLocation({ ...newLocation, name: e.target.value })}
                        placeholder="Location name"
                        disabled={locationsLoading}
                      />
                      <Input
                        value={newLocation.parentId}
                        onChange={(e) => setNewLocation({ ...newLocation, parentId: e.target.value })}
                        placeholder="Parent (optional, e.g. 1404, 1401)"
                        disabled={locationsLoading}
                      />
                      <Button onClick={handleAddLocation} disabled={locationsLoading}>
                        {locationsLoading ? (
                          <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                        ) : (
                          <Plus className="w-4 h-4 mr-2" />
                        )}
                        Add Location
                      </Button>
                    </div>
                  </CardContent>
                </Card>

                {locationsLoading ? (
                  <div className="flex items-center justify-center py-8">
                    <Loader2 className="w-8 h-8 animate-spin" />
                    <span className="ml-2">Loading locations...</span>
                  </div>
                ) : (
                  <Table>
                    <TableHeader>
                      <TableRow>
                        <TableHead>Location Name</TableHead>
                        <TableHead>Parent</TableHead>
                        <TableHead>Actions</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {locations.map((location) => (
                        <TableRow key={location.id}>
                          <TableCell>
                            {editingLocation?.id === location.id ? (
                              <Input
                                value={editingLocation.name}
                                onChange={(e) => setEditingLocation({ ...editingLocation, name: e.target.value })}
                              />
                            ) : (
                              location.name
                            )}
                          </TableCell>
                          <TableCell>
                            {editingLocation?.id === location.id ? (
                              <Input
                                value={editingLocation.parentId || ''}
                                onChange={(e) => setEditingLocation({ ...editingLocation, parentId: e.target.value })}
                                placeholder="Parent (optional)"
                              />
                            ) : (
                              <span className={location.parentId ? 'text-gray-700' : 'text-gray-400 italic'}>
                                {location.parentId || 'Root level'}
                              </span>

                            )}
                          </TableCell>
                          <TableCell>
                            <div className="flex space-x-2">
                              {editingLocation?.id === location.id ? (
                                <Button size="sm" onClick={handleUpdateLocation}>
                                  Save
                                </Button>
                              ) : (
                                <Button
                                  variant="outline"
                                  size="sm"
                                  onClick={() => setEditingLocation(location)}
                                >
                                  <Edit className="w-4 h-4" />
                                </Button>
                              )}
                              <AlertDialog>
                                <AlertDialogTrigger asChild>
                                  <Button
                                    variant="outline"
                                    size="sm"
                                    onClick={() => setLocationToDelete(location)}
                                  >
                                    <Trash2 className="w-4 h-4" />
                                  </Button>
                                </AlertDialogTrigger>
                                <AlertDialogContent>
                                  <AlertDialogHeader>
                                    <AlertDialogTitle>Are you sure you want to delete?</AlertDialogTitle>
                                    <AlertDialogDescription>
                                      This will permanently delete the location "{location.name}". This action cannot be undone.
                                    </AlertDialogDescription>
                                  </AlertDialogHeader>
                                  <AlertDialogFooter>
                                    <AlertDialogCancel onClick={() => setLocationToDelete(null)}>No</AlertDialogCancel>
                                    <AlertDialogAction
                                      onClick={() => handleDeleteLocation(location.id)}
                                      className="bg-red-600 hover:bg-red-700"
                                    >
                                      Yes
                                    </AlertDialogAction>
                                  </AlertDialogFooter>
                                </AlertDialogContent>
                              </AlertDialog>
                            </div>
                          </TableCell>
                        </TableRow>
                      ))}
                      {locations.length === 0 && !locationsLoading && (
                        <TableRow>
                          <TableCell colSpan={3} className="text-center py-8 text-gray-500">
                            No locations found. Create your first location above.
                          </TableCell>
                        </TableRow>
                      )}
                    </TableBody>
                  </Table>
                )}
              </div>
            </TabsContent>

            <TabsContent value="legends">
              <div className="space-y-4">
                {legendsError && (
                  <div className="bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded">
                    <strong>Error:</strong> {legendsError}
                    <Button
                      variant="outline"
                      size="sm"
                      className="ml-2"
                      onClick={fetchLegends}
                    >
                      Retry
                    </Button>
                  </div>
                )}

                <Card>
                  <CardHeader>
                    <CardTitle>Add Legend</CardTitle>
                  </CardHeader>
                  <CardContent>
                    <div className="flex gap-4 items-center">
                      <Input
                        value={newLegend.name}
                        onChange={(e) => setNewLegend({ ...newLegend, name: e.target.value })}
                        placeholder="Legend name"
                        disabled={legendsLoading}
                      />
                      <input
                        type="color"
                        value={newLegend.color}
                        onChange={(e) => setNewLegend({ ...newLegend, color: e.target.value })}
                        title="Pick color"
                        className="w-10 h-10 p-0 border-none bg-transparent cursor-pointer"
                        disabled={legendsLoading}
                      />
                      <Button onClick={handleAddLegend} disabled={legendsLoading}>
                        {legendsLoading ? (
                          <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                        ) : (
                          <Plus className="w-4 h-4 mr-2" />
                        )}
                        Add Legend
                      </Button>
                    </div>
                  </CardContent>
                </Card>

                {legendsLoading ? (
                  <div className="flex items-center justify-center py-8">
                    <Loader2 className="w-8 h-8 animate-spin" />
                    <span className="ml-2">Loading legends...</span>
                  </div>
                ) : (
                  <Table>
                    <TableHeader>
                      <TableRow>
                        <TableHead>Legend Name</TableHead>
                        <TableHead>Color</TableHead>
                        <TableHead>Actions</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {legends.map((legend) => (
                        <TableRow key={legend.id}>
                          <TableCell>
                            {editingLegend?.id === legend.id ? (
                              <Input
                                value={editingLegend.name}
                                onChange={(e) => setEditingLegend({ ...editingLegend, name: e.target.value })}
                              />
                            ) : (
                              legend.name
                            )}
                          </TableCell>
                          <TableCell>
                            {editingLegend?.id === legend.id ? (
                              <input
                                type="color"
                                value={editingLegend.color}
                                onChange={(e) => setEditingLegend({ ...editingLegend, color: e.target.value })}
                                className="w-10 h-10 p-0 border-none bg-transparent cursor-pointer"
                              />
                            ) : (
                              <span className="inline-block w-6 h-6 rounded-full border" style={{ backgroundColor: legend.color }} title={legend.color}></span>
                            )}
                          </TableCell>
                          <TableCell>
                            <div className="flex space-x-2">
                              {editingLegend?.id === legend.id ? (
                                <Button size="sm" onClick={handleUpdateLegend}>
                                  Save
                                </Button>
                              ) : (
                                <Button
                                  variant="outline"
                                  size="sm"
                                  onClick={() => setEditingLegend(legend)}
                                >
                                  <Edit className="w-4 h-4" />
                                </Button>
                              )}
                              <AlertDialog>
                                <AlertDialogTrigger asChild>
                                  <Button
                                    variant="outline"
                                    size="sm"
                                    onClick={() => setLegendToDelete(legend)}
                                  >
                                    <Trash2 className="w-4 h-4" />
                                  </Button>
                                </AlertDialogTrigger>
                                <AlertDialogContent>
                                  <AlertDialogHeader>
                                    <AlertDialogTitle>Are you sure you want to delete?</AlertDialogTitle>
                                    <AlertDialogDescription>
                                      This will permanently delete the legend "{legend.name}". This action cannot be undone.
                                    </AlertDialogDescription>
                                  </AlertDialogHeader>
                                  <AlertDialogFooter>
                                    <AlertDialogCancel onClick={() => setLegendToDelete(null)}>No</AlertDialogCancel>
                                    <AlertDialogAction
                                      onClick={() => handleDeleteLegend(legend.id)}
                                      className="bg-red-600 hover:bg-red-700"
                                    >
                                      Yes
                                    </AlertDialogAction>
                                  </AlertDialogFooter>
                                </AlertDialogContent>
                              </AlertDialog>
                            </div>
                          </TableCell>
                        </TableRow>
                      ))}
                      {legends.length === 0 && !legendsLoading && (
                        <TableRow>
                          <TableCell colSpan={3} className="text-center py-8 text-gray-500">
                            No legends found. Create your first legend above.
                          </TableCell>
                        </TableRow>
                      )}
                    </TableBody>
                  </Table>
                )}
              </div>
            </TabsContent>
          </div>
        </Tabs>
      </div>
    </div>
  );
};

export default DropdownManagement;
