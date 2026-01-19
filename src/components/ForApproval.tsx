import React, { useState, useEffect } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { CheckCircle, XCircle, Clock, FileText, User, Calendar, Plus, Edit, Trash2, Loader2, Eye } from 'lucide-react';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { Textarea } from '@/components/ui/textarea';
import { Label } from '@/components/ui/label';
import { useToast } from '@/hooks/use-toast';
import { pendingRequestService, PendingRequest, RequestType, RequestStatus } from '@/services/pendingRequestService';
import AssetComparisonDialog from './AssetComparisonDialog';
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from '@/components/ui/tooltip';

const ForApproval = () => {
  const [pendingItems, setPendingItems] = useState<PendingRequest[]>([]);
  const [approvedItems, setApprovedItems] = useState<PendingRequest[]>([]);
  const [rejectedItems, setRejectedItems] = useState<PendingRequest[]>([]);
  const [loading, setLoading] = useState(true);
  const [operationLoading, setOperationLoading] = useState(false);
  const [selectedRequest, setSelectedRequest] = useState<PendingRequest | null>(null);
  const [rejectionReason, setRejectionReason] = useState('');
  const [showRejectDialog, setShowRejectDialog] = useState(false);
  const [showComparisonDialog, setShowComparisonDialog] = useState(false);
  const [selectedRequestForComparison, setSelectedRequestForComparison] = useState<PendingRequest | null>(null);
  const { toast } = useToast();

  // Load all requests on component mount
  useEffect(() => {
    loadAllRequests();
  }, []);

  const loadAllRequests = async () => {
    try {
      setLoading(true);
      const [pending, approved, rejected] = await Promise.all([
        pendingRequestService.getAllRequests({ status: RequestStatus.PENDING }),
        pendingRequestService.getAllRequests({ status: RequestStatus.APPROVED }),
        pendingRequestService.getAllRequests({ status: RequestStatus.REJECTED })
      ]);
      
      setPendingItems(pending);
      setApprovedItems(approved);
      setRejectedItems(rejected);
    } catch (error) {
      console.error('Error loading requests:', error);
      toast({
        title: "Error",
        description: "Failed to load pending requests",
        variant: "destructive",
      });
    } finally {
      setLoading(false);
    }
  };

  const handleApprove = async (request: PendingRequest) => {
    try {
      setOperationLoading(true);
      
      // Safety check for request ID
      if (!request.id) {
        throw new Error('Request ID is missing');
      }
      
      await pendingRequestService.approveRequest(request.id);
      
      // Refresh the data
      await loadAllRequests();
      
      toast({
        title: "Request Approved",
        description: `${getRequestTitle(request)} has been approved successfully.`,
      });
    } catch (error) {
      console.error('Error approving request:', error);
      toast({
        title: "Error",
        description: error instanceof Error ? error.message : "Failed to approve request",
        variant: "destructive",
      });
    } finally {
      setOperationLoading(false);
    }
  };

  const handleReject = (request: PendingRequest) => {
    setSelectedRequest(request);
    setRejectionReason('');
    setShowRejectDialog(true);
  };

  const confirmReject = async () => {
    if (!selectedRequest || !rejectionReason.trim()) {
      toast({
        title: "Error",
        description: "Please provide a reason for rejection",
        variant: "destructive",
      });
      return;
    }

    try {
      setOperationLoading(true);
      await pendingRequestService.rejectRequest(selectedRequest.id, rejectionReason);
      
      // Refresh the data
      await loadAllRequests();
      
      toast({
        title: "Request Rejected",
        description: `${getRequestTitle(selectedRequest)} has been rejected.`,
        variant: "destructive",
      });
      
      setShowRejectDialog(false);
      setSelectedRequest(null);
      setRejectionReason('');
    } catch (error) {
      console.error('Error rejecting request:', error);
      toast({
        title: "Error",
        description: "Failed to reject request",
        variant: "destructive",
      });
    } finally {
      setOperationLoading(false);
    }
  };

  const handleViewChanges = (request: PendingRequest) => {
    setSelectedRequestForComparison(request);
    setShowComparisonDialog(true);
  };

  const getRequestTitle = (request: PendingRequest) => {
    if ([RequestType.CREATE_ASSET, RequestType.UPDATE_ASSET, RequestType.DELETE_ASSET].includes(request.requestType)) {
      const assetName = request.assetData?.assetName || request.originalData?.assetName || 'Asset';
      switch (request.requestType) {
        case RequestType.CREATE_ASSET:
          return `Create ${assetName}`;
        case RequestType.UPDATE_ASSET:
          return `Update ${assetName}`;
        case RequestType.DELETE_ASSET:
          return `Delete ${assetName}`;
        default:
          return 'Asset Request';
      }
    }

    if ([RequestType.CREATE_DROPDOWN, RequestType.UPDATE_DROPDOWN, RequestType.DELETE_DROPDOWN].includes(request.requestType)) {
      const dropdownName = request.dropdownData?.name || request.originalData?.name || 'Item';
      const dropdownType = request.dropdownType?.charAt(0).toUpperCase() + request.dropdownType?.slice(1) || 'Dropdown';
      
      switch (request.requestType) {
        case RequestType.CREATE_DROPDOWN:
          return `Create ${dropdownType}: ${dropdownName}`;
        case RequestType.UPDATE_DROPDOWN:
          return `Update ${dropdownType}: ${dropdownName}`;
        case RequestType.DELETE_DROPDOWN:
          return `Delete ${dropdownType}: ${dropdownName}`;
        default:
          return 'Dropdown Request';
      }
    }

    return 'Request';
  };

  const getStatusColor = (status: RequestStatus) => {
    switch (status) {
      case RequestStatus.PENDING: return 'bg-yellow-100 text-yellow-800';
      case RequestStatus.APPROVED: return 'bg-green-100 text-green-800';
      case RequestStatus.REJECTED: return 'bg-red-100 text-red-800';
      default: return 'bg-gray-100 text-gray-800';
    }
  };

  const getTypeIcon = (type: RequestType) => {
    switch (type) {
      case RequestType.CREATE_ASSET: return <Plus className="w-4 h-4" />;
      case RequestType.UPDATE_ASSET: return <Edit className="w-4 h-4" />;
      case RequestType.DELETE_ASSET: return <Trash2 className="w-4 h-4" />;
      case RequestType.CREATE_DROPDOWN: return <Plus className="w-4 h-4" />;
      case RequestType.UPDATE_DROPDOWN: return <Edit className="w-4 h-4" />;
      case RequestType.DELETE_DROPDOWN: return <Trash2 className="w-4 h-4" />;
      default: return <FileText className="w-4 h-4" />;
    }
  };

  const getTypeColor = (type: RequestType) => {
    switch (type) {
      case RequestType.CREATE_ASSET:
      case RequestType.CREATE_DROPDOWN:
        return 'text-green-600';
      case RequestType.UPDATE_ASSET:
      case RequestType.UPDATE_DROPDOWN:
        return 'text-blue-600';
      case RequestType.DELETE_ASSET:
      case RequestType.DELETE_DROPDOWN:
        return 'text-red-600';
      default:
        return 'text-gray-600';
    }
  };

  const getRequestIdentifier = (request: PendingRequest) => {
    if ([RequestType.CREATE_ASSET, RequestType.UPDATE_ASSET, RequestType.DELETE_ASSET].includes(request.requestType)) {
      return request.assetData?.deviceId || request.originalData?.deviceId || 'No device ID';
    }
    
    if ([RequestType.CREATE_DROPDOWN, RequestType.UPDATE_DROPDOWN, RequestType.DELETE_DROPDOWN].includes(request.requestType)) {
      return `${request.dropdownType?.charAt(0).toUpperCase()}${request.dropdownType?.slice(1)} Management`;
    }
    
    return 'Request';
  };

  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleDateString();
  };

  const ApprovalTable = ({ items, showActions = true, actionType = '' }: {
    items: PendingRequest[];
    showActions?: boolean;
    actionType?: string;
  }) => (
    <Table>
      <TableHeader>
        <TableRow>
          <TableHead>Type</TableHead>
          <TableHead>Title</TableHead>
          <TableHead>Requested By</TableHead>
          <TableHead>Reason</TableHead>
          <TableHead>Date</TableHead>
          <TableHead>Status</TableHead>
          {showActions && <TableHead className="text-center">Actions</TableHead>}
          {actionType && <TableHead>{actionType} Date</TableHead>}
          {actionType === 'Rejected' && <TableHead>Rejection Reason</TableHead>}
        </TableRow>
      </TableHeader>
      <TableBody>
        {loading ? (
          <TableRow>
            <TableCell colSpan={showActions ? 8 : 7} className="text-center py-8">
              <Loader2 className="w-6 h-6 animate-spin mx-auto mb-2" />
              <p className="text-gray-500">Loading requests...</p>
            </TableCell>
          </TableRow>
        ) : items.length === 0 ? (
          <TableRow>
            <TableCell colSpan={showActions ? 8 : 7} className="text-center py-8 text-gray-500">
              No requests found
            </TableCell>
          </TableRow>
        ) : (
          items.map((item) => (
            <TableRow key={item.id}>
              <TableCell>
                <div className="flex items-center gap-2">
                  <span className={getTypeColor(item.requestType)}>
                    {getTypeIcon(item.requestType)}
                  </span>
                  <span className="text-sm">{item.requestType.replace('_', ' ')}</span>
                </div>
              </TableCell>
              <TableCell>
                <div>
                  <div className="font-medium">{getRequestTitle(item)}</div>
                  <div className="text-sm text-gray-500">
                    {getRequestIdentifier(item)}
                  </div>
                </div>
              </TableCell>
              <TableCell>
                <div>
                  <div className="font-medium">{item.requestedBy.name}</div>
                  <div className="text-sm text-gray-500">{item.requestedBy.email}</div>
                </div>
              </TableCell>
              <TableCell>{item.reason || 'No reason provided'}</TableCell>
              <TableCell>{formatDate(item.submittedAt)}</TableCell>
              <TableCell>
                <Badge className={getStatusColor(item.status)}>
                  {item.status}
                </Badge>
              </TableCell>
              {showActions && (
                <TableCell>
                  <div className="flex items-center justify-center gap-1">
                    <TooltipProvider>
                      <Tooltip>
                        <TooltipTrigger asChild>
                          <Button
                            size="icon"
                            variant="ghost"
                            onClick={() => handleViewChanges(item)}
                            className="h-8 w-8 text-blue-600 hover:text-blue-700 hover:bg-blue-50"
                          >
                            <Eye className="h-4 w-4" />
                          </Button>
                        </TooltipTrigger>
                        <TooltipContent>View Changes</TooltipContent>
                      </Tooltip>

                      <Tooltip>
                        <TooltipTrigger asChild>
                          <Button 
                            size="icon"
                            variant="ghost"
                            onClick={() => handleApprove(item)}
                            disabled={operationLoading}
                            className="h-8 w-8 text-green-600 hover:text-green-700 hover:bg-green-50"
                          >
                            {operationLoading ? (
                              <Loader2 className="h-4 w-4 animate-spin" />
                            ) : (
                              <CheckCircle className="h-4 w-4" />
                            )}
                          </Button>
                        </TooltipTrigger>
                        <TooltipContent>Approve Request</TooltipContent>
                      </Tooltip>

                      <Tooltip>
                        <TooltipTrigger asChild>
                          <Button 
                            size="icon"
                            variant="ghost"
                            onClick={() => handleReject(item)}
                            disabled={operationLoading}
                            className="h-8 w-8 text-red-600 hover:text-red-700 hover:bg-red-50"
                          >
                            {operationLoading ? (
                              <Loader2 className="h-4 w-4 animate-spin" />
                            ) : (
                              <XCircle className="h-4 w-4" />
                            )}
                          </Button>
                        </TooltipTrigger>
                        <TooltipContent>Reject Request</TooltipContent>
                      </Tooltip>
                    </TooltipProvider>
                  </div>
                </TableCell>
              )}
              {actionType && (
                <TableCell>{item.reviewedAt ? formatDate(item.reviewedAt) : '-'}</TableCell>
              )}
              {actionType === 'Rejected' && (
                <TableCell>{item.rejectionReason || '-'}</TableCell>
              )}
            </TableRow>
          ))
        )}
      </TableBody>
    </Table>
  );

  return (
    <div className="space-y-6">
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Clock className="w-5 h-5" />
            For Approval
          </CardTitle>
          <CardDescription>
            Review and approve or reject pending asset requests and submissions
          </CardDescription>
        </CardHeader>
        <CardContent>
          <Tabs defaultValue="pending" className="space-y-4">
            <TabsList className="grid w-full grid-cols-3">
              <TabsTrigger value="pending" className="flex items-center gap-2">
                <Clock className="w-4 h-4" />
                Pending ({pendingItems.length})
              </TabsTrigger>
              <TabsTrigger value="approved" className="flex items-center gap-2">
                <CheckCircle className="w-4 h-4" />
                Approved ({approvedItems.length})
              </TabsTrigger>
              <TabsTrigger value="rejected" className="flex items-center gap-2">
                <XCircle className="w-4 h-4" />
                Rejected ({rejectedItems.length})
              </TabsTrigger>
            </TabsList>

            <TabsContent value="pending">
              <Card>
                <CardHeader>
                  <CardTitle className="text-lg">Pending Approvals</CardTitle>
                  <CardDescription>
                    Asset requests waiting for your review and approval
                  </CardDescription>
                </CardHeader>
                <CardContent>
                  <ApprovalTable items={pendingItems} showActions={true} />
                </CardContent>
              </Card>
            </TabsContent>

            <TabsContent value="approved">
              <Card>
                <CardHeader>
                  <CardTitle className="text-lg">Approved Requests</CardTitle>
                  <CardDescription>
                    Asset requests that have been approved
                  </CardDescription>
                </CardHeader>
                <CardContent>
                  <ApprovalTable items={approvedItems} showActions={false} actionType="Approved" />
                </CardContent>
              </Card>
            </TabsContent>

            <TabsContent value="rejected">
              <Card>
                <CardHeader>
                  <CardTitle className="text-lg">Rejected Requests</CardTitle>
                  <CardDescription>
                    Asset requests that have been rejected
                  </CardDescription>
                </CardHeader>
                <CardContent>
                  <ApprovalTable items={rejectedItems} showActions={false} actionType="Rejected" />
                </CardContent>
              </Card>
            </TabsContent>
          </Tabs>
        </CardContent>
      </Card>

      {/* Rejection Dialog */}
      <Dialog open={showRejectDialog} onOpenChange={setShowRejectDialog}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Reject Request</DialogTitle>
            <DialogDescription>
              Please provide a reason for rejecting this request: 
              {selectedRequest && ` ${getRequestTitle(selectedRequest)}`}
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-4">
            <div>
              <Label htmlFor="rejectionReason">Reason for Rejection</Label>
              <Textarea
                id="rejectionReason"
                value={rejectionReason}
                onChange={(e) => setRejectionReason(e.target.value)}
                placeholder="Please explain why this request is being rejected..."
                rows={4}
              />
            </div>
            <div className="flex justify-end gap-2">
              <Button 
                variant="outline" 
                onClick={() => setShowRejectDialog(false)}
                disabled={operationLoading}
              >
                Cancel
              </Button>
              <Button 
                variant="destructive" 
                onClick={confirmReject}
                disabled={operationLoading || !rejectionReason.trim()}
              >
                {operationLoading ? (
                  <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                ) : null}
                Reject Request
              </Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>

      {/* Asset Comparison Dialog */}
      <AssetComparisonDialog
        isOpen={showComparisonDialog}
        onClose={() => setShowComparisonDialog(false)}
        request={selectedRequestForComparison}
      />
    </div>
  );
};

export default ForApproval; 