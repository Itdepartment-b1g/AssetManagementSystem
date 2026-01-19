import React, { useState, useEffect } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle } from '@/components/ui/alert-dialog';
import { Button } from '@/components/ui/button';
import { AssetDisposal as AssetDisposalType, Asset } from '@/types/asset';
import { assetService } from '@/services/assetService';
import { useToast } from '@/hooks/use-toast';
import { Loader2, Undo2, Edit } from 'lucide-react';
import AssetEditModal from './AssetEditModal';
import { getCurrentUser, hasRole } from './LoginForm';

interface AssetDisposalProps {}

const AssetDisposal = ({}: AssetDisposalProps) => {
  const { toast } = useToast();
  const [disposedAssets, setDisposedAssets] = useState<Asset[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [editModalOpen, setEditModalOpen] = useState(false);
  const [selectedAsset, setSelectedAsset] = useState<Asset | null>(null);
  const [showRetrieveDialog, setShowRetrieveDialog] = useState(false);
  const [assetToRetrieve, setAssetToRetrieve] = useState<Asset | null>(null);
  
  // Enhanced error and retry state
  const [retryCount, setRetryCount] = useState(0);
  const [isRetrying, setIsRetrying] = useState(false);
  const [isColdStart, setIsColdStart] = useState(false);
  const [retryCountdown, setRetryCountdown] = useState(0);

  // Check user role
  const isAdmin = hasRole('Admin');
  const isManager = hasRole('Manager');
  const hasAccess = isAdmin || isManager;
  const currentUser = getCurrentUser();

  // Load disposed assets on component mount
  useEffect(() => {
    loadDisposedAssets();
  }, []);

  // Helper function to detect cold start errors
  const isColdStartError = (error: any): boolean => {
    const errorMessage = error?.message?.toLowerCase() || '';
    return (
      errorMessage.includes('timeout') ||
      errorMessage.includes('network') ||
      errorMessage.includes('fetch') ||
      errorMessage.includes('connection') ||
      error?.name === 'AbortError' ||
      error?.name === 'TimeoutError' ||
      (error?.code && ['NETWORK_ERROR', 'TIMEOUT', 'ECONNREFUSED'].includes(error.code))
    );
  };

  // Enhanced countdown function
  const startRetryCountdown = (seconds: number) => {
    setRetryCountdown(seconds);
    const interval = setInterval(() => {
      setRetryCountdown((prev) => {
        if (prev <= 1) {
          clearInterval(interval);
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
  };

  const loadDisposedAssets = async (isRetryAttempt = false) => {
    try {
      setLoading(true);
      setError(null);
      
      if (isRetryAttempt) {
        setIsRetrying(true);
      }

      const fetchedAssets = await assetService.getDisposedAssets();
      setDisposedAssets(fetchedAssets);
      
      // Reset retry state on success
      setRetryCount(0);
      setIsColdStart(false);
      setIsRetrying(false);
      
    } catch (err) {
      console.error('Error loading disposed assets:', err);
      
      const isColdStartIssue = isColdStartError(err);
      setIsColdStart(isColdStartIssue);
      
      if (isColdStartIssue && retryCount < 3) {
        // Auto-retry for cold start issues
        const newRetryCount = retryCount + 1;
        setRetryCount(newRetryCount);
        
        setError(`🥶 Server is starting up (attempt ${newRetryCount}/3). Auto-retrying in 30 seconds...`);
        startRetryCountdown(30);
        
        setTimeout(() => {
          loadDisposedAssets(true);
        }, 30000);
        
      } else if (isColdStartIssue && retryCount >= 3) {
        // Max retries reached
        setError('🚨 Server is taking longer than expected to start. This sometimes happens after periods of inactivity. Please try again in a few minutes.');
        setRetryCount(0);
        
      } else {
        // Regular error (not cold start related)
        setError(err instanceof Error ? err.message : 'Failed to load disposed assets');
      }
      
      setIsRetrying(false);
    } finally {
      if (!isRetrying) {
        setLoading(false);
      }
    }
  };

  const handleRetrieveAsset = (asset: Asset) => {
    setAssetToRetrieve(asset);
    setShowRetrieveDialog(true);
  };

  const handleConfirmRetrieve = async () => {
    if (!assetToRetrieve) return;

    try {
      // Show loading toast for retrieve operation
      const loadingToast = toast({
        title: "Retrieving Asset...",
        description: `Please wait while "${assetToRetrieve.assetName}" is being retrieved.`,
        duration: 0,
      });

      const isManager = hasRole('Manager');

      // Call asset service to change status back to active
      await assetService.retrieveAsset(assetToRetrieve.id);
      
      // Dismiss loading toast
      loadingToast.dismiss();
      
      if (isManager) {
        // For managers, show approval pending message and don't update the list
        toast({
          title: "Request Submitted",
          description: "Your request to retrieve the asset has been submitted for admin approval.",
          variant: "default",
        });
      } else {
        // For admins, show success message and update the list
        toast({
          title: "Asset Retrieved Successfully",
          description: `"${assetToRetrieve.assetName}" has been retrieved and is now active.`,
          variant: "default",
        });
        // Reload the disposed assets list
        await loadDisposedAssets();
      }
      
      // Close dialog and reset state
      setShowRetrieveDialog(false);
      setAssetToRetrieve(null);
      
    } catch (err) {
      console.error('Error retrieving asset:', err);
      
      if (isColdStartError(err)) {
        setError('🥶 Server is starting up. The retrieve operation may take longer than usual. Please try again in a moment.');
      } else {
        setError(err instanceof Error ? err.message : 'Failed to retrieve asset');
      }
      
      setShowRetrieveDialog(false);
      setAssetToRetrieve(null);
    }
  };

  const handleEditAsset = (asset: Asset) => {
    console.log('AssetDisposal - Opening edit modal for asset:', asset); // Debug log
    console.log('Asset deviceId:', asset.deviceId, 'Asset newCode:', asset.newCode); // Debug specific fields
    setSelectedAsset(asset);
    setEditModalOpen(true);
  };

  const handleAssetUpdated = () => {
    // Reload the disposed assets list after successful update
    loadDisposedAssets();
  };

  const handleCloseEditModal = () => {
    setEditModalOpen(false);
    setSelectedAsset(null);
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
          <div>
            <CardTitle>Asset Disposal Records</CardTitle>
            <CardDescription>View all disposed assets and their disposal information</CardDescription>
          </div>
        </CardHeader>
        <CardContent>
          {error && (
            <div className={`border px-4 py-3 rounded mb-4 ${
              isColdStart 
                ? 'bg-blue-50 border-blue-200 text-blue-700' 
                : 'bg-red-50 border-red-200 text-red-700'
            }`}>
              <div className="flex">
                <div className="flex-shrink-0">
                  {isColdStart ? (
                    <svg className="h-5 w-5 text-blue-400" viewBox="0 0 20 20" fill="currentColor">
                      <path fillRule="evenodd" d="M18 10a8 8 0 11-16 0 8 8 0 0116 0zm-7-4a1 1 0 11-2 0 1 1 0 012 0zM9 9a1 1 0 000 2v3a1 1 0 001 1h1a1 1 0 100-2v-3a1 1 0 00-1-1H9z" clipRule="evenodd" />
                    </svg>
                  ) : (
                    <svg className="h-5 w-5 text-red-400" viewBox="0 0 20 20" fill="currentColor">
                      <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zM8.707 7.293a1 1 0 00-1.414 1.414L8.586 10l-1.293 1.293a1 1 0 101.414 1.414L10 11.414l1.293 1.293a1 1 0 001.414-1.414L11.414 10l1.293-1.293a1 1 0 00-1.414-1.414L10 8.586 8.707 7.293z" clipRule="evenodd" />
                    </svg>
                  )}
                </div>
                <div className="ml-3 flex-1">
                  <p className="text-sm">{error}</p>
                  
                  {isColdStart && (
                    <div className="mt-2 text-xs">
                      <p className="mb-2">
                        <strong>Why does this happen?</strong> Our server goes to sleep after periods of inactivity to save resources. 
                        It needs 30-60 seconds to wake up and connect to the database.
                      </p>
                      {retryCountdown > 0 && (
                        <p className="text-blue-600 font-medium">
                          ⏱️ Auto-retrying in {retryCountdown} seconds...
                        </p>
                      )}
                    </div>
                  )}
                  
                  <div className="mt-3 flex gap-2">
                    <button 
                      onClick={() => {
                        setError(null);
                        setRetryCount(0);
                        setIsColdStart(false);
                        setRetryCountdown(0);
                      }}
                      className="text-sm underline hover:no-underline"
                    >
                      Dismiss
                    </button>
                    
                    {(isColdStart || retryCount > 0) && (
                      <button 
                        onClick={() => {
                          setError(null);
                          setRetryCount(0);
                          setRetryCountdown(0);
                          loadDisposedAssets();
                        }}
                        className="text-sm bg-blue-600 text-white px-3 py-1 rounded hover:bg-blue-700 transition-colors"
                        disabled={loading || isRetrying}
                      >
                        {loading || isRetrying ? 'Retrying...' : 'Try Again Now'}
                      </button>
                    )}
                  </div>
                </div>
              </div>
            </div>
          )}

          {loading || isRetrying ? (
            <div className="flex flex-col items-center justify-center py-8 space-y-4">
              <div className="flex items-center">
                <Loader2 className="w-6 h-6 animate-spin mr-2" />
                <span className="text-lg">
                  {isRetrying 
                    ? `Retrying... (${retryCount}/3)` 
                    : retryCount > 0 
                      ? 'Server is starting up...' 
                      : 'Loading disposed assets...'
                  }
                </span>
              </div>
              
              {(isRetrying || retryCount > 0) && (
                <div className="text-center text-sm text-gray-600 max-w-md">
                  <p className="mb-2">
                    🥶 <strong>Server Cold Start Detected</strong>
                  </p>
                  <p>
                    The server was sleeping and needs time to wake up and connect to the database. 
                    This typically takes 30-60 seconds on the first request after inactivity.
                  </p>
                  {retryCountdown > 0 && (
                    <p className="mt-2 text-blue-600 font-medium">
                      ⏱️ Next retry in {retryCountdown} seconds
                    </p>
                  )}
                </div>
              )}
              
              {retryCount === 0 && !isRetrying && (
                <p className="text-sm text-gray-500 text-center max-w-md">
                  If this is your first visit today or after a long period of inactivity, 
                  the server may need extra time to start up.
                </p>
              )}
            </div>
          ) : (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Asset Name</TableHead>
                  <TableHead>Asset Code</TableHead>
                  <TableHead>Device ID/Serial</TableHead>
                  <TableHead>Disposal Date</TableHead>
                  <TableHead>Method</TableHead>
                  <TableHead>Reason</TableHead>
                  <TableHead>Approved By</TableHead>
                  <TableHead>Disposal Value</TableHead>
                  {isAdmin && <TableHead>Actions</TableHead>}
                </TableRow>
              </TableHeader>
              <TableBody>
                {disposedAssets.length === 0 ? (
                  <TableRow>
                    <TableCell colSpan={isAdmin ? 9 : 8} className="text-center py-8 text-gray-500">
                      No disposed assets found.
                    </TableCell>
                  </TableRow>
                ) : (
                  disposedAssets.map((asset) => (
                    <TableRow key={asset.id}>
                      <TableCell className="font-medium">{asset.assetName}</TableCell>
                      <TableCell>{asset.newCode}</TableCell>
                      <TableCell>
                        <span className="font-mono text-sm">
                          {asset.deviceId || asset.newCode || 'No ID'}
                        </span>
                      </TableCell>
                      <TableCell>
                        {asset.disposalDate 
                          ? new Date(asset.disposalDate).toLocaleDateString()
                          : 'N/A'}
                      </TableCell>
                      <TableCell>
                        <span className="inline-flex px-2 py-1 text-xs rounded-full bg-red-100 text-red-800 ">
                          {asset.disposalMethod || 'Unknown'}
                        </span>
                      </TableCell>
                      <TableCell>{asset.disposalReason || 'No reason provided'}</TableCell>
                      <TableCell>{asset.disposalApprovedBy || 'Unknown'}</TableCell>
                      <TableCell>
                        {asset.disposalValue !== undefined 
                          ? `₱${asset.disposalValue.toFixed(2)}`
                          : '₱0.00'}
                      </TableCell>
                      {hasAccess && (
                        <TableCell>
                          <div className="flex gap-2">
                            <Button
                              size="sm"
                              variant="outline"
                              onClick={() => handleRetrieveAsset(asset)}
                              className="h-8 w-8 p-0"
                              title="Retrieve Asset (Back to Active)"
                            >
                              <Undo2 className="h-4 w-4" />
                            </Button>
                            <Button
                              size="sm"
                              variant="outline"
                              onClick={() => handleEditAsset(asset)}
                              className="h-8 w-8 p-0"
                              title="Edit Asset"
                            >
                              <Edit className="h-4 w-4" />
                            </Button>
                          </div>
                        </TableCell>
                      )}
                    </TableRow>
                  ))
                )}
              </TableBody>
            </Table>
          )}
        </CardContent>
      </Card>

      {/* Edit Modal - Only render for users with access */}
      {hasAccess && (
        <AssetEditModal
          asset={selectedAsset}
          isOpen={editModalOpen}
          onClose={handleCloseEditModal}
          onAssetUpdated={handleAssetUpdated}
        />
      )}

      {/* Retrieve Confirmation Dialog - Only render for users with access */}
      {hasAccess && (
        <AlertDialog open={showRetrieveDialog} onOpenChange={setShowRetrieveDialog}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Confirm Asset Retrieval</AlertDialogTitle>
            <AlertDialogDescription>
              Are you sure you want to retrieve "{assetToRetrieve?.assetName}" ({assetToRetrieve?.newCode}) back to active status?
              <br/><br/>
              <strong>This action will:</strong>
              <br/>• Change asset status from Disposed to Active
              <br/>• Remove all disposal information
              <br/>• Make the asset available for use again
              <br/><br/>
              This action cannot be undone.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel onClick={() => {
              setShowRetrieveDialog(false);
              setAssetToRetrieve(null);
            }}>
              Cancel
            </AlertDialogCancel>
            <AlertDialogAction 
              onClick={handleConfirmRetrieve}
              className="bg-green-600 hover:bg-green-700"
            >
              Confirm Retrieval
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
        </AlertDialog>
      )}
    </div>
  );
};

export default AssetDisposal;
