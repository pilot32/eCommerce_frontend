import { useCallback, useEffect, useState } from 'react';
import { adminApi } from '../services/adminApi';
import { useToast } from '../context/ToastContext';
import { formatDate } from '../utils/format';

const INQUIRY_STATUSES = ['all', 'OPEN', 'IN_PROGRESS', 'RESOLVED'];

const formatStatus = (status) =>
  String(status || '')
    .toLowerCase()
    .split('_')
    .map((part) => part.charAt(0).toUpperCase() + part.slice(1))
    .join(' ');

export default function Inquiries() {
  const { addToast } = useToast();
  const [activeTab, setActiveTab] = useState('inquiries');

  // Inquiries state
  const [inquiries, setInquiries] = useState([]);
  const [inqPagination, setInqPagination] = useState(null);
  const [inqStatus, setInqStatus] = useState('all');
  const [inqSearch, setInqSearch] = useState('');
  const [appliedInqSearch, setAppliedInqSearch] = useState('');
  const [inqPage, setInqPage] = useState(1);
  const [inqLoading, setInqLoading] = useState(true);
  const [selectedInquiry, setSelectedInquiry] = useState(null);
  const [inqForm, setInqForm] = useState({ status: 'OPEN', adminNote: '' });
  const [savingInquiry, setSavingInquiry] = useState(false);

  // Newsletter subscribers state
  const [subscribers, setSubscribers] = useState([]);
  const [subSummary, setSubSummary] = useState({ activeCount: 0 });
  const [subPagination, setSubPagination] = useState(null);
  const [subStatus, setSubStatus] = useState('SUBSCRIBED');
  const [subSearch, setSubSearch] = useState('');
  const [appliedSubSearch, setAppliedSubSearch] = useState('');
  const [subPage, setSubPage] = useState(1);
  const [subLoading, setSubLoading] = useState(false);

  const fetchInquiries = useCallback(async () => {
    setInqLoading(true);
    try {
      const res = await adminApi.getInquiries({
        status: inqStatus,
        search: appliedInqSearch || undefined,
        page: inqPage,
        limit: 20,
      });
      const data = res.data?.data || res.data || {};
      setInquiries(Array.isArray(data.inquiries) ? data.inquiries : []);
      setInqPagination(data.pagination || null);
    } catch (err) {
      addToast(err.response?.data?.message || 'Failed to load inquiries', 'error');
    } finally {
      setInqLoading(false);
    }
  }, [inqStatus, appliedInqSearch, inqPage, addToast]);

  const fetchSubscribers = useCallback(async () => {
    setSubLoading(true);
    try {
      const res = await adminApi.getNewsletterSubscribers({
        status: subStatus,
        search: appliedSubSearch || undefined,
        page: subPage,
        limit: 25,
      });
      const data = res.data?.data || res.data || {};
      setSubscribers(Array.isArray(data.subscribers) ? data.subscribers : []);
      setSubSummary(data.summary || { activeCount: 0 });
      setSubPagination(data.pagination || null);
    } catch (err) {
      addToast(err.response?.data?.message || 'Failed to load subscribers', 'error');
    } finally {
      setSubLoading(false);
    }
  }, [subStatus, appliedSubSearch, subPage, addToast]);

  useEffect(() => {
    if (activeTab === 'inquiries') {
      fetchInquiries();
    } else {
      fetchSubscribers();
    }
  }, [activeTab, fetchInquiries, fetchSubscribers]);

  const openInquiryModal = (inquiry) => {
    setSelectedInquiry(inquiry);
    setInqForm({
      status: inquiry.status || 'OPEN',
      adminNote: inquiry.adminNote || '',
    });
  };

  const handleSaveInquiry = async (e) => {
    e.preventDefault();
    if (!selectedInquiry) return;
    setSavingInquiry(true);
    try {
      await adminApi.updateInquiryStatus(selectedInquiry._id, {
        status: inqForm.status,
        adminNote: inqForm.adminNote.trim(),
      });
      addToast('Inquiry updated', 'success');
      setSelectedInquiry(null);
      await fetchInquiries();
    } catch (err) {
      addToast(err.response?.data?.message || 'Update failed', 'error');
    } finally {
      setSavingInquiry(false);
    }
  };

  return (
    <div>
      <div className="mb-6 flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Support &amp; Newsletter</h1>
          <p className="mt-1 text-sm text-gray-500">
            Manage storefront contact messages and email subscribers.
          </p>
        </div>

        <div className="flex gap-2">
          <button
            type="button"
            onClick={() => setActiveTab('inquiries')}
            className={`rounded-lg px-4 py-2 text-sm font-medium ${
              activeTab === 'inquiries'
                ? 'bg-blue-600 text-white'
                : 'bg-gray-200 text-gray-700 hover:bg-gray-300'
            }`}
          >
            Contact Inquiries
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('newsletter')}
            className={`rounded-lg px-4 py-2 text-sm font-medium ${
              activeTab === 'newsletter'
                ? 'bg-blue-600 text-white'
                : 'bg-gray-200 text-gray-700 hover:bg-gray-300'
            }`}
          >
            Newsletter Subscribers
          </button>
        </div>
      </div>

      {activeTab === 'inquiries' ? (
        <>
          <div className="mb-6 flex flex-wrap items-center justify-between gap-4 rounded-lg bg-white p-4 shadow">
            <div className="flex flex-wrap gap-2">
              {INQUIRY_STATUSES.map((status) => (
                <button
                  key={status}
                  type="button"
                  onClick={() => {
                    setInqPage(1);
                    setInqStatus(status);
                  }}
                  className={`rounded-lg px-3 py-1.5 text-xs font-medium ${
                    inqStatus === status
                      ? 'bg-blue-600 text-white'
                      : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
                  }`}
                >
                  {status === 'all' ? 'All' : formatStatus(status)}
                </button>
              ))}
            </div>

            <form
              onSubmit={(e) => {
                e.preventDefault();
                setInqPage(1);
                setAppliedInqSearch(inqSearch.trim());
              }}
              className="flex gap-2"
            >
              <input
                type="text"
                value={inqSearch}
                onChange={(e) => setInqSearch(e.target.value)}
                placeholder="Name, email, subject..."
                className="rounded-lg border border-gray-300 px-3 py-2 text-sm"
              />
              <button type="submit" className="rounded-lg bg-blue-600 px-4 py-2 text-sm text-white">
                Search
              </button>
            </form>
          </div>

          {inqLoading ? (
            <p className="text-gray-500">Loading inquiries...</p>
          ) : (
            <div className="overflow-hidden rounded-lg bg-white shadow">
              <div className="overflow-x-auto">
                <table className="min-w-full">
                  <thead className="bg-gray-50">
                    <tr>
                      <th className="px-6 py-3 text-left text-xs font-medium uppercase text-gray-500">Sender</th>
                      <th className="px-6 py-3 text-left text-xs font-medium uppercase text-gray-500">Subject &amp; Message</th>
                      <th className="px-6 py-3 text-left text-xs font-medium uppercase text-gray-500">Status</th>
                      <th className="px-6 py-3 text-left text-xs font-medium uppercase text-gray-500">Received</th>
                      <th className="px-6 py-3 text-right text-xs font-medium uppercase text-gray-500">Action</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-200">
                    {inquiries.length === 0 ? (
                      <tr>
                        <td colSpan="5" className="py-8 text-center text-gray-500">
                          No inquiries found.
                        </td>
                      </tr>
                    ) : (
                      inquiries.map((inq) => (
                        <tr key={inq._id} className="hover:bg-gray-50">
                          <td className="px-6 py-4 text-sm">
                            <p className="font-medium text-gray-900">{inq.name}</p>
                            <p className="text-xs text-gray-500">{inq.email}</p>
                          </td>
                          <td className="px-6 py-4 text-sm text-gray-700 max-w-md">
                            <p className="font-medium text-gray-900">{inq.subject}</p>
                            <p className="mt-1 line-clamp-2 text-xs text-gray-600">{inq.message}</p>
                          </td>
                          <td className="px-6 py-4">
                            <span
                              className={`rounded-full px-2.5 py-1 text-xs font-medium ${
                                inq.status === 'RESOLVED'
                                  ? 'bg-green-100 text-green-700'
                                  : inq.status === 'IN_PROGRESS'
                                    ? 'bg-blue-100 text-blue-700'
                                    : 'bg-amber-100 text-amber-800'
                              }`}
                            >
                              {formatStatus(inq.status)}
                            </span>
                          </td>
                          <td className="px-6 py-4 text-xs text-gray-500">{formatDate(inq.createdAt)}</td>
                          <td className="px-6 py-4 text-right">
                            <button
                              type="button"
                              onClick={() => openInquiryModal(inq)}
                              className="text-sm font-medium text-blue-600 hover:text-blue-800"
                            >
                              Update
                            </button>
                          </td>
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {inqPagination && inqPagination.totalPages > 1 && (
            <div className="mt-4 flex items-center justify-between text-sm text-gray-600">
              <span>Page {inqPagination.currentPage} of {inqPagination.totalPages}</span>
              <div className="flex gap-2">
                <button
                  type="button"
                  disabled={!inqPagination.hasPrevPage}
                  onClick={() => setInqPage((p) => Math.max(1, p - 1))}
                  className="rounded-lg border border-gray-300 bg-white px-3 py-1.5 disabled:opacity-50"
                >
                  Previous
                </button>
                <button
                  type="button"
                  disabled={!inqPagination.hasNextPage}
                  onClick={() => setInqPage((p) => p + 1)}
                  className="rounded-lg border border-gray-300 bg-white px-3 py-1.5 disabled:opacity-50"
                >
                  Next
                </button>
              </div>
            </div>
          )}
        </>
      ) : (
        <>
          <div className="mb-6 flex flex-wrap items-center justify-between gap-4 rounded-lg bg-white p-4 shadow">
            <div className="flex flex-wrap items-center gap-3">
              {['all', 'SUBSCRIBED', 'UNSUBSCRIBED'].map((status) => (
                <button
                  key={status}
                  type="button"
                  onClick={() => {
                    setSubPage(1);
                    setSubStatus(status);
                  }}
                  className={`rounded-lg px-3 py-1.5 text-xs font-medium ${
                    subStatus === status
                      ? 'bg-blue-600 text-white'
                      : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
                  }`}
                >
                  {status === 'all' ? 'All' : formatStatus(status)}
                </button>
              ))}
              <span className="text-xs text-gray-500">
                Active subscribers: <strong>{subSummary.activeCount || 0}</strong>
              </span>
            </div>

            <form
              onSubmit={(e) => {
                e.preventDefault();
                setSubPage(1);
                setAppliedSubSearch(subSearch.trim());
              }}
              className="flex gap-2"
            >
              <input
                type="text"
                value={subSearch}
                onChange={(e) => setSubSearch(e.target.value)}
                placeholder="Search email..."
                className="rounded-lg border border-gray-300 px-3 py-2 text-sm"
              />
              <button type="submit" className="rounded-lg bg-blue-600 px-4 py-2 text-sm text-white">
                Search
              </button>
            </form>
          </div>

          {subLoading ? (
            <p className="text-gray-500">Loading subscribers...</p>
          ) : (
            <div className="overflow-hidden rounded-lg bg-white shadow">
              <table className="min-w-full">
                <thead className="bg-gray-50">
                  <tr>
                    <th className="px-6 py-3 text-left text-xs font-medium uppercase text-gray-500">Email</th>
                    <th className="px-6 py-3 text-left text-xs font-medium uppercase text-gray-500">Source</th>
                    <th className="px-6 py-3 text-left text-xs font-medium uppercase text-gray-500">Status</th>
                    <th className="px-6 py-3 text-left text-xs font-medium uppercase text-gray-500">Subscribed</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-200">
                  {subscribers.length === 0 ? (
                    <tr>
                      <td colSpan="4" className="py-8 text-center text-gray-500">
                        No subscribers found.
                      </td>
                    </tr>
                  ) : (
                    subscribers.map((sub) => (
                      <tr key={sub._id} className="hover:bg-gray-50">
                        <td className="px-6 py-4 text-sm font-medium text-gray-900">{sub.email}</td>
                        <td className="px-6 py-4 text-sm text-gray-600">{sub.source || 'footer'}</td>
                        <td className="px-6 py-4">
                          <span
                            className={`rounded-full px-2.5 py-1 text-xs font-medium ${
                              sub.status === 'SUBSCRIBED'
                                ? 'bg-green-100 text-green-700'
                                : 'bg-gray-100 text-gray-600'
                            }`}
                          >
                            {formatStatus(sub.status)}
                          </span>
                        </td>
                        <td className="px-6 py-4 text-xs text-gray-500">
                          {formatDate(sub.subscribedAt || sub.createdAt)}
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          )}

          {subPagination && subPagination.totalPages > 1 && (
            <div className="mt-4 flex items-center justify-between text-sm text-gray-600">
              <span>Page {subPagination.currentPage} of {subPagination.totalPages}</span>
              <div className="flex gap-2">
                <button
                  type="button"
                  disabled={!subPagination.hasPrevPage}
                  onClick={() => setSubPage((p) => Math.max(1, p - 1))}
                  className="rounded-lg border border-gray-300 bg-white px-3 py-1.5 disabled:opacity-50"
                >
                  Previous
                </button>
                <button
                  type="button"
                  disabled={!subPagination.hasNextPage}
                  onClick={() => setSubPage((p) => p + 1)}
                  className="rounded-lg border border-gray-300 bg-white px-3 py-1.5 disabled:opacity-50"
                >
                  Next
                </button>
              </div>
            </div>
          )}
        </>
      )}

      {selectedInquiry && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
          <div className="w-full max-w-lg rounded-xl bg-white p-6 shadow-xl">
            <div className="mb-4 flex items-center justify-between">
              <h2 className="text-lg font-bold text-gray-900">{selectedInquiry.subject}</h2>
              <button
                type="button"
                onClick={() => setSelectedInquiry(null)}
                className="rounded-md bg-gray-100 px-3 py-1 text-sm text-gray-600"
              >
                Close
              </button>
            </div>
            <div className="mb-4 rounded-lg bg-gray-50 p-3 text-sm text-gray-700">
              <p className="font-medium text-gray-900">
                {selectedInquiry.name} ({selectedInquiry.email})
              </p>
              <p className="mt-2 whitespace-pre-wrap">{selectedInquiry.message}</p>
            </div>
            <form onSubmit={handleSaveInquiry} className="space-y-4">
              <div>
                <label className="mb-1 block text-sm font-medium text-gray-700">Status</label>
                <select
                  value={inqForm.status}
                  onChange={(e) => setInqForm((prev) => ({ ...prev, status: e.target.value }))}
                  className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm"
                >
                  <option value="OPEN">Open</option>
                  <option value="IN_PROGRESS">In Progress</option>
                  <option value="RESOLVED">Resolved</option>
                </select>
              </div>
              <div>
                <label className="mb-1 block text-sm font-medium text-gray-700">Internal Note</label>
                <textarea
                  rows={3}
                  value={inqForm.adminNote}
                  onChange={(e) => setInqForm((prev) => ({ ...prev, adminNote: e.target.value }))}
                  placeholder="Response sent or follow-up notes..."
                  className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm"
                />
              </div>
              <div className="flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setSelectedInquiry(null)}
                  className="rounded-lg bg-gray-200 px-4 py-2 text-sm text-gray-700"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={savingInquiry}
                  className="rounded-lg bg-blue-600 px-4 py-2 text-sm text-white hover:bg-blue-700 disabled:opacity-50"
                >
                  {savingInquiry ? 'Saving...' : 'Save'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
