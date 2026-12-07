
import React, { useState } from 'react';
import { useGetBookRequestsQuery, useSendBookRequestEmailMutation } from '../features/bookRequests/bookRequestsApiSlice';
import { FileText, Search, Download, Clock, Mail, X, Send } from 'lucide-react';
import { toast } from 'react-toastify';
import { format } from 'date-fns';

const BookRequestsDashboard = () => {
  const [searchTerm, setSearchTerm] = useState('');
  const [page, setPage] = useState(1);
  const limit = 10;

  // --- Email dialog state ---
  const [emailTarget, setEmailTarget] = useState(null); // the request row
  const [emailSubject, setEmailSubject] = useState('');
  const [emailBody, setEmailBody] = useState('');
  const [emailLang, setEmailLang] = useState('de');
  const [sendEmail, { isLoading: sending }] = useSendBookRequestEmailMutation();

  const openEmail = (r) => {
    setEmailTarget(r);
    setEmailLang('de');
    setEmailSubject(`Zu deinem Buchwunsch${r.title ? `: ${r.title}` : ''}`);
    setEmailBody('');
  };

  const changeLang = (lang) => {
    // Only swap the subject if it is still the untouched default.
    const t = emailTarget?.title ? `: ${emailTarget.title}` : '';
    const defDe = `Zu deinem Buchwunsch${t}`;
    const defEn = `About your book request${t}`;
    if (emailSubject === defDe || emailSubject === defEn) {
      setEmailSubject(lang === 'de' ? defDe : defEn);
    }
    setEmailLang(lang);
  };

  const submitEmail = async () => {
    if (!emailBody.trim()) { toast.error('Please type a message first'); return; }
    try {
      const res = await sendEmail({
        id: emailTarget.id,
        subject: emailSubject,
        message: emailBody,
        lang: emailLang,
      }).unwrap();
      toast.success(`Email sent to ${res.to}`);
      setEmailTarget(null);
    } catch (err) {
      toast.error(err?.data?.error || 'Could not send the email');
    }
  };

  const { data, isLoading, isFetching, error } = useGetBookRequestsQuery({ page, limit, search: searchTerm });
  const requests = data?.requests || [];
  const total = data?.total || 0;
  const totalPages = Math.ceil(total / limit);

  if (isLoading || isFetching) {
    return (
      <div className="p-6 flex justify-center items-center h-64">
        <Clock className="w-8 h-8 text-purple-600 animate-spin" />
        <span className="ml-2 text-lg">Loading book requests...</span>
      </div>
    );
  }

  if (error) {
    return <div className="p-6 text-center text-red-600">Error loading book requests</div>;
  }

  const exportCSV = () => {
    const headers = ["ID", "Title", "ISBN-13", "ISBN-10", "Requester", "Email", "Status", "Created"];
    const rows = requests.map(r => [
      r.id,
      r.title || '',
      r.isbn13 || '',
      r.isbn10 || '',
      r.requester_name || '',
      r.requester_email || '',
      r.status,
      format(new Date(r.created_at), 'yyyy-MM-dd')
    ].join(','));
    const csv = [headers.join(','), ...rows].join('\n');
    const blob = new Blob([csv], { type: 'text/csv' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `book_requests_${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="p-6 max-w-7xl mx-auto">
      {/* HEADER */}
      <div className="bg-white rounded-xl shadow-sm p-6 mb-6">
        <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
          <div className="flex items-center gap-3">
            <FileText className="w-8 h-8 text-purple-600" />
            <h1 className="text-3xl font-bold text-purple-800">Book Requests</h1>
            <span className="text-sm text-gray-500">({total} total)</span>
          </div>
          <div className="flex items-center gap-2">
            <button onClick={exportCSV} className="p-2 rounded-lg hover:bg-gray-100" title="Export CSV">
              <Download className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* SEARCH */}
        <div className="mt-4 relative">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-gray-400" />
          <input
            type="text"
            placeholder="Search by title or email..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="w-full pl-10 pr-4 py-2 border rounded-lg focus:ring-2 focus:ring-purple-500"
          />
        </div>
      </div>

      {/* TABLE VIEW */}
      <div className="bg-white rounded-xl shadow-lg overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full">
            <thead className="bg-gradient-to-r from-purple-600 to-pink-600 text-white">
              <tr>
                <th className="p-4 text-left">Title</th>
                <th className="p-4 text-left">ISBN-13</th>
                <th className="p-4 text-left">Requester</th>
                <th className="p-4 text-left">Email</th>
                <th className="p-4 text-left">Status</th>
                <th className="p-4 text-left">Created</th>
                <th className="p-4 text-left">Reply</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-200">
              {requests.length === 0 ? (
                <tr>
                  <td colSpan="7" className="p-8 text-center text-gray-500">No requests found</td>
                </tr>
              ) : (
                requests.map(r => (
                  <tr key={r.id} className="hover:bg-purple-50 transition">
                    <td className="p-4">{r.title || '-'}</td>
                    <td className="p-4">{r.isbn13 || '-'}</td>
                    <td className="p-4">{r.requester_name || 'User'}</td>
                    <td className="p-4">{r.requester_email || '-'}</td>
                    <td className="p-4 font-bold">{r.status}</td>
                    <td className="p-4">{format(new Date(r.created_at), 'MMM d, yyyy')}</td>
                    <td className="p-4">
                      <button
                        onClick={() => openEmail(r)}
                        disabled={!r.requester_email}
                        title={r.requester_email ? 'Write an email to this requester' : 'No email address on this request'}
                        className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-purple-600 text-white text-sm font-semibold hover:bg-purple-700 disabled:opacity-40 disabled:cursor-not-allowed"
                      >
                        <Mail className="w-4 h-4" /> Email
                      </button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* PAGINATION */}
      {totalPages > 1 && (
        <div className="flex justify-center items-center gap-4 mt-10">
          <button
            onClick={() => setPage(p => Math.max(1, p - 1))}
            disabled={page === 1}
            className="px-6 py-3 bg-white border-2 border-purple-600 text-purple-600 rounded-xl hover:bg-purple-50 disabled:opacity-50 font-bold"
          >
            Prev
          </button>
          <span className="text-lg font-bold text-purple-800">Page {page} of {totalPages}</span>
          <button
            onClick={() => setPage(p => Math.min(totalPages, p + 1))}
            disabled={page === totalPages}
            className="px-6 py-3 bg-white border-2 border-purple-600 text-purple-600 rounded-xl hover:bg-purple-50 disabled:opacity-50 font-bold"
          >
            Next
          </button>
        </div>
      )}

      {/* EMAIL DIALOG */}
      {emailTarget && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4" onClick={() => !sending && setEmailTarget(null)}>
          <div className="bg-white rounded-2xl shadow-2xl w-full max-w-2xl max-h-[92vh] overflow-y-auto" onClick={(e) => e.stopPropagation()}>
            <div className="flex items-center justify-between p-5 border-b">
              <div>
                <h2 className="text-xl font-bold text-purple-800">Email the requester</h2>
                <p className="text-sm text-gray-500">
                  To: <strong>{emailTarget.requester_name || 'User'}</strong> &lt;{emailTarget.requester_email}&gt;
                  {emailTarget.title ? <> · Request: <em>{emailTarget.title}</em></> : null}
                </p>
              </div>
              <button onClick={() => setEmailTarget(null)} disabled={sending} className="p-2 rounded-lg hover:bg-gray-100"><X className="w-5 h-5" /></button>
            </div>

            <div className="p-5 space-y-4">
              <div className="flex gap-2">
                {['de', 'en'].map(l => (
                  <button
                    key={l}
                    type="button"
                    onClick={() => changeLang(l)}
                    className={`px-4 py-1.5 rounded-full text-sm font-bold border-2 ${emailLang === l ? 'bg-purple-600 border-purple-600 text-white' : 'border-purple-200 text-purple-700 hover:bg-purple-50'}`}
                  >
                    {l === 'de' ? 'Deutsch' : 'English'}
                  </button>
                ))}
                <span className="text-xs text-gray-500 self-center ml-1">Language of the greeting, sign-off and footer</span>
              </div>

              <div>
                <label className="block text-sm font-semibold text-gray-700 mb-1">Subject</label>
                <input
                  value={emailSubject}
                  onChange={(e) => setEmailSubject(e.target.value)}
                  className="w-full px-3 py-2 border rounded-lg focus:ring-2 focus:ring-purple-500"
                />
              </div>

              <div>
                <label className="block text-sm font-semibold text-gray-700 mb-1">Message</label>
                <textarea
                  value={emailBody}
                  onChange={(e) => setEmailBody(e.target.value)}
                  rows={9}
                  autoFocus
                  placeholder={emailLang === 'de'
                    ? 'Schreibe hier deine Nachricht …\n\nLeerzeile = neuer Absatz.'
                    : 'Type your message here …\n\nA blank line starts a new paragraph.'}
                  className="w-full px-3 py-2 border rounded-lg focus:ring-2 focus:ring-purple-500"
                />
                <p className="text-xs text-gray-500 mt-1">
                  The greeting ({emailLang === 'de' ? '„Hallo …“' : '“Hi …”'}) and sign-off are added automatically, and everything is wrapped in the usual EnglischBücher email design.
                </p>
              </div>
            </div>

            <div className="flex justify-end gap-3 p-5 border-t bg-gray-50 rounded-b-2xl">
              <button onClick={() => setEmailTarget(null)} disabled={sending} className="px-5 py-2 rounded-lg border font-semibold hover:bg-white">Cancel</button>
              <button
                onClick={submitEmail}
                disabled={sending || !emailBody.trim()}
                className="inline-flex items-center gap-2 px-5 py-2 rounded-lg bg-purple-600 text-white font-bold hover:bg-purple-700 disabled:opacity-50"
              >
                <Send className="w-4 h-4" /> {sending ? 'Sending…' : 'Send email'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default BookRequestsDashboard;
