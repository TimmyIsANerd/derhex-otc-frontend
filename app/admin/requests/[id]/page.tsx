"use client";

import { useEffect, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import Link from "next/link";
import { adminGetRequest, adminUpdateRequestStatus, adminDeleteRequest, type AssetRequest } from "@/services/admin";
import { useToast } from "@/components/ui/use-toast";
import { FaArrowLeft, FaTrash, FaCheck, FaTimes, FaEdit } from "react-icons/fa";

export default function AdminRequestDetailPage() {
  const params = useParams();
  const router = useRouter();
  const { toast } = useToast();
  const [request, setRequest] = useState<AssetRequest | null>(null);
  const [loading, setLoading] = useState(true);
  const [updating, setUpdating] = useState(false);
  const [showNotesModal, setShowNotesModal] = useState(false);
  const [adminNotes, setAdminNotes] = useState("");

  const requestId = params.id as string;

  const loadRequest = async () => {
    setLoading(true);
    try {
      const res = await adminGetRequest(requestId);
      setRequest(res.data);
      setAdminNotes(res.data.adminNotes || "");
    } catch (error) {
      console.error("Failed to load request:", error);
      toast({
        title: "Error",
        description: "Failed to load request details",
        variant: "destructive",
      });
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (requestId) {
      loadRequest();
    }
  }, [requestId]);

  const handleStatusUpdate = async (newStatus: 'approved' | 'rejected' | 'pending') => {
    if (!request) return;
    
    setUpdating(true);
    try {
      await adminUpdateRequestStatus(request._id, newStatus, adminNotes);
      toast({
        title: "Success",
        description: `Request ${newStatus} successfully`,
      });
      loadRequest(); // Reload the data
      setShowNotesModal(false);
    } catch (error) {
      console.error("Failed to update request:", error);
      toast({
        title: "Error",
        description: "Failed to update request status",
        variant: "destructive",
      });
    } finally {
      setUpdating(false);
    }
  };

  const handleDelete = async () => {
    if (!request) return;
    
    if (!confirm("Are you sure you want to delete this request? This action cannot be undone.")) {
      return;
    }

    setUpdating(true);
    try {
      await adminDeleteRequest(request._id);
      toast({
        title: "Success",
        description: "Request deleted successfully",
      });
      router.push("/admin/requests");
    } catch (error) {
      console.error("Failed to delete request:", error);
      toast({
        title: "Error",
        description: "Failed to delete request",
        variant: "destructive",
      });
    } finally {
      setUpdating(false);
    }
  };

  if (loading) {
    return (
      <div className="space-y-6">
        <div className="text-sm text-gray-400">Loading request details...</div>
      </div>
    );
  }

  if (!request) {
    return (
      <div className="space-y-6">
        <div className="text-sm text-red-400">Request not found</div>
        <Link href="/admin/requests" className="text-purple-400 hover:underline">
          ← Back to requests
        </Link>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-4">
          <Link 
            href="/admin/requests" 
            className="text-gray-400 hover:text-white transition-colors"
          >
            <FaArrowLeft />
          </Link>
          <div>
            <h2 className="font-space-grotesk text-2xl text-white">Asset Request Details</h2>
            <p className="text-gray-400 text-sm">Request ID: {request._id}</p>
          </div>
        </div>
        
        <div className="flex gap-2">
          <button
            onClick={() => setShowNotesModal(true)}
            className="flex items-center gap-2 px-3 py-2 bg-blue-800 text-white rounded hover:bg-blue-700 text-sm"
          >
            <FaEdit /> Update Status
          </button>
          <button
            onClick={handleDelete}
            disabled={updating}
            className="flex items-center gap-2 px-3 py-2 bg-red-800 text-white rounded hover:bg-red-700 text-sm disabled:opacity-50"
          >
            <FaTrash /> Delete
          </button>
        </div>
      </div>

      {/* Status Badge */}
      <div className="flex items-center gap-4">
        <span className={`inline-flex items-center px-3 py-1 rounded-full text-sm font-medium ${
          request.status === 'approved' 
            ? 'bg-green-900/50 text-green-300' 
            : request.status === 'rejected'
            ? 'bg-red-900/50 text-red-300'
            : 'bg-yellow-900/50 text-yellow-300'
        }`}>
          {request.status.toUpperCase()}
        </span>
        <span className="text-gray-400 text-sm">
          Created: {new Date(request.createdAt).toLocaleString()}
        </span>
      </div>

      {/* Request Details */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="bg-gray-900/50 rounded-lg p-6 border border-gray-800">
          <h3 className="font-space-grotesk text-lg text-white mb-4">Asset Information</h3>
          <div className="space-y-4">
            <div>
              <label className="block text-gray-400 text-sm mb-1">Asset Name</label>
              <div className="text-white font-medium">{request.assetName}</div>
            </div>
            
            {request.description && (
              <div>
                <label className="block text-gray-400 text-sm mb-1">Description</label>
                <div className="text-gray-300 text-sm">{request.description}</div>
              </div>
            )}
            
            {request.approxFDV && (
              <div>
                <label className="block text-gray-400 text-sm mb-1">Approximate FDV</label>
                <div className="text-white">{request.approxFDV}</div>
              </div>
            )}
          </div>
        </div>

        <div className="bg-gray-900/50 rounded-lg p-6 border border-gray-800">
          <h3 className="font-space-grotesk text-lg text-white mb-4">Contact Information</h3>
          <div className="space-y-4">
            <div>
              <label className="block text-gray-400 text-sm mb-1">Creator Address</label>
              <div className="text-white font-mono text-sm">{request.creator}</div>
            </div>
            
            <div>
              <label className="block text-gray-400 text-sm mb-1">Contact Method</label>
              <div className="text-white">{request.contactMethod}</div>
            </div>
            
            <div>
              <label className="block text-gray-400 text-sm mb-1">Contact Info</label>
              <div className="text-white">{request.contactInfo}</div>
            </div>
          </div>
        </div>
      </div>

      {/* Admin Review Section */}
      {(request.reviewedBy || request.adminNotes) && (
        <div className="bg-gray-900/50 rounded-lg p-6 border border-gray-800">
          <h3 className="font-space-grotesk text-lg text-white mb-4">Admin Review</h3>
          <div className="space-y-4">
            {request.reviewedBy && (
              <div>
                <label className="block text-gray-400 text-sm mb-1">Reviewed By</label>
                <div className="text-white text-sm">{request.reviewedBy}</div>
              </div>
            )}
            
            {request.reviewedAt && (
              <div>
                <label className="block text-gray-400 text-sm mb-1">Reviewed At</label>
                <div className="text-white text-sm">{new Date(request.reviewedAt).toLocaleString()}</div>
              </div>
            )}
            
            {request.adminNotes && (
              <div>
                <label className="block text-gray-400 text-sm mb-1">Admin Notes</label>
                <div className="text-gray-300 text-sm bg-gray-800/50 p-3 rounded">{request.adminNotes}</div>
              </div>
            )}
          </div>
        </div>
      )}

      {/* Status Update Modal */}
      {showNotesModal && (
        <div className="fixed inset-0 bg-black/50 backdrop-blur-sm flex items-center justify-center p-4 z-50">
          <div className="bg-gray-900 border border-gray-800 rounded-lg p-6 w-full max-w-md">
            <h3 className="font-space-grotesk text-lg text-white mb-4">Update Request Status</h3>
            
            <div className="space-y-4">
              <div>
                <label className="block text-gray-400 text-sm mb-2">Admin Notes</label>
                <textarea
                  value={adminNotes}
                  onChange={(e) => setAdminNotes(e.target.value)}
                  rows={4}
                  className="w-full px-3 py-2 bg-gray-800 border border-gray-700 rounded text-white text-sm"
                  placeholder="Add notes about this decision..."
                />
              </div>
              
              <div className="flex gap-2">
                <button
                  onClick={() => handleStatusUpdate('approved')}
                  disabled={updating}
                  className="flex-1 flex items-center justify-center gap-2 px-4 py-2 bg-green-800 text-white rounded hover:bg-green-700 disabled:opacity-50"
                >
                  <FaCheck /> Approve
                </button>
                <button
                  onClick={() => handleStatusUpdate('rejected')}
                  disabled={updating}
                  className="flex-1 flex items-center justify-center gap-2 px-4 py-2 bg-red-800 text-white rounded hover:bg-red-700 disabled:opacity-50"
                >
                  <FaTimes /> Reject
                </button>
                <button
                  onClick={() => handleStatusUpdate('pending')}
                  disabled={updating}
                  className="flex-1 flex items-center justify-center gap-2 px-4 py-2 bg-yellow-800 text-white rounded hover:bg-yellow-700 disabled:opacity-50"
                >
                  Reset
                </button>
              </div>
              
              <button
                onClick={() => setShowNotesModal(false)}
                className="w-full px-4 py-2 bg-gray-800 text-gray-300 rounded hover:bg-gray-700"
              >
                Cancel
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}