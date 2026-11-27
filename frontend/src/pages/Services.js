import { useState, useEffect, useMemo } from 'react';
import api from '../utils/api';
import { Button } from '../components/ui/button';
import { Input } from '../components/ui/input';
import { Label } from '../components/ui/label';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '../components/ui/dialog';
import { Plus, Trash2, Edit2, AlertTriangle, Tag } from 'lucide-react';
import { toast } from 'sonner';
import { PageTitle } from '../components/PageHeader';
import { List as PgIcon } from 'lucide-react';

const serviceIcons = {
  'Annadhanam': '🍚',
  'Darshan': '🙏',
  'Prasadam': '🍲',
  'Pooja': '🪔',
  'Donation': '💰',
  'Other': '📝',
  'General': '📋',
  'Seva': '🙏',
  'Archana': '🌸',
  'Abhishekam': '💧',
  'Homam': '🔥',
  'Marriage': '💍',
  'Blessing': '✨',
  'Priest': '👳',
  'Pujari': '👳',
  'Temple': '🛕',
  'Ticket': '🎫',
  'VIP': '⭐',
  'Queue': '📊',
  'Accommodation': '🏨',
  'Parking': '🅿️',
  'Laddu': '🍪',
  'Flowers': '💐',
  'Kalyanam': '💒',
  'Annaprasana': '🍼',
  'Naamkaran': '📜',
  'Upanayanam': '📿',
  'Satyanarayana': '🙏',
  'Ganapathi': '🐘',
  'Lakshmi': '🪷',
  'Vishnu': '🔱',
  'Shiva': '🕉️'
};

// Suggested categories (any other name can be typed).
export const DEFAULT_CATEGORIES = [
  'Darshan & Queue', 'Prasadam & Annadanam', 'Pooja & Seva', 'Donations & Hundi',
  'Facilities & Cleanliness', 'Accommodation', 'Staff Behaviour', 'General',
];

const getServiceIcon = (name) => {
  return serviceIcons[name] || '📋';
};

const BLANK = { id: null, name: '', category: '', name_te: '', name_hi: '' };

