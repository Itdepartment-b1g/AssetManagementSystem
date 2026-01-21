import React, { useState, useEffect } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { RadioGroup, RadioGroupItem } from '@/components/ui/radio-group';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle } from '@/components/ui/alert-dialog';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Asset, AssetDisposal as AssetDisposalType, AssetDisposalRequest } from '@/types/asset';
import { Employee, Department, ConditionOption, Location, Legend } from '@/types/employee';
import { Plus, Edit, Eye, Trash2, Loader2, Download } from 'lucide-react';
import AssetForm from './AssetForm';
import AssetDetails from './AssetDetails';
import { assetService } from '@/services/assetService';
import { employeeService } from '@/services/employeeService';
import { departmentService } from '@/services/departmentService';
import { conditionService } from '@/services/conditionService';
import { locationService } from '@/services/locationService';
import { legendService } from '@/services/legendService';
import { getCurrentUser, hasRole } from './LoginForm';
import { toast } from '@/hooks/use-toast';

interface AssetIdentificationProps {
  onExportToExcel?: () => Promise<void>;
  isExporting?: boolean;
  selectedLegendId?: string | null;
  selectedStatus?: string | null;
}

const AssetIdentification = ({ onExportToExcel, isExporting = false, selectedLegendId, selectedStatus }: AssetIdentificationProps) => {
  const [assets, setAssets] = useState<Asset[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [sortDirection, setSortDirection] = useState<'asc' | 'desc'>('asc');
  const [searchQuery, setSearchQuery] = useState('');

  // Data state for dropdowns
  const [employees, setEmployees] = useState<Employee[]>([]);
  const [departments, setDepartments] = useState<Department[]>([]);
  const [conditions, setConditions] = useState<ConditionOption[]>([]);
  const [locations, setLocations] = useState<Location[]>([]);
  const [legends, setLegends] = useState<Legend[]>([]);
  const [dataLoading, setDataLoading] = useState(true);

  const [showForm, setShowForm] = useState(false);
  const [selectedAsset, setSelectedAsset] = useState<Asset | null>(null);
  const [viewMode, setViewMode] = useState<'list' | 'form' | 'details'>('list');

  // Disposal dialog state
  const [showDisposalDialog, setShowDisposalDialog] = useState(false);
  const [assetToDispose, setAssetToDispose] = useState<Asset | null>(null);
  const [disposalFormData, setDisposalFormData] = useState({
    assetId: '',
    disposalDate: '',
    disposalMethod: 'Sale' as AssetDisposalType['disposalMethod'],
    reason: '',
    approvedBy: '',
    disposalValue: 0,
    legend: '',
  });

  // Disposal confirmation dialog state
  const [showDisposalConfirmation, setShowDisposalConfirmation] = useState(false);

  // Check user role
  const isAdmin = hasRole('Admin');
  const isManager = hasRole('Manager');
  const hasAccess = isAdmin || isManager;
  const currentUser = getCurrentUser();

  // Load all data on component mount
  useEffect(() => {
    loadAllData();
  }, []);

  const loadAllData = async () => {
    try {
      setLoading(true);
      setDataLoading(true);
      setError(null);

      // Load all data in parallel
      const [
        fetchedAssets,
        fetchedEmployees,
        fetchedDepartments,
        fetchedConditions,
        fetchedLocations,
        fetchedLegends
      ] = await Promise.all([
        assetService.getAllAssets(),
        employeeService.getAllEmployees(),
        departmentService.getAllDepartments(),
        conditionService.getDropdownConditions(),
        locationService.getAllLocations(),
        legendService.getAllLegends()
      ]);

      setAssets(fetchedAssets);
      setEmployees(fetchedEmployees);
      setDepartments(fetchedDepartments);
      setConditions(fetchedConditions);
      setLocations(fetchedLocations);
      setLegends(fetchedLegends);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load data');
      console.error('Error loading data:', err);
    } finally {
      setLoading(false);
      setDataLoading(false);
    }
  };

  const loadAssets = async () => {
    try {
      setLoading(true);
      setError(null);
      const fetchedAssets = await assetService.getAllAssets();


      setAssets(fetchedAssets);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load assets');
      console.error('Error loading assets:', err);
    } finally {
      setLoading(false);
    }
  };

  const handleAddAsset = async (asset: Asset, warrantyPictureFile?: File, employeeAgreementFile?: File) => {
    // Show loading toast
    const loadingToast = toast({
      title: "Creating Asset",
      description: "Please wait while the asset is being created...",
      duration: 0, // Don't auto dismiss
    });

    try {
      setLoading(true);
      setError(null); // Clear any previous errors
      const isManager = hasRole('Manager');
      const createdAsset = await assetService.createAsset(asset, warrantyPictureFile, employeeAgreementFile);

      if (isManager) {
        // For managers, show approval pending message and don't update the list
        loadingToast.dismiss();
        toast({
          title: "Request Submitted",
          description: "Your request to create an asset has been submitted for admin approval.",
          variant: "default",
        });
      } else {
        // For admins, show success message and update the list
        loadingToast.dismiss();
        toast({
          title: "Asset Created Successfully",
          description: `Asset "${asset.assetName}" (${asset.newCode}) has been created successfully.`,
          variant: "default",
        });
        setAssets(prev => [...prev, createdAsset]);
      }

      setShowForm(false);
      setViewMode('list');
    } catch (err) {
      // Dismiss loading toast and show error toast
      loadingToast.dismiss();
      const errorMessage = err instanceof Error ? err.message : 'Failed to create asset';
      setError(errorMessage);
      console.error('Error creating asset:', err);

      toast({
        title: "Error",
        description: errorMessage,
        variant: "destructive",
      });
    } finally {
      setLoading(false);
    }
  };

  const handleEditAsset = async (asset: Asset, warrantyPictureFile?: File, employeeAgreementFile?: File) => {
    // Show loading toast
    const loadingToast = toast({
      title: "Updating Asset",
      description: "Please wait while the asset is being updated...",
      duration: 0, // Don't auto dismiss
    });

    try {
      setError(null); // Clear any previous errors

      // Use _id if available, fallback to id
      const assetId = asset._id || asset.id;

      if (!assetId) {
        throw new Error('Asset ID is missing - neither _id nor id found');
      }

      setLoading(true);
      const isManager = hasRole('Manager');

      // Remove the id and _id from the asset data to avoid sending them in the body
      const { id, _id, ...assetData } = asset;
      const updatedAsset = await assetService.updateAsset(assetId, assetData, warrantyPictureFile, employeeAgreementFile);

      if (isManager) {
        // For managers, show approval pending message and don't update the list
        loadingToast.dismiss();
        toast({
          title: "Request Submitted",
          description: "Your request to update the asset has been submitted for admin approval.",
          variant: "default",
        });
      } else {
        // For admins, show success message and update the list
        loadingToast.dismiss();
        toast({
          title: "Asset Updated Successfully",
          description: `Asset "${asset.assetName}" (${asset.newCode}) has been updated successfully.`,
          variant: "default",
        });
        setAssets(prev => prev.map(a => (a._id || a.id) === assetId ? updatedAsset : a));
      }

      setSelectedAsset(null);
      setViewMode('list');
    } catch (err) {
      // Dismiss loading toast and show error toast
      loadingToast.dismiss();
      const errorMessage = err instanceof Error ? err.message : 'Failed to update asset';
      setError(errorMessage);
      console.error('Error updating asset:', err);

      toast({
        title: "Error",
        description: errorMessage,
        variant: "destructive",
      });
    } finally {
      setLoading(false);
    }
  };

  const handleViewDetails = (asset: Asset) => {
    setSelectedAsset(asset);
    setViewMode('details');
  };

  const handleEdit = (asset: Asset) => {
    // Safety check: Prevent editing inactive assets
    if (asset.status === 'Inactive') {
      toast({
        title: "Cannot Edit Inactive Asset",
        description: `Asset "${asset.assetName}" is inactive and cannot be edited.`,
        variant: "destructive",
      });
      return;
    }

    setError(null); // Clear any previous errors

    // Transform asset names back to IDs for form editing
    const assetForEditing = {
      ...asset,
      // Convert names back to IDs for form dropdowns
      currentlyIssuedTo: employees.find(emp => emp.name === asset.currentlyIssuedTo)?.id || '',
      originallyIssuedTo: employees.find(emp => emp.name === asset.originallyIssuedTo)?.id || '',
      department: departments.find(dept => dept.name === asset.department)?.id || '',
      location: locations.find(loc => loc.name === asset.location)?.id || '',
      legend: legends.find(leg => leg.name === asset.assetType)?.id || '',
      // Convert condition names back to IDs for form dropdowns
      currentCondition: conditions.find(cond => cond.name === asset.currentCondition)?.id || '',
      conditionAtAssignment: conditions.find(cond => cond.name === asset.conditionAtAssignment)?.id || ''
    };

    console.log('Asset for editing:', assetForEditing); // Add logging to help debug
    setSelectedAsset(assetForEditing);
    setViewMode('form');
  };

  const handleDispose = (asset: Asset) => {
    // Safety check: Prevent disposing inactive assets
    if (asset.status === 'Inactive') {
      toast({
        title: "Cannot Dispose Inactive Asset",
        description: `Asset "${asset.assetName}" is inactive and cannot be disposed.`,
        variant: "destructive",
      });
      return;
    }

    // Get current user information
    const currentUserName = currentUser?.user?.fullName || 'Unknown User';

    // Find the legend ID that matches the asset's current assetType
    const currentLegend = legends.find(legend => legend.name === asset.assetType);
    const legendId = currentLegend ? currentLegend.id : '';

    setAssetToDispose(asset);
    setDisposalFormData({
      assetId: asset.newCode,
      disposalDate: '',
      disposalMethod: 'Sale',
      reason: '',
      approvedBy: currentUserName, // Automatically set to current user
      disposalValue: 0,
      legend: legendId, // Auto-fill with current asset's legend
    });
    setShowDisposalDialog(true);
  };

  const handleDisposalSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    // Validate required fields before showing confirmation
    if (!disposalFormData.disposalDate) {
      alert('Please fill in the disposal date');
      return;
    }

    // Show confirmation dialog
    setShowDisposalConfirmation(true);
  };

  const handleConfirmDisposal = async () => {
    if (assetToDispose) {
      // Show loading toast
      const loadingToast = toast({
        title: "Disposing Asset",
        description: "Please wait while the asset is being disposed...",
        duration: 0, // Don't auto dismiss
      });

      try {
        setLoading(true);
        setError(null); // Clear any previous errors
        const isManager = hasRole('Manager');

        // Create disposal request object
        const disposalRequest: AssetDisposalRequest = {
          disposalDate: disposalFormData.disposalDate,
          disposalMethod: disposalFormData.disposalMethod,
          disposalValue: disposalFormData.disposalValue,
          disposalReason: disposalFormData.reason,
          disposalApprovedBy: disposalFormData.approvedBy,
          disposalLegend: disposalFormData.legend,
        };

        // Call the disposal API
        const assetId = assetToDispose._id || assetToDispose.id;
        const updatedAsset = await assetService.disposeAsset(assetId, disposalRequest);

        if (isManager) {
          // For managers, show approval pending message and don't update the list
          loadingToast.dismiss();
          toast({
            title: "Request Submitted",
            description: "Your request to dispose the asset has been submitted for admin approval.",
            variant: "default",
          });
        } else {
          // For admins, show success message and update the list
          loadingToast.dismiss();
          toast({
            title: "Asset Disposed Successfully",
            description: `Asset "${assetToDispose.assetName}" (${assetToDispose.newCode}) has been disposed successfully.`,
            variant: "default",
          });
          setAssets(prev => prev.map(a =>
            (a._id || a.id) === assetId ? updatedAsset : a
          ));
        }

        // Reset and close dialogs
        setShowDisposalConfirmation(false);
        setShowDisposalDialog(false);
        setAssetToDispose(null);
        setDisposalFormData({
          assetId: '',
          disposalDate: '',
          disposalMethod: 'Sale',
          reason: '',
          approvedBy: '',
          disposalValue: 0,
          legend: '',
        });
      } catch (err) {
        // Dismiss loading toast and show error toast
        loadingToast.dismiss();
        const errorMessage = err instanceof Error ? err.message : 'Failed to dispose asset';
        setError(errorMessage);
        console.error('Error disposing asset:', err);

        toast({
          title: "Error",
          description: errorMessage,
          variant: "destructive",
        });
      } finally {
        setLoading(false);
        setShowDisposalConfirmation(false);
      }
    }
  };

  const handleCancelDisposal = () => {
    setShowDisposalConfirmation(false);
  };

  const handleDisposalInputChange = (field: string, value: any) => {
    setDisposalFormData(prev => ({
      ...prev,
      [field]: value
    }));
  };

  // Delete (Hard Delete) confirmation dialog state
  const [showDeleteConfirmation, setShowDeleteConfirmation] = useState(false);
  const [assetToDelete, setAssetToDelete] = useState<Asset | null>(null);

  const handleDeleteAsset = (asset: Asset) => {
    setAssetToDelete(asset);
    setShowDeleteConfirmation(true);
  };

  const confirmDeleteAsset = async () => {
    if (!assetToDelete) return;

    // Show loading toast
    const loadingToast = toast({
      title: "Deleting Asset",
      description: "Permanently deleting asset...",
      duration: 0,
    });

    try {
      setLoading(true);
      const assetId = assetToDelete._id || assetToDelete.id;
      if (!assetId) throw new Error("Invalid Asset ID");

      await assetService.deleteAsset(assetId);

      loadingToast.dismiss();
      toast({
        title: "Success",
        description: `Asset "${assetToDelete.assetName}" deleted permanently.`,
        variant: "default",
      });

      // Update local state
      setAssets(prev => prev.filter(a => (a._id || a.id) !== assetId));

    } catch (err) {
      loadingToast.dismiss();
      toast({
        title: "Error",
        description: err instanceof Error ? err.message : "Failed to delete asset",
        variant: "destructive",
      });
    } finally {
      setLoading(false);
      setShowDeleteConfirmation(false);
      setAssetToDelete(null);
    }
  };

  const activeLegends = legends.filter(l => l.active);

  // Sort assets by code number
  const sortAssetsByCode = (assetsToSort: Asset[]) => {
    return [...assetsToSort].sort((a, b) => {
      // Extract the numeric part from the code (last part after the last dash)
      const getCodeNumber = (code: string) => {
        const parts = code.split('-');
        const lastPart = parts[parts.length - 1];
        return parseInt(lastPart, 10);
      };

      const aNum = getCodeNumber(a.newCode);
      const bNum = getCodeNumber(b.newCode);

      return sortDirection === 'asc' ? aNum - bNum : bNum - aNum;
    });
  };

  const toggleSortDirection = () => {
    setSortDirection(prev => prev === 'asc' ? 'desc' : 'asc');
  };

  // Filter assets based on search query, legend, and status
  const filterAssets = (assetsToFilter: Asset[]) => {
    let filtered = assetsToFilter;

    // Filter by legend
    if (selectedLegendId) {
      filtered = filtered.filter(asset => {
        // asset.legend is the legend id, asset.assetType is the legend name
        return asset.legend === selectedLegendId || asset.assetType === (legends.find(l => l.id === selectedLegendId)?.name);
      });
    }

    // Filter by status
    if (selectedStatus) {
      filtered = filtered.filter(asset => asset.status === selectedStatus);
    }

    // Filter by search query
    if (!searchQuery.trim()) return filtered;
    const query = searchQuery.toLowerCase().trim();
    return filtered.filter(asset => {
      // Get the formatted location for searching
      const location = locations.find(loc => loc.name === asset.location);
      const formattedLocation = location ?
        (location.parentId ? `${location.parentId} - ${location.name}` : location.name) :
        asset.location;
      return asset.assetName.toLowerCase().includes(query) ||
        asset.assetType.toLowerCase().includes(query) ||
        asset.newCode.toLowerCase().includes(query) ||
        asset.status.toLowerCase().includes(query) ||
        asset.currentlyIssuedTo.toLowerCase().includes(query) ||
        formattedLocation.toLowerCase().includes(query);
    });
  };

  const getFormattedLocation = (locationName: string) => {
    const location = locations.find(loc => loc.name === locationName);
    if (!location) return locationName;

    // If location has a parentId, that's the prefix we want to show
    if (location.parentId) {
      return `${location.parentId} - ${location.name}`;
    }

    // If location is itself a parent (others have it as parentId)
    const isParent = locations.some(loc => loc.parentId === location.id);
    if (isParent) {
      return `${location.name} - Main`;
    }

    return location.name;
  };

  // Calculate useful life status for an asset
  const getUsefulLifeStatus = (asset: Asset) => {
    if (!asset.usefulLifeEndDate || !asset.purchaseDate) {
      return { status: 'Not Set', isExpired: false, message: 'No useful life set' };
    }

    const now = new Date();
    const endDate = new Date(asset.usefulLifeEndDate);

    if (now > endDate) {
      // Calculate how long expired
      const diffTime = now.getTime() - endDate.getTime();
      const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));

      if (diffDays < 30) {
        return { status: 'Expired', isExpired: true, message: `${diffDays} day${diffDays > 1 ? 's' : ''} ago` };
      } else {
        const diffMonths = Math.floor(diffDays / 30);
        return { status: 'Expired', isExpired: true, message: `${diffMonths} month${diffMonths > 1 ? 's' : ''} ago` };
      }
    } else {
      // Calculate remaining time
      const diffTime = endDate.getTime() - now.getTime();
      const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));

      if (diffDays < 30) {
        return { status: 'Active', isExpired: false, message: `${diffDays} day${diffDays > 1 ? 's' : ''} left` };
      } else {
        const diffMonths = Math.floor(diffDays / 30);
        return { status: 'Active', isExpired: false, message: `${diffMonths} month${diffMonths > 1 ? 's' : ''} left` };
      }
    }
  };

  if (viewMode === 'form') {
    // Show loading if data is still being fetched
    if (dataLoading) {
      return (
        <div className="flex items-center justify-center py-8">
          <Loader2 className="w-6 h-6 animate-spin mr-2" />
          <span>Loading form data...</span>
        </div>
      );
    }

    return (
      <AssetForm
        asset={selectedAsset}
        employees={employees}
        departments={departments}
        conditions={conditions}
        locations={locations}
        legends={legends}
        onSave={selectedAsset ? handleEditAsset : handleAddAsset}
        onCancel={() => {
          setSelectedAsset(null);
          setViewMode('list');
        }}
      />
    );
  }

  if (viewMode === 'details' && selectedAsset) {
    return (
      <AssetDetails
        asset={selectedAsset}
        onEdit={() => handleEdit(selectedAsset)}
        onBack={() => {
          setSelectedAsset(null);
          setViewMode('list');
        }}
        locations={locations}
      />
    );
  }

  const renderAssetTable = () => {
    if (loading) {
      return (
        <div className="flex items-center justify-center p-8">
          <Loader2 className="h-8 w-8 animate-spin" />
        </div>
      );
    }

    if (error) {
      return (
        <div className="text-red-500 p-4">
          Error: {error}
        </div>
      );
    }

    if (!assets.length) {
      return (
        <div className="text-center p-4 text-muted-foreground">
          No assets found
        </div>
      );
    }

    // First filter, then sort
    const filteredAssets = filterAssets(assets);
    const sortedAssets = sortAssetsByCode(filteredAssets);

    if (filteredAssets.length === 0) {
      return (
        <div className="text-center p-4 text-muted-foreground">
          No assets found matching your search
        </div>
      );
    }

    return (
      <Table>
        <TableHeader>
          <TableRow>
            <TableHead>Asset Name</TableHead>
            <TableHead>Type</TableHead>
            <TableHead
              className="cursor-pointer hover:bg-gray-50 transition-colors"
              onClick={toggleSortDirection}
            >
              Code {sortDirection === 'asc' ? '↑' : '↓'}
            </TableHead>
            <TableHead>Status</TableHead>
            <TableHead>Useful Life</TableHead>
            <TableHead>Currently Issued To</TableHead>
            <TableHead>Location</TableHead>
            <TableHead>Actions</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {sortedAssets.map((asset) => {
            // Find the legend for this asset to get its color
            const assetLegend = legends.find(l => l.name === asset.assetType);
            const rowStyle = assetLegend ? {
              backgroundColor: `${assetLegend.color}15`, // 15% opacity background
              borderLeft: `6px solid ${assetLegend.color}`, // Thick left border with exact color
            } : {};

            // Get useful life status
            const usefulLife = getUsefulLifeStatus(asset);

            return (
              <TableRow
                key={asset.id}
                style={rowStyle}
                className="transition-colors hover:bg-opacity-25"
              >
                <TableCell className="font-medium">{asset.assetName}</TableCell>
                <TableCell>{asset.assetType}</TableCell>
                <TableCell>{asset.newCode}</TableCell>
                <TableCell>
                  <span className={`inline-flex px-2 py-1 text-xs rounded-full ${asset.status === 'Active'
                    ? 'bg-green-100 text-green-800'
                    : asset.status === 'Repairing'
                      ? 'bg-yellow-100 text-yellow-800'
                      : asset.status === 'Stored'
                        ? 'bg-blue-100 text-blue-800'
                        : 'bg-red-100 text-red-800'
                    }`}>
                    {asset.status}
                  </span>
                </TableCell>
                <TableCell>
                  {usefulLife.status === 'Not Set' ? (
                    <span className="text-xs text-gray-500">Not set</span>
                  ) : (
                    <div className="flex flex-col">
                      <span className={`inline-flex px-2 py-1 text-xs rounded-full font-medium ${usefulLife.isExpired
                        ? 'bg-red-100 text-red-800'
                        : 'bg-purple-100 text-purple-800'
                        }`}>
                        {usefulLife.status}
                      </span>
                      <span className="text-xs text-gray-500 mt-1">{usefulLife.message}</span>
                    </div>
                  )}
                </TableCell>
                <TableCell>{asset.currentlyIssuedTo}</TableCell>
                <TableCell>{getFormattedLocation(asset.location)}</TableCell>
                <TableCell>
                  <div className="flex space-x-2">
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => handleViewDetails(asset)}
                      title="View Details"
                      disabled={loading}
                    >
                      <Eye className="w-4 h-4" />
                    </Button>
                    {hasAccess && (
                      <>
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={() => handleEdit(asset)}
                          title={asset.status === 'Inactive' ? 'Cannot edit inactive assets' : 'Edit Asset'}
                          disabled={loading || asset.status === 'Inactive'}
                          className={asset.status === 'Inactive' ? 'opacity-50 cursor-not-allowed' : ''}
                        >
                          <Edit className="w-4 h-4" />
                        </Button>
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={() => handleDispose(asset)}
                          title={asset.status === 'Inactive' ? 'Cannot dispose inactive assets' : 'Dispose Asset'}
                          disabled={loading || asset.status === 'Inactive'}
                          className={asset.status === 'Inactive' ? 'opacity-50 cursor-not-allowed' : ''}
                        >
                          <Trash2 className="w-4 h-4" />
                        </Button>
                        {isAdmin && (
                          <Button
                            variant="destructive"
                            size="sm"
                            onClick={() => handleDeleteAsset(asset)}
                            title="Delete Permanently"
                            disabled={loading}
                            className="ml-2 hover:bg-red-600"
                          >
                            <Trash2 className="w-4 h-4 text-white" />
                          </Button>
                        )}
                      </>
                    )}
                  </div>
                </TableCell>
              </TableRow>
            );
          })}
        </TableBody>
      </Table>
    );
  };

  return (
    <div className="space-y-6">
      {isManager && (
        <div className="bg-yellow-50 border border-yellow-200 rounded-lg p-4">
          <p className="text-yellow-800 text-sm">
            Note: As a manager, your changes will require admin approval before taking effect.
          </p>
        </div>
      )}
      <Card>
        <CardHeader>
          <div className="flex flex-col sm:flex-row sm:justify-between sm:items-center gap-4">
            <div>
              <CardTitle>Asset Identification & Allocation</CardTitle>
              <CardDescription>
                {hasAccess ? 'Manage and track all organizational assets' : 'View organizational assets'}
              </CardDescription>
            </div>
            <div className="flex gap-2">
              {onExportToExcel && (
                <Button
                  onClick={onExportToExcel}
                  variant="outline"
                  disabled={isExporting}
                  size="sm"
                  className="text-xs sm:text-sm"
                >
                  <Download className="w-4 h-4 sm:mr-2" />
                  <span className="hidden sm:inline">
                    {isExporting ? 'Exporting...' : 'Export to Excel'}
                  </span>
                  <span className="sm:hidden">
                    {isExporting ? 'Export...' : 'Export'}
                  </span>
                </Button>
              )}
              {hasAccess && (
                <Button
                  onClick={() => {
                    setError(null);
                    setViewMode('form');
                  }}
                  disabled={loading || dataLoading}
                  size="sm"
                  className="text-xs sm:text-sm"
                >
                  <Plus className="w-4 h-4 sm:mr-2" />
                  <span className="hidden sm:inline">Add New Asset</span>
                  <span className="sm:hidden">Add Asset</span>
                </Button>
              )}
            </div>
          </div>
        </CardHeader>
        <CardContent>
          {error && (
            <div className="bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded mb-4">
              <div className="flex">
                <div className="flex-shrink-0">
                  <svg className="h-5 w-5 text-red-400" viewBox="0 0 20 20" fill="currentColor">
                    <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zM8.707 7.293a1 1 0 00-1.414 1.414L8.586 10l-1.293 1.293a1 1 0 101.414 1.414L10 11.414l1.293 1.293a1 1 0 001.414-1.414L11.414 10l1.293-1.293a1 1 0 00-1.414-1.414L10 8.586 8.707 7.293z" clipRule="evenodd" />
                  </svg>
                </div>
                <div className="ml-3">
                  <p className="text-sm">{error}</p>
                  <button
                    onClick={() => setError(null)}
                    className="mt-2 text-sm underline hover:no-underline"
                  >
                    Dismiss
                  </button>
                </div>
              </div>
            </div>
          )}

          <div className="mb-4">
            <div className="flex flex-col sm:flex-row gap-2 items-stretch sm:items-center">
              <Input
                placeholder="Search assets..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="flex-1 sm:max-w-md"
              />
              {searchQuery && (
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => setSearchQuery('')}
                  className="self-start sm:self-center"
                >
                  Clear
                </Button>
              )}
            </div>
          </div>

          {renderAssetTable()}
        </CardContent>
      </Card>

      {/* Asset Disposal Dialog */}
      <Dialog open={showDisposalDialog} onOpenChange={setShowDisposalDialog}>
        <DialogContent className="max-w-2xl">
          <DialogHeader>
            <DialogTitle>Dispose Asset</DialogTitle>
            <DialogDescription>
              Record the disposal of asset: {assetToDispose?.assetName} ({assetToDispose?.newCode})
            </DialogDescription>
          </DialogHeader>

          <form onSubmit={handleDisposalSubmit} className="space-y-4">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label htmlFor="assetId">Asset ID/Code</Label>
                <Input
                  id="assetId"
                  value={disposalFormData.assetId}
                  onChange={(e) => handleDisposalInputChange('assetId', e.target.value)}
                  placeholder="Enter asset code"
                  required
                  disabled
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="disposalDate">Disposal Date</Label>
                <Input
                  id="disposalDate"
                  type="date"
                  value={disposalFormData.disposalDate}
                  onChange={(e) => handleDisposalInputChange('disposalDate', e.target.value)}
                  required
                />
              </div>
              <div className="space-y-2">
                <Label>Disposal Method</Label>
                <RadioGroup
                  value={disposalFormData.disposalMethod}
                  onValueChange={(value) => handleDisposalInputChange('disposalMethod', value)}
                >
                  <div className="flex items-center space-x-2">
                    <RadioGroupItem value="Sale" id="sale" />
                    <Label htmlFor="sale">Sale</Label>
                  </div>
                  <div className="flex items-center space-x-2">
                    <RadioGroupItem value="Donation" id="donation" />
                    <Label htmlFor="donation">Donation</Label>
                  </div>
                  <div className="flex items-center space-x-2">
                    <RadioGroupItem value="Recycling" id="recycling" />
                    <Label htmlFor="recycling">Recycling</Label>
                  </div>
                  <div className="flex items-center space-x-2">
                    <RadioGroupItem value="Destruction" id="destruction" />
                    <Label htmlFor="destruction">Destruction</Label>
                  </div>
                </RadioGroup>
              </div>
              <div className="space-y-2">
                <Label htmlFor="disposalValue">Disposal Value</Label>
                <Input
                  id="disposalValue"
                  type="number"
                  step="0.01"
                  value={disposalFormData.disposalValue}
                  onChange={(e) => handleDisposalInputChange('disposalValue', parseFloat(e.target.value) || 0)}
                  required
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="reason">Reason</Label>
                <Input
                  id="reason"
                  value={disposalFormData.reason}
                  onChange={(e) => handleDisposalInputChange('reason', e.target.value)}
                  placeholder="Reason for disposal (optional, max 200 characters)"
                  maxLength={200}
                />
                <p className="text-xs text-gray-500">
                  {disposalFormData.reason.length}/200 characters
                </p>
              </div>
              <div className="space-y-2">
                <Label htmlFor="approvedBy">Approved By</Label>
                <Input
                  id="approvedBy"
                  value={disposalFormData.approvedBy}
                  onChange={(e) => handleDisposalInputChange('approvedBy', e.target.value)}
                  placeholder="Automatically set to current user"
                  required
                  disabled
                  className="bg-gray-50 text-gray-600"
                />
              </div>
              <div className="space-y-2 md:col-span-2">
                <Label htmlFor="legend">Legend</Label>
                <Select
                  value={disposalFormData.legend}
                  onValueChange={(value) => handleDisposalInputChange('legend', value)}
                >
                  <SelectTrigger>
                    <SelectValue placeholder="Select disposal legend" />
                  </SelectTrigger>
                  <SelectContent>
                    {activeLegends.map((legend) => (
                      <SelectItem key={legend.id} value={legend.id}>
                        {legend.name}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            </div>

            <div className="flex justify-end space-x-4 pt-4">
              <Button
                type="button"
                variant="outline"
                onClick={() => setShowDisposalDialog(false)}
              >
                Cancel
              </Button>
              <Button
                type="submit"
                className="bg-red-600 hover:bg-red-700 text-white"
              >
                Record Disposal
              </Button>
            </div>
          </form>
        </DialogContent>
      </Dialog>

      {/* Disposal Confirmation Dialog */}
      {showDisposalConfirmation && assetToDispose && (
        <AlertDialog open={showDisposalConfirmation} onOpenChange={handleCancelDisposal}>
          <AlertDialogContent>
            <AlertDialogHeader>
              <AlertDialogTitle>Confirm Asset Disposal</AlertDialogTitle>
              <AlertDialogDescription>
                Are you sure you want to dispose the asset "{assetToDispose.assetName}" ({assetToDispose.newCode})?
                <br />
                <br />
                <strong>Disposal Method:</strong> {disposalFormData.disposalMethod}
                <br />
                <strong>Reason:</strong> {disposalFormData.reason}
                <br />
                <strong>Disposal Value:</strong> ₱{disposalFormData.disposalValue.toLocaleString()}
                <br />
                <br />
                This action cannot be undone.
              </AlertDialogDescription>
            </AlertDialogHeader>
            <AlertDialogFooter>
              <AlertDialogCancel onClick={handleCancelDisposal}>Cancel</AlertDialogCancel>
              <AlertDialogAction
                onClick={handleConfirmDisposal}
                className="bg-red-600 hover:bg-red-700 text-white"
              >
                Record Disposal
              </AlertDialogAction>
            </AlertDialogFooter>
          </AlertDialogContent>
        </AlertDialog>
      )}

      {/* Delete (Hard Delete) Confirmation Dialog */}
      <AlertDialog open={showDeleteConfirmation} onOpenChange={setShowDeleteConfirmation}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Are you absolutely sure?</AlertDialogTitle>
            <AlertDialogDescription>
              This action cannot be undone. This will permanently delete the asset
              <strong>{assetToDelete?.assetName}</strong> ({assetToDelete?.newCode}) from the database.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction onClick={confirmDeleteAsset} className="bg-red-600 hover:bg-red-700">
              Delete Permanently
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
};

export default AssetIdentification;
