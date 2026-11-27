import { useState, useEffect, useMemo, useCallback } from 'react';
import api from '../utils/api';
import { API } from '../utils/api';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '../components/ui/dialog';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '../components/ui/table';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '../components/ui/select';
import { Button } from '../components/ui/button';
import { Star, Play, UserPlus, Trash2, AlertTriangle, ClipboardList, Download } from 'lucide-react';
import { format } from 'date-fns';
import { toast } from 'sonner';
import { roleLabel, useOfficerRoles } from '../utils/officerRoles';
import VideoWatermark from '../components/VideoWatermark';
import ManualAnswers from '../components/ManualAnswers';
import { PageTitle } from '../components/PageHeader';
import { MessageSquare as PgIcon } from 'lucide-react';

// Assign / Reassign EO / Officer: the Super Admin, or an admin the Super Admin gave "Assign EO / Officer".
const canAssignOfficer = () => {
  try {
    const user = JSON.parse(localStorage.getItem('user') || 'null');
    return user?.role === 'superadmin' || (Array.isArray(user?.permissions) && user.permissions.includes('feedback_assign'));
  } catch {
    return false;
  }
};


const FeedbackMonitoring = () => {
  const canAssign = canAssignOfficer();
  // Deleting a feedback (record, video and WhatsApp logs) is for the Super Admin only.
  const canDelete = (() => {
    try {
      return JSON.parse(localStorage.getItem('user') || 'null')?.role === 'superadmin';
    } catch {
      return false;
    }
  })();
  const showActions = canAssign || canDelete;
  const [deletingId, setDeletingId] = useState(null);
  const [confirmDelete, setConfirmDelete] = useState(null);
  const { roles } = useOfficerRoles();
  const [feedback, setFeedback] = useState([]);
  const [temples, setTemples] = useState([]);
  const [officers, setOfficers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [selectedFeedback, setSelectedFeedback] = useState(null);
  const [assigningFeedback, setAssigningFeedback] = useState(null);
  const [selectedOfficer, setSelectedOfficer] = useState('');
  const [videoPlaying, setVideoPlaying] = useState(false);
  const [filterStatus, setFilterStatus] = useState('all');

  const videoPath = (selectedFeedback?.video_url || selectedFeedback?.video_path || '').replace(/^\/+/, '');
  const encodedVideoPath = videoPath ? videoPath.split('/').map(encodeURIComponent).join('/') : '';
  const videoSrc = encodedVideoPath ? `${API}/files/${encodedVideoPath}` : null;

  useEffect(() => {
    setVideoPlaying(false);
  }, [selectedFeedback]);
  const [filterTemple, setFilterTemple] = useState('all');
  const [filterCategory, setFilterCategory] = useState('all');
  const [currentPage, setCurrentPage] = useState(1);
  const [rowsPerPage] = useState(5);

  useEffect(() => {
    let active = true;

    const loadLookups = async () => {
      try {
        const [templesResponse, officersResponse] = await Promise.all([
          api.get('/temples'),
          api.get('/officers'),
        ]);

        if (!active) {
          return;
        }

        setTemples(templesResponse.data);
        setOfficers(officersResponse.data);
      } catch (error) {
        console.error('Failed to load lookup data', error);
      }
    };

    loadLookups();
    return () => {
      active = false;
    };
  }, []);

  const fetchFeedback = useCallback(async () => {
    setLoading(true);
    try {
      const params = {};
      if (filterStatus !== 'all') params.status = filterStatus;
      if (filterTemple !== 'all') params.temple_id = filterTemple;

      const response = await api.get('/feedback', { params, cacheTtlMs: 5000 });
      setFeedback(response.data);
    } catch (error) {
      toast.error('Failed to fetch feedback');
    } finally {
      setLoading(false);
    }
  }, [filterStatus, filterTemple]);

  useEffect(() => {
    setCurrentPage(1);
  }, [filterStatus, filterTemple]);

  useEffect(() => {
    fetchFeedback();
  }, [fetchFeedback]);

  const getStatusBadge = (status) => {
    const styles = {
      Pending: 'bg-[#FFF4E5] text-[#DD6B20] border border-[#DD6B20]/20',
      'In Progress': 'bg-[#E6F4FF] text-[#2B6CB0] border border-[#2B6CB0]/20',
      Resolved: 'bg-[#E6F4EA] text-[#1E7E34] border border-[#1E7E34]/20',
      Rejected: 'bg-[#FDE8E8] text-[#C53030] border border-[#C53030]/20',
    };
    return (
      <span className={`inline-block whitespace-nowrap px-3 py-1 rounded-full text-xs font-medium ${styles[status] || ''}`}>
        {status}
      </span>
    );
  };

  const categoryOptions = useMemo(
    () => [...new Set(feedback.map((f) => f.category || 'General'))].sort(),
    [feedback]
  );
  const shownFeedback = useMemo(
    () => (filterCategory === 'all' ? feedback : feedback.filter((f) => (f.category || 'General') === filterCategory)),
    [feedback, filterCategory]
  );
  useEffect(() => { setCurrentPage(1); }, [filterCategory]);
  const totalPages = useMemo(() => Math.max(1, Math.ceil(shownFeedback.length / rowsPerPage)), [shownFeedback.length, rowsPerPage]);
  const pagedFeedback = useMemo(
    () => shownFeedback.slice((currentPage - 1) * rowsPerPage, currentPage * rowsPerPage),
    [shownFeedback, currentPage, rowsPerPage]
  );

  const handlePageChange = (newPage) => {
    if (newPage < 1 || newPage > totalPages) return;
    setCurrentPage(newPage);
  };

  const renderStars = (rating) => {
    return (
      <div className="flex gap-0.5">
        {[1, 2, 3, 4, 5].map((star) => (
          <Star
            key={star}
            size={16}
            className={star <= rating ? 'fill-[#F4C430] text-[#F4C430]' : 'text-gray-300'}
          />
        ))}
      </div>
    );
  };

  // Step 1: open the confirmation window. Step 2 (confirmDeleteFeedback) deletes.
  const handleDeleteFeedback = (item) => setConfirmDelete(item);

  const confirmDeleteFeedback = async () => {
    const item = confirmDelete;
    if (!item) return;
    setDeletingId(item.id);
    try {
      await api.delete(`/feedback/${item.id}`);
      toast.success(`Feedback ${item.complaint_id} deleted`);
      setConfirmDelete(null);
      fetchFeedback();
    } catch (error) {
      toast.error(error.response?.data?.detail || 'Failed to delete feedback');
    } finally {
      setDeletingId(null);
    }
  };

  const handleAssignOfficer = async () => {
    if (!selectedOfficer) {
      toast.error('Please select an officer');
      return;
    }

    try {
      await api.put(`/feedback/${assigningFeedback.id}/assign`, {
        officer_id: selectedOfficer
      });
      toast.success('Officer assigned successfully');
      setAssigningFeedback(null);
      setSelectedOfficer('');
      fetchFeedback();
    } catch (error) {
      toast.error(error.response?.data?.detail || 'Failed to assign officer');
    }
  };

  if (loading) {
    return <div className="text-center py-8">Loading...</div>;
  }

  return (
    <div className="space-y-6 feedback-page">
      <PageTitle section="Feedback" icon={PgIcon} title="Feedback Monitoring" subtitle="View and monitor all temple feedback" />

      {/* Filters */}
      <div className="flex flex-wrap gap-4 bg-white p-4 rounded-xl">
        <div className="w-48">
          <Select value={filterStatus} onValueChange={setFilterStatus}>
            <SelectTrigger data-testid="status-filter">
              <SelectValue placeholder="Filter by status" />
            </SelectTrigger>
            <SelectContent className="bg-white">
              <SelectItem value="all">All Status</SelectItem>
              <SelectItem value="Pending">Pending</SelectItem>
              <SelectItem value="In Progress">In Progress</SelectItem>
              <SelectItem value="Resolved">Resolved</SelectItem>
              <SelectItem value="Rejected">Rejected</SelectItem>
            </SelectContent>
          </Select>
        </div>

        <div className="w-64">
          <Select value={filterTemple} onValueChange={setFilterTemple}>
            <SelectTrigger data-testid="temple-filter">
              <SelectValue placeholder="Filter by temple" />
            </SelectTrigger>
            <SelectContent className="bg-white">
              <SelectItem value="all">All Temples</SelectItem>
              {temples.map((temple) => (
                <SelectItem key={temple.id} value={temple.id}>
                  {temple.name}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>

        <div className="w-56">
          <Select value={filterCategory} onValueChange={setFilterCategory}>
            <SelectTrigger data-testid="category-filter">
              <SelectValue placeholder="Filter by category" />
            </SelectTrigger>
            <SelectContent className="bg-white">
              <SelectItem value="all">All Categories</SelectItem>
              {categoryOptions.map((c) => (
                <SelectItem key={c} value={c}>{c}</SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
      </div>

      {/* Feedback Table */}
      <div className="bg-white rounded-2xl shadow-sm overflow-hidden">
        <div className="overflow-x-auto">
        <Table>
          <TableHeader>
            <TableRow className="bg-[#FDFBF7] hover:bg-[#FDFBF7]">
              <TableHead className="text-[#721C24] font-semibold uppercase text-xs tracking-wider">
                ID
              </TableHead>
              <TableHead className="text-[#721C24] font-semibold uppercase text-xs tracking-wider">
                Temple
              </TableHead>
              <TableHead className="text-[#721C24] font-semibold uppercase text-xs tracking-wider">
                Devotee Name
              </TableHead>
              <TableHead className="text-[#721C24] font-semibold uppercase text-xs tracking-wider">
                Service
              </TableHead>
              <TableHead className="text-[#721C24] font-semibold uppercase text-xs tracking-wider">
                Rating
              </TableHead>
              <TableHead className="text-[#721C24] font-semibold uppercase text-xs tracking-wider">
                Status
              </TableHead>
              <TableHead className="text-[#721C24] font-semibold uppercase text-xs tracking-wider">
                Date
              </TableHead>
              <TableHead className="text-[#721C24] font-semibold uppercase text-xs tracking-wider">
                Assigned To
              </TableHead>
              <TableHead className="text-[#721C24] font-semibold uppercase text-xs tracking-wider text-center">
                Video
              </TableHead>
              {showActions && (
              <TableHead className="text-[#721C24] font-semibold uppercase text-xs tracking-wider text-center">
                Action
              </TableHead>
              )}
            </TableRow>
          </TableHeader>
          <TableBody>
            {pagedFeedback.map((item) => (
              <TableRow
                key={item.id}
                data-testid={`feedback-row-${item.id}`}
                className="hover:bg-[#FFF9E6] transition-colors"
              >
                <TableCell className="font-medium">{item.complaint_id}</TableCell>
                <TableCell className="text-[#4A5568]">{item.temple_name}</TableCell>
                <TableCell>
                  <div>
                    <div className="font-medium">{item.user_name}</div>
                    <div className="text-xs text-[#4A5568]">{item.user_mobile}</div>
                  </div>
                </TableCell>
                <TableCell className="text-[#4A5568]">
                  <span className="block">{item.service}</span>
                  <span className="inline-block whitespace-nowrap mt-0.5 rounded-full bg-[#FDF2E9] px-2 py-0.5 text-[11px] font-semibold text-[#721C24]" data-testid="feedback-category">{item.category || 'General'}</span>
                </TableCell>
                <TableCell>{renderStars(item.rating)}</TableCell>
                <TableCell>{getStatusBadge(item.status)}</TableCell>
                <TableCell className="text-[#4A5568]">
                  {format(new Date(item.created_at), 'MMM dd, yyyy')}
                </TableCell>
                <TableCell>
                  {item.assigned_officer_name ? (
                    <span className="text-sm font-medium text-[#1E7E34]">
                      {item.assigned_officer_name}
                    </span>
                  ) : (
                    <span className="text-sm text-[#4A5568]">Not assigned</span>
                  )}
                </TableCell>
                <TableCell className="text-center">
                  {(item.video_url || item.video_path) ? (
                    <button
                      onClick={() => setSelectedFeedback(item)}
                      data-testid={`play-video-${item.id}`}
                      className="inline-flex items-center justify-center w-10 h-10 rounded-full bg-[#721C24] text-white hover:bg-[#5A161C] transition-all hover:scale-110"
                      title="Play Video"
                    >
                      <Play size={18} fill="white" />
                    </button>
                  ) : item.feedback_type === 'MANUAL' ? (
                    <button
                      onClick={() => setSelectedFeedback(item)}
                      data-testid={`view-answers-${item.id}`}
                      className="inline-flex items-center gap-1.5 rounded-full bg-emerald-700 px-3 py-2 text-xs font-bold text-white hover:bg-emerald-800 transition-all hover:scale-105"
                      title="View answers"
                    >
                      <ClipboardList size={15} /> Answers
                    </button>
                  ) : (
                    <span className="text-sm text-gray-400">No video</span>
                  )}
                </TableCell>
                {showActions && (
                <TableCell className="text-center">
                  <div className="flex items-center justify-center gap-2">
                  {canAssign && (
                  <Button
                    size="sm"
                    onClick={() => {
                      setAssigningFeedback(item);
                      setSelectedOfficer(item.assigned_officer_id || '');
                    }}
                    data-testid={`assign-officer-${item.id}`}
                    className="bg-[#F4C430] hover:bg-[#D4A825] text-[#721C24]"
                  >
                    <UserPlus size={16} className="mr-1" />
                    {item.assigned_officer_name ? 'Reassign' : 'Assign'}
                  </Button>
                  )}
                  {canDelete && (
                    <Button
                      size="sm"
                      variant="ghost"
                      onClick={() => handleDeleteFeedback(item)}
                      disabled={deletingId === item.id}
                      data-testid={`delete-feedback-${item.id}`}
                      title="Delete this feedback completely"
                      className="text-red-600 hover:bg-red-50"
                    >
                      <Trash2 size={16} />
                    </Button>
                  )}
                  </div>
                </TableCell>
                )}
              </TableRow>
            ))}
          </TableBody>
        </Table>
        </div>
        <div className="flex items-center justify-between p-4 bg-white border-t border-slate-200">
          <div className="text-sm text-slate-500">
            Showing {Math.min((currentPage - 1) * rowsPerPage + 1, shownFeedback.length)} - {Math.min(currentPage * rowsPerPage, shownFeedback.length)} of {shownFeedback.length}
          </div>
          <div className="flex items-center gap-2">
            <button
              onClick={() => handlePageChange(currentPage - 1)}
              disabled={currentPage === 1}
              className="px-3 py-1 rounded-lg border border-slate-300 bg-white text-slate-600 hover:bg-slate-100 disabled:opacity-50"
            >
              Prev
            </button>
            {[...Array(totalPages)].map((_, idx) => {
              const page = idx + 1;
              return (
                <button
                  key={page}
                  onClick={() => handlePageChange(page)}
                  className={`px-3 py-1 rounded-lg border ${page === currentPage ? 'border-[#721C24] bg-[#721C24] text-white' : 'border-slate-300 bg-white text-slate-700 hover:bg-slate-100'}`}
                >
                  {page}
                </button>
              );
            })}
            <button
              onClick={() => handlePageChange(currentPage + 1)}
              disabled={currentPage === totalPages}
              className="px-3 py-1 rounded-lg border border-slate-300 bg-white text-slate-600 hover:bg-slate-100 disabled:opacity-50"
            >
              Next
            </button>
          </div>
        </div>
      </div>

      {/* Video Player Dialog */}
      {selectedFeedback && (
        <Dialog open={!!selectedFeedback} onOpenChange={() => setSelectedFeedback(null)}>
          <DialogContent className="bg-white max-w-4xl">
            <DialogHeader>
              <DialogTitle className="text-[#721C24] text-2xl">
                Feedback #{selectedFeedback.complaint_id}
              </DialogTitle>
            </DialogHeader>
            <div className="space-y-4">
              {selectedFeedback.feedback_type === 'MANUAL' ? (
                <ManualAnswers feedbackId={selectedFeedback.id} />
              ) : (
              <>
              <div className="flex flex-wrap items-center justify-between gap-2">
                <p className="text-sm text-slate-500">{videoSrc ? 'Devotee video (with temple name, date and time on it)' : 'No video found for this feedback'}</p>
                {videoSrc && (
                  <a
                    href={`${videoSrc}?download=1&name=${encodeURIComponent(selectedFeedback.complaint_id || 'feedback-video')}`}
                    data-testid="video-download"
                    className="inline-flex h-10 items-center gap-2 rounded-xl bg-[#721C24] px-4 text-sm font-semibold text-white shadow-sm hover:bg-[#5A161C]"
                  >
                    <Download size={17} /> Download video
                  </a>
                )}
              </div>
              <div className="bg-slate-900 rounded-lg overflow-hidden aspect-video relative">
                {videoSrc ? (
                  <>
                    <video
                      id="feedback-video"
                      src={videoSrc}
                      controls
                      className="w-full h-full object-cover"
                      onEnded={() => setVideoPlaying(false)}
                      onPlay={() => setVideoPlaying(true)}
                      onPause={() => setVideoPlaying(false)}
                      onError={() => toast.error('Video playback failed. Please try again.')}
                    />
                    <VideoWatermark feedback={selectedFeedback} />
                    {!videoPlaying && (
                      <button
                        onClick={() => {
                          const videoEl = document.getElementById('feedback-video');
                          if (videoEl && typeof videoEl.play === 'function') {
                            videoEl.play();
                            setVideoPlaying(true);
                          }
                        }}
                        className="absolute inset-0 m-auto flex items-center justify-center bg-black/30 text-white text-lg font-semibold px-5 py-3 rounded-lg"
                        style={{ maxWidth: '240px' }}
                      >
                        ▶ Play Video
                      </button>
                    )}
                  </>
                ) : (
                  <div className="text-center text-white p-6">Video not available</div>
                )}
              </div>
              </>
              )}
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <p className="text-sm text-[#4A5568]">Temple</p>
                  <p className="font-medium">{selectedFeedback.temple_name}</p>
                </div>
                <div>
                  <p className="text-sm text-[#4A5568]">Service</p>
                  <p className="font-medium">{selectedFeedback.service}</p>
                  <p className="text-sm text-[#721C24] font-semibold">Category: {selectedFeedback.category || 'General'}</p>
                </div>
                <div>
                  <p className="text-sm text-[#4A5568]">Devotee</p>
                  <p className="font-medium">{selectedFeedback.user_name}</p>
                  <p className="text-sm">{selectedFeedback.user_mobile}</p>
                </div>
                <div>
                  <p className="text-sm text-[#4A5568]">Rating</p>
                  {renderStars(selectedFeedback.rating)}
                </div>
                {selectedFeedback.assigned_officer_name && (
                  <div>
                    <p className="text-sm text-[#4A5568]">Assigned Officer</p>
                    <p className="font-medium text-[#1E7E34]">{selectedFeedback.assigned_officer_name}</p>
                  </div>
                )}
              </div>
              {selectedFeedback.message && (
                <div>
                  <p className="text-sm text-[#4A5568] mb-1">Message</p>
                  <p className="text-[#1A202C]">{selectedFeedback.message}</p>
                </div>
              )}
              {selectedFeedback.officer_notes && (
                <div>
                  <p className="text-sm text-[#4A5568] mb-1">Officer Notes</p>
                  <p className="text-[#1A202C] bg-[#FFF9E6] p-3 rounded-lg">
                    {selectedFeedback.officer_notes}
                  </p>
                </div>
              )}
            </div>
          </DialogContent>
        </Dialog>
      )}

      {/* Delete feedback confirmation (Super Admin) */}
      <Dialog open={canDelete && Boolean(confirmDelete)} onOpenChange={(isOpen) => { if (!isOpen && !deletingId) setConfirmDelete(null); }}>
        <DialogContent className="bg-white max-w-md" data-testid="delete-feedback-dialog">
          <DialogHeader>
            <div className="mx-auto w-14 h-14 rounded-full bg-red-100 flex items-center justify-center mb-2">
              <AlertTriangle className="text-red-600" size={28} />
            </div>
            <DialogTitle className="text-[#721C24] text-2xl text-center">Delete Feedback?</DialogTitle>
          </DialogHeader>
          {confirmDelete && (
            <div className="space-y-4">
              <div className="rounded-xl border border-[#E2E8F0] bg-[#FDFBF7] p-4 space-y-2 text-sm">
                <div className="flex justify-between gap-3"><span className="text-[#4A5568]">Feedback ID</span><span className="font-bold text-[#721C24] break-all text-right">{confirmDelete.complaint_id}</span></div>
                <div className="flex justify-between gap-3"><span className="text-[#4A5568]">Devotee</span><span className="font-medium text-right">{confirmDelete.user_name || '-'}{confirmDelete.user_mobile ? ` · ${confirmDelete.user_mobile}` : ''}</span></div>
                <div className="flex justify-between gap-3"><span className="text-[#4A5568]">Temple</span><span className="font-medium text-right">{confirmDelete.temple_name || '-'}</span></div>
              </div>
              <p className="text-sm text-red-700 bg-red-50 border border-red-200 rounded-lg p-3">
                The feedback, its video and its WhatsApp log entries will be removed permanently. This cannot be undone.
              </p>
              <div className="grid grid-cols-2 gap-3">
                <Button
                  variant="outline"
                  onClick={() => setConfirmDelete(null)}
                  disabled={Boolean(deletingId)}
                  className="border-2 border-[#E2E8F0] text-[#4A5568] py-5"
                >
                  Cancel
                </Button>
                <Button
                  onClick={confirmDeleteFeedback}
                  disabled={Boolean(deletingId)}
                  data-testid="confirm-delete-feedback"
                  className="bg-red-600 hover:bg-red-700 text-white py-5"
                >
                  <Trash2 size={16} className="mr-2" />
                  {deletingId ? 'Deleting...' : 'Delete'}
                </Button>
              </div>
            </div>
          )}
        </DialogContent>
      </Dialog>

      {/* Assign Officer Dialog */}
      {canAssign && assigningFeedback && (
        <Dialog open={!!assigningFeedback} onOpenChange={() => setAssigningFeedback(null)}>
          <DialogContent className="bg-white">
            <DialogHeader>
              <DialogTitle className="text-[#721C24] text-2xl">
                Assign EO / Officer to #{assigningFeedback.complaint_id}
              </DialogTitle>
            </DialogHeader>
            <div className="space-y-4">
              <div>
                <p className="text-sm text-[#4A5568] mb-2">Temple: {assigningFeedback.temple_name}</p>
                <p className="text-sm text-[#4A5568] mb-2">Devotee: {assigningFeedback.user_name}</p>
                {assigningFeedback.assigned_officer_name && (
                  <p className="text-sm text-[#1E7E34] mb-4">
                    Current: {assigningFeedback.assigned_officer_name}
                  </p>
                )}
              </div>
              
              <div>
                <label className="text-sm text-[#721C24] font-medium mb-2 block">
                  Select EO / Officer
                </label>
                <Select value={selectedOfficer} onValueChange={setSelectedOfficer}>
                  <SelectTrigger data-testid="officer-select">
                    <SelectValue placeholder="Choose EO / officer" />
                  </SelectTrigger>
                  <SelectContent className="bg-white">
                    {officers.map((officer) => (
                      <SelectItem key={officer.id} value={officer.id}>
                        {officer.name} - {roleLabel(roles, officer.role)} {officer.temple_name ? `(${officer.temple_name})` : ''}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              <Button
                onClick={handleAssignOfficer}
                data-testid="confirm-assign-button"
                className="w-full bg-[#721C24] hover:bg-[#5A161C] text-white py-6"
              >
                Assign
              </Button>
            </div>
          </DialogContent>
        </Dialog>
      )}
    </div>
  );
};

export default FeedbackMonitoring;