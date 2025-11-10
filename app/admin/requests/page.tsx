"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { adminListRequests, adminUpdateRequestStatus, type AssetRequest } from "@/services/admin";
import { useToast } from "@/components/ui/use-toast";

export default function AdminRequestsPage() {
  const [tab, setTab] = useState<'pending'|'approved'|'rejected'>('pending');
  const [data, setData] = useState<AssetRequest[]>([]);
  const [loading, setLoading] = useState(true);
  const [pagination, setPagination] = useState({ page: 1, limit: 10, total: 0 });
  const { toast } = useToast();

  const loadRequests = async () => {
    setLoading(true);
    try {
      const res = await adminListRequests({ 
        status: tab, 
        page: pagination.page, 
        limit: pagination.limit 
      });
      setData(res.data);
      setPagination(res.pagination);
    } catch (error) {
      console.error("Failed to load requests:", error);
      toast({
        title: "Error",
        description: "Failed to load asset requests",
        variant: "destructive",
      });
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadRequests();
  }, [tab, pagination.page]);

  const handleStatusUpdate = async (requestId: string, newStatus: 'approved' | 'rejected') => {
    try {
      await adminUpdateRequestStatus(requestId, newStatus);
      toast({
        title: "Success",
        description: `Request ${newStatus} successfully`,
      });
      loadRequests(); // Reload the data
    } catch (error) {
      console.error("Failed to update request:", error);
      toast({
        title: "Error",
        description: "Failed to update request status",
        variant: "destructive",
      });
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h2 className="font-space-grotesk text-2xl text-white">Asset Requests</h2>
        <div className="text-sm text-gray-400">
          Total: {pagination.total} requests
        </div>
      </div>

      <div className="flex gap-2">
        {(['pending','approved','rejected'] as const).map((t) => (
          <button 
            key={t} 
            onClick={() => {
              setTab(t);
              setPagination(prev => ({ ...prev, page: 1 }));
            }} 
            className={`rounded px-3 py-1.5 text-sm capitalize ${
              tab === t 
                ? 'bg-purple-600 text-white' 
                : 'bg-gray-800 text-gray-300 hover:bg-gray-700'
            }`}
          >
            {t}
          </button>
        ))}
      </div>

      {loading ? (
        <div className="text-sm text-gray-400">Loading…</div>
      ) : (
        <div className="overflow-hidden rounded-lg border border-gray-800">
          <table className="w-full text-left text-sm">
            <thead className="bg-gray-900 text-gray-300">
              <tr>
                <th className="px-3 py-2">Asset Name</th>
                <th className="px-3 py-2">Creator</th>
                <th className="px-3 py-2">Contact Method</th>
                <th className="px-3 py-2">Approx FDV</th>
                <th className="px-3 py-2">Status</th>
                <th className="px-3 py-2">Created</th>
                <th className="px-3 py-2">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-800/80">
              {data.length === 0 && (
                <tr><td colSpan={7} className="px-3 py-6 text-center text-gray-500">No requests</td></tr>
              )}
              {data.map((r) => (
                <tr key={r._id} className="hover:bg-gray-900/60">
                  <td className="px-3 py-2 text-white font-medium">
                    {r.assetName}
                    {r.description && (
                      <div className="text-xs text-gray-400 mt-1 truncate max-w-xs">
                        {r.description}
                      </div>
                    )}
                  </td>
                  <td className="px-3 py-2 text-gray-300">
                    <div className="font-mono text-xs">
                      {r.creator.slice(0, 6)}...{r.creator.slice(-4)}
                    </div>
                  </td>
                  <td className="px-3 py-2 text-gray-300">
                    <div className="text-xs">
                      <div>{r.contactMethod}</div>
                      <div className="text-gray-500 truncate max-w-xs">{r.contactInfo}</div>
                    </div>
                  </td>
                  <td className="px-3 py-2 text-gray-300">
                    {r.approxFDV || '-'}
                  </td>
                  <td className="px-3 py-2">
                    <span className={`inline-flex items-center px-2 py-1 rounded-full text-xs font-medium ${
                      r.status === 'approved' 
                        ? 'bg-green-900/50 text-green-300' 
                        : r.status === 'rejected'
                        ? 'bg-red-900/50 text-red-300'
                        : 'bg-yellow-900/50 text-yellow-300'
                    }`}>
                      {r.status}
                    </span>
                  </td>
                  <td className="px-3 py-2 text-gray-400 text-xs">
                    {new Date(r.createdAt).toLocaleDateString()}
                  </td>
                  <td className="px-3 py-2">
                    <div className="flex gap-1">
                      <Link 
                        className="rounded bg-gray-800 px-2 py-1 text-xs text-gray-200 hover:bg-gray-700" 
                        href={`/admin/requests/${r._id}`}
                      >
                        View
                      </Link>
                      {r.status === 'pending' && (
                        <>
                          <button
                            onClick={() => handleStatusUpdate(r._id, 'approved')}
                            className="rounded bg-green-800 px-2 py-1 text-xs text-white hover:bg-green-700"
                          >
                            Approve
                          </button>
                          <button
                            onClick={() => handleStatusUpdate(r._id, 'rejected')}
                            className="rounded bg-red-800 px-2 py-1 text-xs text-white hover:bg-red-700"
                          >
                            Reject
                          </button>
                        </>
                      )}
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {/* Pagination */}
      {pagination.total > pagination.limit && (
        <div className="flex items-center justify-between">
          <div className="text-sm text-gray-400">
            Showing {((pagination.page - 1) * pagination.limit) + 1} to {Math.min(pagination.page * pagination.limit, pagination.total)} of {pagination.total} results
          </div>
          <div className="flex gap-2">
            <button
              onClick={() => setPagination(prev => ({ ...prev, page: prev.page - 1 }))}
              disabled={pagination.page <= 1}
              className="rounded bg-gray-800 px-3 py-1 text-sm text-gray-200 hover:bg-gray-700 disabled:opacity-50 disabled:cursor-not-allowed"
            >
              Previous
            </button>
            <button
              onClick={() => setPagination(prev => ({ ...prev, page: prev.page + 1 }))}
              disabled={pagination.page >= Math.ceil(pagination.total / pagination.limit)}
              className="rounded bg-gray-800 px-3 py-1 text-sm text-gray-200 hover:bg-gray-700 disabled:opacity-50 disabled:cursor-not-allowed"
            >
              Next
            </button>
          </div>
        </div>
      )}
    </div>
  );
}