import React, { useState, useEffect } from 'react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Badge } from '@/components/ui/badge';
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle } from '@/components/ui/alert-dialog';
import { LogOut, Package, Trash2, Settings as SettingsIcon, Settings2, Loader2, Download, Menu, X, CheckCircle, Clock, Wrench } from 'lucide-react';
import AssetIdentification from './AssetIdentification';
import AssetDisposal from './AssetDisposal';
import DropdownManagement from './DropdownManagement';
import Settings from './Settings';
import ForApproval from './ForApproval';
import PendingRequests from './PendingRequests';
import { Employee, Department, ConditionOption, Location, Legend } from '@/types/employee';
import { Asset } from '@/types/asset';
import { useToast } from '@/hooks/use-toast';
import ExportService from '@/services/exportService';

import { employeeService } from '@/services/employeeService';
import { departmentService } from '@/services/departmentService';
import { conditionService } from '@/services/conditionService';
import { locationService } from '@/services/locationService';
import { legendService } from '@/services/legendService';
import { assetService } from '@/services/assetService';
import { getCurrentUser, hasRole, hasManagerAccess } from './LoginForm';

interface AssetDashboardProps {
  onLogout: () => void;
}

const AssetDashboard = ({ onLogout }: AssetDashboardProps) => {
  const [showDropdownManagement, setShowDropdownManagement] = useState(false);
  const [showSettings, setShowSettings] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [isExporting, setIsExporting] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [showLogoutConfirmation, setShowLogoutConfirmation] = useState(false);
  
  const [employees, setEmployees] = useState<Employee[]>([]);
  const [departments, setDepartments] = useState<Department[]>([]);
  const [conditions, setConditions] = useState<ConditionOption[]>([]);
  const [locations, setLocations] = useState<Location[]>([]);
  const [legends, setLegends] = useState<Legend[]>([]);
  const [assets, setAssets] = useState<Asset[]>([]);
  const [selectedLegendId, setSelectedLegendId] = useState<string | null>(null);
  const [selectedStatus, setSelectedStatus] = useState<string | null>(null);

  // Check user role
  const isAdmin = hasRole('Admin');
  const isManager = hasRole('Manager');
  const hasManagerPrivileges = hasManagerAccess();
  const currentUser = getCurrentUser();
  const { toast } = useToast();

  // Calculate status counts
  const getStatusCounts = () => {
    if (!assets || assets.length === 0) {
      return { active: 0, inactive: 0, repairing: 0, stored: 0 };
    }

    return assets.reduce((counts, asset) => {
      switch (asset.status) {
        case 'Active':
          counts.active++;
          break;
        case 'Inactive':
          counts.inactive++;
          break;
        case 'Repairing':
          counts.repairing++;
          break;
        case 'Stored':
          counts.stored++;
          break;
      }
      return counts;
    }, { active: 0, inactive: 0, repairing: 0, stored: 0 });
  };

  const statusCounts = getStatusCounts();

  // Get asset count for each legend
  const getAssetCountForLegend = (legendId: string) => {
    if (!assets || assets.length === 0) return 0;
    return assets.filter(asset => asset.legend === legendId).length;
  };

  // Handle status card click
  const handleStatusClick = (status: string) => {
    setSelectedStatus(selectedStatus === status ? null : status);
  };

  // Load all dropdown data on component mount
  useEffect(() => {
    loadDropdownData();
  }, []);

  // Close mobile menu when window is resized to desktop size
  useEffect(() => {
    const handleResize = () => {
      if (window.innerWidth >= 768) { // md breakpoint
        setMobileMenuOpen(false);
      }
    };

    window.addEventListener('resize', handleResize);
    return () => window.removeEventListener('resize', handleResize);
  }, []);

  const loadDropdownData = async () => {
    try {
      setLoading(true);
      setError(null);

      // Load all data in parallel for better performance
      const [
        employeesData,
        departmentsData,
        conditionsData,
        locationsData,
        legendsData,
        assetsData
      ] = await Promise.all([
        employeeService.getAllEmployees(),
        departmentService.getAllDepartments(),
        conditionService.getDropdownConditions(),
        locationService.getAllLocations(),
        legendService.getAllLegends(),
        assetService.getAllAssets()
      ]);

      setEmployees(employeesData);
      setDepartments(departmentsData);
      setConditions(conditionsData);
      setLocations(locationsData);
      setLegends(legendsData);
      setAssets(assetsData);
    } catch (err) {
      console.error('Failed to load dropdown data:', err);
      setError('Failed to load data. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  // Refresh legends specifically (called when returning from DropdownManagement)
  const refreshLegends = async () => {
    try {
      const legendsData = await legendService.getAllLegends();
      setLegends(legendsData);
    } catch (err) {
      console.error('Failed to refresh legends:', err);
    }
  };

  // Handle returning from DropdownManagement with refresh
  const handleBackFromDropdownManagement = () => {
    setShowDropdownManagement(false);
    // Refresh legends to show any changes made in DropdownManagement
    refreshLegends();
  };

  // Handle returning from Settings
  const handleBackFromSettings = () => {
    setShowSettings(false);
  };

  // Handle export to Excel
  const handleExportToExcel = async () => {
    try {
      setIsExporting(true);
      
      toast({
        title: "Export Started",
        description: "Gathering data for export...",
      });

      await ExportService.exportAllDataToExcel();
      
      toast({
        title: "Export Completed",
        description: "Excel file has been downloaded successfully!",
      });
    } catch (error) {
      console.error('Export failed:', error);
      toast({
        title: "Export Failed",
        description: "Failed to export data. Please try again.",
        variant: "destructive",
      });
    } finally {
      setIsExporting(false);
    }
  };

  // Handle mobile menu actions
  const handleMobileMenuAction = (action: () => void) => {
    action();
    setMobileMenuOpen(false);
  };

  // Handle logout confirmation
  const handleLogoutClick = () => {
    setShowLogoutConfirmation(true);
  };

  const handleConfirmLogout = () => {
    setShowLogoutConfirmation(false);
    onLogout();
  };

  const handleCancelLogout = () => {
    setShowLogoutConfirmation(false);
  };

  // Show loading state
  if (loading) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="text-center">
          <Loader2 className="w-8 h-8 animate-spin mx-auto mb-4" />
          <p className="text-gray-600">Loading dashboard...</p>
        </div>
      </div>
    );
  }

  // Show error state
  if (error) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="text-center">
          <div className="bg-red-50 border border-red-200 rounded-lg p-6 max-w-md">
            <h3 className="text-red-800 font-medium mb-2">Error Loading Dashboard</h3>
            <p className="text-red-600 mb-4">{error}</p>
            <Button 
              onClick={() => window.location.reload()} 
              variant="outline"
              className="border-red-300 text-red-700 hover:bg-red-50"
            >
              Try Again
            </Button>
          </div>
        </div>
      </div>
    );
  }

  if (showSettings) {
    return (
      <div className="min-h-screen bg-gray-50">
        <Settings onBack={handleBackFromSettings} />
      </div>
    );
  }

  if (showDropdownManagement) {
    return (
      <div className="min-h-screen bg-gray-50">
        <header className="bg-white shadow-sm border-b">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
            <div className="flex justify-between items-center py-4">
              <div className="flex-1">
                <h1 className="text-xl sm:text-2xl font-bold text-gray-900">Asset Management System</h1>
                <p className="text-sm sm:text-base text-gray-600">Dropdown Management</p>
              </div>
              
              {/* Desktop Menu */}
              <div className="hidden md:block">
                <Button onClick={handleLogoutClick} variant="outline">
                  <LogOut className="w-4 h-4 mr-2" />
                  Logout
                </Button>
              </div>

              {/* Mobile Menu Button */}
              <div className="md:hidden">
                <Button 
                  variant="ghost" 
                  size="sm"
                  onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
                >
                  {mobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
                </Button>
              </div>
            </div>

            {/* Mobile Menu */}
            {mobileMenuOpen && (
              <div className="md:hidden border-t border-gray-200 py-2">
                <div className="flex flex-col space-y-2">
                  <Button 
                    onClick={() => handleMobileMenuAction(handleLogoutClick)} 
                    variant="ghost"
                    className="justify-start"
                  >
                    <LogOut className="w-4 h-4 mr-2" />
                    Logout
                  </Button>
                </div>
              </div>
            )}
          </div>
        </header>

        <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
          <DropdownManagement
            employees={employees}
            departments={departments}
            onEmployeeUpdate={setEmployees}
            onDepartmentUpdate={setDepartments}
            onLegendUpdate={setLegends}
            onBack={handleBackFromDropdownManagement}
          />
        </main>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50">
      <header className="bg-white shadow-sm border-b">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex justify-between items-center py-4">
            <div className="flex-1">
              <h1 className="text-xl sm:text-2xl font-bold text-gray-900">Asset Management System</h1>
              <div className="flex items-center gap-2 mt-1">
                <p className="text-sm sm:text-base text-gray-600 hidden sm:block">Manage your organization's assets</p>
                <Badge variant={hasManagerPrivileges ? 'default' : 'secondary'} className="text-xs">
                  {currentUser?.user?.role || 'User'}
                </Badge>
              </div>
            </div>
            
            {/* Desktop Menu */}
            <div className="hidden md:flex gap-2">
              {hasManagerPrivileges && (
                <Button onClick={() => setShowDropdownManagement(true)} variant="outline">
                  <Settings2 className="w-4 h-4 mr-2" />
                  Manage Dropdowns
                </Button>
              )}
              <Button onClick={() => setShowSettings(true)} variant="outline">
                <SettingsIcon className="w-4 h-4 mr-2" />
                Settings
              </Button>
              <Button onClick={handleLogoutClick} variant="outline">
                <LogOut className="w-4 h-4 mr-2" />
                Logout
              </Button> 
            </div>

            {/* Mobile Menu Button */}
            <div className="md:hidden">
              <Button 
                variant="ghost" 
                size="sm"
                onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
              >
                {mobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
              </Button>
            </div>
          </div>

          {/* Mobile Menu */}
          {mobileMenuOpen && (
            <div className="md:hidden border-t border-gray-200 py-2">
              <div className="flex flex-col space-y-2">
                {hasManagerPrivileges && (
                  <Button 
                    onClick={() => handleMobileMenuAction(() => setShowDropdownManagement(true))} 
                    variant="ghost"
                    className="justify-start"
                  >
                    <Settings2 className="w-4 h-4 mr-2" />
                    Manage Dropdowns
                  </Button>
                )}
                <Button 
                  onClick={() => handleMobileMenuAction(() => setShowSettings(true))} 
                  variant="ghost"
                  className="justify-start"
                >
                  <SettingsIcon className="w-4 h-4 mr-2" />
                  Settings
                </Button>
                <Button 
                  onClick={() => handleMobileMenuAction(handleLogoutClick)} 
                  variant="ghost"
                  className="justify-start"
                >
                  <LogOut className="w-4 h-4 mr-2" />
                  Logout
                </Button>
              </div>
            </div>
          )}
        </div>
      </header>

      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {/* Asset Status Overview */}
        <div className="mb-8">
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between mb-4 gap-2">
            <div>
              <h2 className="text-lg font-semibold text-gray-900">Asset Status Overview</h2>
              <p className="text-sm text-gray-600 mt-1">
                Current status distribution of all assets
              </p>
            </div>
            <div className="flex items-center gap-2">
              <span className="text-xs text-gray-500 bg-gray-100/50 px-2 py-1 rounded-full">
                {assets.length} total assets
              </span>
              {selectedStatus && (
                <div className="flex items-center gap-1">
                  <span className="text-xs text-blue-600 bg-blue-50 px-2 py-1 rounded-full">
                    Filtered by: {selectedStatus}
                  </span>
                  <button
                    onClick={() => setSelectedStatus(null)}
                    className="text-xs text-gray-500 hover:text-gray-700 underline"
                  >
                    Clear
                  </button>
                </div>
              )}
            </div>
          </div>
          {/* orayt */}
          {loading ? (
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
              {[1, 2, 3, 4].map((i) => (
                <Card key={i} className="animate-pulse">
                  <CardContent className="p-4">
                    <div className="h-4 bg-gray-200 rounded w-3/4 mb-2"></div>
                    <div className="h-8 bg-gray-200 rounded w-1/2"></div>
                  </CardContent>
                </Card>
              ))}
            </div>
          ) : (
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
              {/* Active Status */}
              <Card 
                className={`hover:shadow-md transition-all duration-200 cursor-pointer ${
                  selectedStatus === 'Active' 
                    ? 'ring-2 ring-green-500 border-green-500 bg-green-50' 
                    : 'hover:shadow-sm'
                }`}
                onClick={() => handleStatusClick('Active')}
              >
                <CardContent className="p-4">
                  <div className="flex items-center justify-between">
                    <div>
                      <div className="flex items-center gap-2 mb-1">
                        <div className="w-3 h-3 bg-green-500 rounded-full"></div>
                        <p className="text-sm font-medium text-gray-700">Active</p>
                      </div>
                      <p className="text-2xl font-bold text-gray-900">{statusCounts.active}</p>
                    </div>
                    <div className={`w-10 h-10 rounded-full flex items-center justify-center ${
                      selectedStatus === 'Active' ? 'bg-green-100' : 'bg-gray-100'
                    }`}>
                      <CheckCircle className={`w-5 h-5 ${
                        selectedStatus === 'Active' ? 'text-green-700' : 'text-green-600'
                      }`} />
                    </div>
                  </div>
                </CardContent>
              </Card>

              {/* Inactive Status */}
              <Card 
                className={`hover:shadow-md transition-all duration-200 cursor-pointer ${
                  selectedStatus === 'Inactive' 
                    ? 'ring-2 ring-red-500 border-red-500 bg-red-50' 
                    : 'hover:shadow-sm'
                }`}
                onClick={() => handleStatusClick('Inactive')}
              >
                <CardContent className="p-4">
                  <div className="flex items-center justify-between">
                    <div>
                      <div className="flex items-center gap-2 mb-1">
                        <div className="w-3 h-3 bg-red-500 rounded-full"></div>
                        <p className="text-sm font-medium text-gray-700">Inactive</p>
                      </div>
                      <p className="text-2xl font-bold text-gray-900">{statusCounts.inactive}</p>
                    </div>
                    <div className={`w-10 h-10 rounded-full flex items-center justify-center ${
                      selectedStatus === 'Inactive' ? 'bg-red-100' : 'bg-gray-100'
                    }`}>
                      <X className={`w-5 h-5 ${
                        selectedStatus === 'Inactive' ? 'text-red-700' : 'text-red-600'
                      }`} />
                    </div>
                  </div>
                </CardContent>
              </Card>

              {/* Repairing Status */}
              <Card 
                className={`hover:shadow-md transition-all duration-200 cursor-pointer ${
                  selectedStatus === 'Repairing' 
                    ? 'ring-2 ring-yellow-500 border-yellow-500 bg-yellow-50' 
                    : 'hover:shadow-sm'
                }`}
                onClick={() => handleStatusClick('Repairing')}
              >
                <CardContent className="p-4">
                  <div className="flex items-center justify-between">
                    <div>
                      <div className="flex items-center gap-2 mb-1">
                        <div className="w-3 h-3 bg-yellow-500 rounded-full"></div>
                        <p className="text-sm font-medium text-gray-700">Repairing</p>
                      </div>
                      <p className="text-2xl font-bold text-gray-900">{statusCounts.repairing}</p>
                    </div>
                    <div className={`w-10 h-10 rounded-full flex items-center justify-center ${
                      selectedStatus === 'Repairing' ? 'bg-yellow-100' : 'bg-gray-100'
                    }`}>
                      <Wrench className={`w-5 h-5 ${
                        selectedStatus === 'Repairing' ? 'text-yellow-700' : 'text-yellow-600'
                      }`} />
                    </div>
                  </div>
                </CardContent>
              </Card>

              {/* Stored Status */}
              <Card 
                className={`hover:shadow-md transition-all duration-200 cursor-pointer ${
                  selectedStatus === 'Stored' 
                    ? 'ring-2 ring-blue-500 border-blue-500 bg-blue-50' 
                    : 'hover:shadow-sm'
                }`}
                onClick={() => handleStatusClick('Stored')}
              >
                <CardContent className="p-4">
                  <div className="flex items-center justify-between">
                    <div>
                      <div className="flex items-center gap-2 mb-1">
                        <div className="w-3 h-3 bg-blue-500 rounded-full"></div>
                        <p className="text-sm font-medium text-gray-700">Stored</p>
                      </div>
                      <p className="text-2xl font-bold text-gray-900">{statusCounts.stored}</p>
                    </div>
                    <div className={`w-10 h-10 rounded-full flex items-center justify-center ${
                      selectedStatus === 'Stored' ? 'bg-blue-100' : 'bg-gray-100'
                    }`}>
                      <Package className={`w-5 h-5 ${
                        selectedStatus === 'Stored' ? 'text-blue-700' : 'text-blue-600'
                      }`} />
                    </div>
                  </div>
                </CardContent>
              </Card>
            </div>
          )}
        </div>

        {/* Asset Categories Section */}
        <div className="mb-8">
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between mb-4 gap-2">
            <div>
              <h2 className="text-lg font-semibold text-gray-900">Asset Categories</h2>
              <p className="text-sm text-gray-600 mt-1">
                Visual legend for asset identification and categorization
              </p>
            </div>
            {!loading && legends.length > 0 && (
              <div className="flex items-center gap-2">
                <span className="text-xs text-gray-500 bg-gray-100/50 px-2 py-1 rounded-full">
                  {legends.filter(legend => legend.active !== false).length} active
                </span>
                {hasManagerPrivileges && (
                  <span className="text-xs text-blue-600 bg-blue-50 px-2 py-1 rounded-full">
                    Manage in Dropdowns
                  </span>
                )}
              </div>
            )}
          </div>
          
          {loading ? (
            <div className="flex items-center gap-3">
              {[1, 2, 3, 4].map((i) => (
                <div key={i} className="flex items-center gap-2 animate-pulse">
                  <div className="w-4 h-4 bg-gray-200 rounded-full"></div>
                  <div className="w-16 h-3 bg-gray-200 rounded"></div>
                </div>
              ))}
            </div>
          ) : legends.filter(legend => legend.active !== false).length > 0 ? (
            <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6 gap-3">
              {legends
                .filter(legend => legend.active !== false)
                .map((legend) => (
                  <button
                    key={legend.id}
                    className={`flex items-center gap-2 p-2 bg-white rounded-lg border border-gray-200 hover:shadow-sm transition-shadow cursor-pointer focus:outline-none ${selectedLegendId === legend.id ? 'ring-2 ring-blue-500 border-blue-500' : ''}`}
                    style={{ boxShadow: selectedLegendId === legend.id ? '0 0 0 2px #3b82f6' : undefined }}
                    onClick={() => setSelectedLegendId(selectedLegendId === legend.id ? null : legend.id)}
                    aria-pressed={selectedLegendId === legend.id}
                  >
                    <div 
                      className="w-4 h-4 rounded-full border-2 border-gray-300 flex-shrink-0"
                      style={{ backgroundColor: legend.color }}
                      title={`Color: ${legend.color}`}
                    />
                    <span className="text-sm font-medium text-gray-700 truncate" title={legend.name}>
                      {legend.name} ({getAssetCountForLegend(legend.id)})
                    </span>
                  </button>
                ))}
            </div>
          ) : (
            <div className="text-center py-6 text-gray-500 bg-gray-50/50 rounded-lg border border-dashed border-gray-200">
              <Package className="w-6 h-6 text-gray-400 mx-auto mb-2" />
              <p className="text-sm">No asset categories configured</p>
              <p className="text-xs text-gray-400 mt-1">
                {hasManagerPrivileges ? 'Add categories in Dropdown Management to get started' : 'Contact your administrator to configure asset categories'}
              </p>
            </div>
          )}
          {selectedLegendId && (
            <div className="mt-2">
              {/* <button
                className="text-xs text-blue-600 underline hover:text-blue-800"
                onClick={() => setSelectedLegendId(null)}
              >
                Clear Filter
              </button> */}
            </div>
          )}
        </div>

        <Tabs defaultValue="identification" className="space-y-4">
          <TabsList className={`grid w-full ${isAdmin ? 'grid-cols-3' : (isManager ? 'grid-cols-3' : 'grid-cols-2')}`}>
            <TabsTrigger value="identification" className="flex items-center gap-1 sm:gap-2">
              <Package className="w-4 h-4" />
              <span className="text-xs sm:text-sm">Asset Identification</span>
            </TabsTrigger>
            <TabsTrigger value="disposal" className="flex items-center gap-1 sm:gap-2">
              <Trash2 className="w-4 h-4" />
              <span className="text-xs sm:text-sm">Asset Disposal</span>
            </TabsTrigger>
            {isAdmin && (
              <TabsTrigger value="approval" className="flex items-center gap-1 sm:gap-2">
                <CheckCircle className="w-4 h-4" />
                <span className="text-xs sm:text-sm">For Approval</span>
              </TabsTrigger>
            )}
            {isManager && (
              <TabsTrigger value="requests" className="flex items-center gap-1 sm:gap-2">
                <Clock className="w-4 h-4" />
                <span className="text-xs sm:text-sm">My Requests</span>
              </TabsTrigger>
            )}
          </TabsList>

          <TabsContent value="identification">
            <AssetIdentification 
              onExportToExcel={handleExportToExcel}
              isExporting={isExporting}
              selectedLegendId={selectedLegendId}
              selectedStatus={selectedStatus}
            />
          </TabsContent>
          
          <TabsContent value="disposal">
            <AssetDisposal />
          </TabsContent>

          {isAdmin && (
            <TabsContent value="approval">
              <ForApproval />
            </TabsContent>
          )}

          {isManager && (
            <TabsContent value="requests">
              <PendingRequests userId={currentUser?.user?.id || ''} />
            </TabsContent>
          )}
        </Tabs>
      </main>

      {/* Logout Confirmation Dialog */}
      <AlertDialog open={showLogoutConfirmation} onOpenChange={setShowLogoutConfirmation}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Confirm Logout</AlertDialogTitle>
            <AlertDialogDescription>
              Are you sure you want to logout? You will need to login again to access the Asset Management System.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel onClick={handleCancelLogout}>
              Cancel
            </AlertDialogCancel>
            <AlertDialogAction 
              onClick={handleConfirmLogout}
              className="bg-red-600 hover:bg-red-700 text-white"
            >
              Logout
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
};

export default AssetDashboard;
