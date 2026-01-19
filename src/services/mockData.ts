
import { User } from './userService';
import { Department, Location, ConditionOption, Legend } from '@/types/employee';
import { Asset } from '@/types/asset';

// --- Users ---
export const mockUsers: User[] = [
    {
        _id: 'user-001',
        fullName: 'Admin User',
        email: 'admin@b1g.com',
        contact: '09171234567',
        address: '123 Admin St, City',
        role: 'Admin',
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString()
    },
    {
        _id: 'user-002',
        fullName: 'Manager User',
        email: 'manager@b1g.com',
        contact: '09177654321',
        address: '456 Manager Ave, City',
        role: 'Manager',
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString()
    },
    {
        _id: 'user-003',
        fullName: 'Regular User',
        email: 'user@b1g.com',
        contact: '09179876543',
        address: '789 User Blvd, City',
        role: 'User',
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString()
    }
];

// --- Departments ---
export const mockDepartments: Department[] = [
    { id: 'dept-001', name: 'IT Department', active: true },
    { id: 'dept-002', name: 'HR Department', active: true },
    { id: 'dept-003', name: 'Finance', active: true },
    { id: 'dept-004', name: 'Operations', active: true }
];

// --- Locations ---
export const mockLocations: Location[] = [
    { id: 'loc-001', name: 'Main Office', active: true },
    { id: 'loc-002', name: 'Warehouse A', active: true },
    { id: 'loc-003', name: 'Branch 1', active: true },
    { id: 'loc-004', name: 'Room 101', parentId: 'loc-001', active: true }
];

// --- Conditions ---
export const mockConditions: ConditionOption[] = [
    { id: 'cond-001', name: 'New', active: true },
    { id: 'cond-002', name: 'Good', active: true },
    { id: 'cond-003', name: 'Fair', active: true },
    { id: 'cond-004', name: 'Poor', active: true },
    { id: 'cond-005', name: 'Damaged', active: true }
];

// --- Legends ---
export const mockLegends: Legend[] = [
    { id: 'leg-001', name: 'Laptop', color: '#007bff', active: true },
    { id: 'leg-002', name: 'Monitor', color: '#28a745', active: true },
    { id: 'leg-003', name: 'Furniture', color: '#ffc107', active: true },
    { id: 'leg-004', name: 'Vehicle', color: '#dc3545', active: true }
];

// --- Assets ---
export const mockAssets: Asset[] = [
    {
        id: 'asset-001',
        _id: 'asset-001',
        assetName: 'MacBook Pro 16"',
        assetType: 'Laptop',
        newCode: 'B1G-LAPTOP-APPLE-001',
        deviceId: 'SN-1234567890',
        purchaseDate: '2025-01-01',
        currentCondition: 'New',
        status: 'Active',
        remarks: 'Assigned to Admin',
        vendorName: 'Apple Store',
        costValue: 150000,
        salvageValue: 10000,
        warrantyDurationMonths: 12,
        warrantyEndDate: '2026-01-01',
        warrantyStatus: 'Active',
        employeeAgreementForms: [],
        originallyIssuedTo: 'Admin User',
        currentlyIssuedTo: 'Admin User',
        department: 'IT Department',
        location: 'Main Office',
        conditionAtAssignment: 'New',
        dateOfIssue: '2025-01-02',
        maintenanceHistory: [],
        legend: 'leg-001'
    },
    {
        id: 'asset-002',
        _id: 'asset-002',
        assetName: 'Office Chair',
        assetType: 'Furniture',
        newCode: 'B1G-FURNITURE-HM-001',
        deviceId: 'CHAIR-001',
        purchaseDate: '2024-06-01',
        currentCondition: 'Good',
        status: 'Active',
        remarks: 'Ergonomic chair',
        vendorName: 'Herman Miller',
        costValue: 50000,
        salvageValue: 5000,
        employeeAgreementForms: [],
        originallyIssuedTo: 'Manager User',
        currentlyIssuedTo: 'Manager User',
        department: 'HR Department',
        location: 'Main Office',
        conditionAtAssignment: 'Good',
        dateOfIssue: '2024-06-02',
        maintenanceHistory: [],
        legend: 'leg-003'
    },
    {
        id: 'asset-003',
        _id: 'asset-003',
        assetName: 'Delivery Van',
        assetType: 'Vehicle',
        newCode: 'B1G-VEHICLE-TOYOTA-001',
        deviceId: 'PLATE-XYZ-123',
        purchaseDate: '2023-01-01',
        currentCondition: 'Fair',
        status: 'Repairing',
        remarks: 'Undergoing maintenance',
        vendorName: 'Toyota',
        costValue: 1200000,
        salvageValue: 500000,
        employeeAgreementForms: [],
        originallyIssuedTo: 'Regular User',
        currentlyIssuedTo: 'Regular User',
        department: 'Operations',
        location: 'Warehouse A',
        conditionAtAssignment: 'New',
        dateOfIssue: '2023-01-15',
        maintenanceHistory: [
            {
                id: 'maint-001',
                dateOfRepair: '2025-01-10',
                typeOfRepair: { id: 'cond-005', name: 'Damaged' },
                remarks: 'Engine checkup',
                repairPersonnel: 'Mechanic Mike',
                createdAt: '2025-01-10'
            }
        ],
        legend: 'leg-004'
    },
    {
        id: 'asset-004',
        _id: 'asset-004',
        assetName: 'Old Monitor',
        assetType: 'Monitor',
        newCode: 'B1G-MONITOR-DELL-001',
        deviceId: 'SN-OLD-Monitor',
        purchaseDate: '2020-01-01',
        currentCondition: 'Damaged',
        status: 'Inactive',
        remarks: 'Disposed due to screen crack',
        vendorName: 'Dell',
        costValue: 10000,
        salvageValue: 0,
        employeeAgreementForms: [],
        originallyIssuedTo: 'Regular User',
        currentlyIssuedTo: 'Regular User',
        department: 'IT Department',
        location: 'Main Office',
        conditionAtAssignment: 'New',
        dateOfIssue: '2020-01-05',
        maintenanceHistory: [],
        legend: 'leg-002',
        isDisposed: true,
        disposalDate: '2024-12-01',
        disposalMethod: 'Recycling',
        disposalReason: 'Screen cracked beyond repair',
        disposalApprovedBy: 'Manager User',
        disposalValue: 500
    }
];

// --- Employees ---
export const mockEmployees = [
    {
        id: 'emp-001',
        name: 'John Doe',
        email: 'john.doe@b1g.com',
        department: { id: 'dept-001', name: 'IT Department' },
        contact: '09123456789',
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString()
    },
    {
        id: 'emp-002',
        name: 'Jane Smith',
        email: 'jane.smith@b1g.com',
        department: { id: 'dept-002', name: 'HR Department' },
        contact: '09987654321',
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString()
    }
];

// --- Pending Requests ---
export const mockPendingRequests: any[] = [
    {
        id: 'req-001',
        requestType: 'CREATE_ASSET',
        status: 'PENDING',
        requestedBy: {
            id: 'user-002',
            name: 'Manager User',
            email: 'manager@b1g.com',
            role: 'Manager'
        },
        assetData: {
            assetName: 'Requested Laptop',
            assetType: 'Laptop',
            status: 'Active'
        },
        reason: 'New hire needs laptop',
        submittedAt: new Date().toISOString(),
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString()
    }
];