const Services = () => {
  const [services, setServices] = useState([]);
  const [loading, setLoading] = useState(true);
  const [form, setForm] = useState(null);       // add / edit window
  const [toDelete, setToDelete] = useState(null);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    fetchServices();
  }, []);

  const fetchServices = async () => {
    try {
      const response = await api.get('/services', { cacheTtlMs: 0 });
      setServices(response.data);
    } catch (error) {
      toast.error('Failed to fetch services');
    } finally {
      setLoading(false);
    }
  };

  const categories = useMemo(() => {
    const used = services.map((s) => s.category).filter(Boolean);
    return [...new Set([...DEFAULT_CATEGORIES, ...used])];
  }, [services]);

  const groups = useMemo(() => {
    const m = new Map();
    services.forEach((s) => {
      const c = s.category || 'General';
      if (!m.has(c)) m.set(c, []);
      m.get(c).push(s);
    });
    return [...m.entries()].sort((a, b) => a[0].localeCompare(b[0]));
  }, [services]);

  const save = async (e) => {
    e.preventDefault();
    const name = form.name.trim();
    const category = form.category.trim() || 'General';
    if (!name) {
      toast.error('Please enter service name');
      return;
    }
    setSaving(true);
    try {
      if (form.id) {
        await api.put(`/services/${form.id}`, { name, category, name_te: form.name_te.trim(), name_hi: form.name_hi.trim() });
        toast.success('Service updated');
      } else {
        await api.post('/services', null, { params: { name, category, name_te: form.name_te.trim(), name_hi: form.name_hi.trim() } });
        toast.success('Service created successfully');
      }
      setForm(null);
      fetchServices();
    } catch (error) {
      toast.error(error.response?.data?.detail || 'Failed to save service');
    } finally {
      setSaving(false);
    }
  };

  const confirmDelete = async () => {
    try {
      await api.delete(`/services/${toDelete.id}`);
      toast.success('Service deleted successfully');
      setToDelete(null);
      fetchServices();
    } catch (error) {
      toast.error('Failed to delete service');
    }
  };

  if (loading) {
    return <div className="text-center py-8">Loading...</div>;
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <PageTitle section="Setup" icon={PgIcon} title="Services" subtitle="Feedback services, grouped by category" />
        <Button onClick={() => setForm({ ...BLANK })} data-testid="add-service-button" className="bg-[#721C24] hover:bg-[#5A161C] text-white">
          <Plus size={20} className="mr-2" />
          Add Service
        </Button>
      </div>

      <div className="bg-white rounded-2xl shadow-sm overflow-hidden p-4 sm:p-6 space-y-7">
        {groups.map(([cat, list]) => (
          <div key={cat} data-testid={`service-category-${cat}`}>
            <div className="flex items-center gap-3 mb-3">
              <span className="inline-flex items-center gap-1.5 whitespace-nowrap rounded-full bg-[#721C24] px-3 py-1 text-sm font-semibold text-white">
                <Tag size={14} /> {cat}
              </span>
              <span className="text-sm text-[#4A5568]">{list.length} service{list.length === 1 ? '' : 's'}</span>
              <span className="flex-1 h-px bg-[#E8D5B7]" />
            </div>
            <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-4">
              {list.map((service) => (
                <div
                  key={service.id}
                  data-testid={`service-row-${service.id}`}
                  className="relative group bg-gradient-to-br from-[#FDFBF7] to-white border-2 border-[#E8D5B7] rounded-xl p-5 text-center hover:shadow-lg hover:border-[#721C24] transition-all duration-300"
                >
                  <div className="text-4xl mb-2">{getServiceIcon(service.name)}</div>
                  <h3 className="font-semibold text-[#721C24] text-lg leading-snug">{service.name}</h3>
                  {(service.name_te || service.name_hi) && (
                    <p className="mt-0.5 text-sm leading-snug text-slate-700">{[service.name_te, service.name_hi].filter(Boolean).join(' · ')}</p>
                  )}
                  <p className="mt-1 text-xs text-[#4A5568]">{service.category || 'General'}</p>
                  <div className="absolute top-2 right-2 flex gap-1 opacity-100 sm:opacity-0 sm:group-hover:opacity-100 transition-all duration-300">
                    <button
                      onClick={() => setForm({ id: service.id, name: service.name, category: service.category || 'General', name_te: service.name_te || '', name_hi: service.name_hi || '' })}
                      data-testid={`edit-service-${service.id}`}
                      title="Edit"
                      className="w-8 h-8 bg-amber-100 hover:bg-amber-500 text-amber-700 hover:text-white rounded-full flex items-center justify-center"
                    >
                      <Edit2 size={15} />
                    </button>
                    <button
                      onClick={() => setToDelete(service)}
                      data-testid={`delete-service-${service.id}`}
                      title="Delete"
                      className="w-8 h-8 bg-red-100 hover:bg-red-500 text-red-600 hover:text-white rounded-full flex items-center justify-center"
                    >
                      <Trash2 size={15} />
                    </button>
                  </div>
                  <div className="absolute bottom-0 right-0 w-8 h-8 bg-[#F4C430] rounded-tl-xl opacity-20"></div>
                </div>
              ))}
            </div>
          </div>
        ))}

        {services.length === 0 && (
          <div className="text-center py-12 text-[#4A5568]">
            <div className="text-6xl mb-4">📋</div>
            <p className="text-lg">No services added yet</p>
            <p className="text-sm">Click "Add Service" to create your first service</p>
          </div>
        )}
      </div>

      {/* Add / edit service */}
      <Dialog open={!!form} onOpenChange={(o) => !o && setForm(null)}>
        <DialogContent className="bg-white">
          <DialogHeader>
            <DialogTitle className="text-[#721C24] text-2xl">{form?.id ? 'Edit Service' : 'Add New Service'}</DialogTitle>
          </DialogHeader>
          {form && (
            <form onSubmit={save} className="space-y-4">
              <div>
                <Label htmlFor="name" className="text-[#721C24]">Service Name</Label>
                <Input id="name" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })}
                  data-testid="service-name-input" placeholder="Enter service name" required className="mt-1.5" maxLength={100} />
                {!form.id && <p className="text-sm text-[#4A5568] mt-2">Suggested: Annadhanam, Darshan, Prasadam, Pooja, Donation, Seva, Archana</p>}
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <Label htmlFor="name_te" className="text-[#721C24]">Name in Telugu</Label>
                  <Input id="name_te" value={form.name_te} onChange={(e) => setForm({ ...form, name_te: e.target.value })}
                    data-testid="service-name-te" placeholder="ఉదా: లడ్డు" className="mt-1.5" maxLength={100} />
                </div>
                <div>
                  <Label htmlFor="name_hi" className="text-[#721C24]">Name in Hindi</Label>
                  <Input id="name_hi" value={form.name_hi} onChange={(e) => setForm({ ...form, name_hi: e.target.value })}
                    data-testid="service-name-hi" placeholder="जैसे: लड्डू" className="mt-1.5" maxLength={100} />
                </div>
              </div>
              <p className="-mt-2 text-xs text-[#4A5568]">Devotees see the service in the language they choose (తెలుగు | English | हिन्दी). Empty = English name.</p>
              <div>
                <Label htmlFor="category" className="text-[#721C24]">Category</Label>
                <Input id="category" list="service-categories" value={form.category} onChange={(e) => setForm({ ...form, category: e.target.value })}
                  data-testid="service-category-input" placeholder="Choose or type a category" className="mt-1.5" maxLength={100} />
                <datalist id="service-categories">
                  {categories.map((c) => <option key={c} value={c} />)}
                </datalist>
                <div className="mt-2 flex flex-wrap gap-1.5">
                  {categories.map((c) => (
                    <button type="button" key={c} onClick={() => setForm({ ...form, category: c })}
                      className={`whitespace-nowrap rounded-full border px-2.5 py-1 text-xs ${form.category === c ? 'border-[#721C24] bg-[#721C24] text-white' : 'border-[#E8D5B7] bg-[#FDFBF7] text-[#4A5568] hover:border-[#721C24]'}`}>
                      {c}
                    </button>
                  ))}
                </div>
              </div>
              {form.id && <p className="text-xs text-[#4A5568]">Renaming a service also renames it on the feedback already received.</p>}
              <Button type="submit" disabled={saving} data-testid="submit-service-button" className="w-full bg-[#721C24] hover:bg-[#5A161C] text-white">
                {saving ? 'Saving…' : form.id ? 'Save Changes' : 'Create Service'}
              </Button>
            </form>
          )}
        </DialogContent>
      </Dialog>

      {/* Delete confirmation */}
      <Dialog open={!!toDelete} onOpenChange={(o) => !o && setToDelete(null)}>
        <DialogContent className="bg-white max-w-md">
          <DialogHeader>
            <DialogTitle className="text-[#721C24] text-xl flex items-center gap-2"><AlertTriangle className="text-red-600" size={22} /> Delete service?</DialogTitle>
          </DialogHeader>
          <p className="text-[#4A5568]"><b>{toDelete?.name}</b> ({toDelete?.category || 'General'}) will no longer be offered on the feedback form. Feedback already received is kept.</p>
          <div className="flex justify-end gap-2 pt-2">
            <Button variant="outline" onClick={() => setToDelete(null)}>Cancel</Button>
            <Button onClick={confirmDelete} className="bg-red-600 hover:bg-red-700 text-white" data-testid="confirm-delete-service">Delete</Button>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
};

export default Services;
