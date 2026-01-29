import React, { useState, useEffect } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Badge } from '@/components/ui/badge';
import { pendingRequestService } from '@/services/pendingRequestService';
import { RequestType, RequestStatus } from '@/services/pendingRequestService';
import { useToast } from '@/hooks/use-toast';
import { Loader2 } from 'lucide-react';

interface PendingRequestsProps {
  userId: string;
}

const PendingRequests = ({ userId }: PendingRequestsProps) => {
  const [requests, setRequests] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const { toast } = useToast();

  useEffect(() => {
    loadRequests();
  }, []);

  const loadRequests = async () => {
    try {
      setLoading(true);
      const data = await pendingRequestService.getMyRequests();
      setRequests(data);
    } catch (error) {
      toast({
        title: "Error Loading Requests",
        description: error instanceof Error ? error.message : "Failed to load requests",
        variant: "destructive",
      });
    } finally {
      setLoading(false);
    }
  };

  const getStatusBadgeVariant = (status: RequestStatus) => {
    switch (status) {
      case RequestStatus.PENDING:
        return 'default';
      case RequestStatus.APPROVED:
        return 'outline';
      case RequestStatus.REJECTED:
        return 'destructive';
      default:
        return 'secondary';
    }
  };

  const getRequestTypeLabel = (type: RequestType) => {
    switch (type) {
      case RequestType.CREATE_ASSET:
        return 'Create Asset';
      case RequestType.UPDATE_ASSET:
        return 'Update Asset';
      case RequestType.DELETE_ASSET:
        return 'Dispose Asset';
      default:
        return 'Unknown';
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center p-8">
        <Loader2 className="h-8 w-8 animate-spin" />
      </div>
    );
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle>My Pending Requests</CardTitle>
        <CardDescription>Track the status of your asset management requests</CardDescription>
      </CardHeader>
      <CardContent>
        {requests.length === 0 ? (
          <div className="text-center py-8 text-gray-500">
            No pending requests found
          </div>
        ) : (
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Type</TableHead>
                <TableHead>Asset</TableHead>
                <TableHead>Status</TableHead>
                <TableHead>Submitted</TableHead>
                <TableHead>Reviewed</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {requests.map((request) => (
                <TableRow key={request.id}>
                  <TableCell>
                    {getRequestTypeLabel(request.requestType)}
                  </TableCell>
                  <TableCell>
                    {request.assetData?.assetName || request.originalData?.assetName || 'N/A'}
                  </TableCell>
                  <TableCell>
                    <Badge variant={getStatusBadgeVariant(request.status)}>
                      {request.status}
                    </Badge>
                  </TableCell>
                  <TableCell>
                    {new Date(request.submittedAt).toLocaleDateString()}
                  </TableCell>
                  <TableCell>
                    {request.reviewedAt ? (
                      <>
                        {new Date(request.reviewedAt).toLocaleDateString()}
                        <br />
                        <span className="text-sm text-gray-500">
                          by {request.reviewedBy?.name || 'Unknown'}
                        </span>
                        {request.status === RequestStatus.REJECTED && request.rejectionReason && (
                          <div className="text-sm text-red-500 mt-1">
                            Reason: {request.rejectionReason}
                          </div>
                        )}
                      </>
                    ) : (
                      'Pending'
                    )}
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        )}
      </CardContent>
    </Card>
  );
};

export default PendingRequests; 