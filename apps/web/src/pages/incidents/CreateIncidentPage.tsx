import { useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { incidentsApi } from '@/api/endpoints';
import { Button } from '@/components/ui/Button';
import { ArrowLeft, AlertTriangle } from 'lucide-react';
import { motion } from 'framer-motion';
import type { IncidentCategory, IncidentSeverity, SourceType } from '@/types';

const CATEGORY_OPTIONS: { value: IncidentCategory | ''; label: string }[] = [
  { value: '', label: 'Select category...' },
  { value: 'SECURITY_BREACH', label: 'Security Breach' }, { value: 'TERRORIST_ATTACK', label: 'Terrorist Attack' },
  { value: 'KIDNAPPING', label: 'Kidnapping' }, { value: 'ROBBERY', label: 'Robbery' },
  { value: 'ASSAULT', label: 'Assault' }, { value: 'VEHICLE_HIJACKING', label: 'Vehicle Hijacking' },
  { value: 'BOMB_THREAT', label: 'Bomb Threat' }, { value: 'IED', label: 'IED' },
  { value: 'ARMED_CONFLICT', label: 'Armed Conflict' }, { value: 'CIVIL_UNREST', label: 'Civil Unrest' },
  { value: 'NATURAL_DISASTER', label: 'Natural Disaster' }, { value: 'HUMANITARIAN_CRISIS', label: 'Humanitarian Crisis' },
  { value: 'CYBER_ATTACK', label: 'Cyber Attack' }, { value: 'SURVEILLANCE', label: 'Surveillance' },
  { value: 'SUSPICIOUS_ACTIVITY', label: 'Suspicious Activity' }, { value: 'OTHER', label: 'Other' },
];

const SEVERITY_OPTIONS: { value: IncidentSeverity | ''; label: string }[] = [
  { value: '', label: 'Select severity...' }, { value: 'CRITICAL', label: 'Critical' }, { value: 'HIGH', label: 'High' },
  { value: 'MEDIUM', label: 'Medium' }, { value: 'LOW', label: 'Low' }, { value: 'INFORMATIONAL', label: 'Informational' },
];

const SOURCE_TYPE_OPTIONS: { value: SourceType | ''; label: string }[] = [
  { value: '', label: 'Select source type...' }, { value: 'OSINT', label: 'OSINT' }, { value: 'SOCIAL_MEDIA', label: 'Social Media' },
  { value: 'NEWS', label: 'News' }, { value: 'GOVERNMENT', label: 'Government' }, { value: 'NGO_REPORT', label: 'NGO Report' },
  { value: 'FIELD_REPORT', label: 'Field Report' }, { value: 'SATELLITE', label: 'Satellite' }, { value: 'SIGNALS', label: 'Signals' },
  { value: 'HUMAN_INTELLIGENCE', label: 'Human Intelligence' }, { value: 'PARTNER_SHARED', label: 'Partner Shared' },
];

interface FormData {
  title: string; description: string; category: string; severity: string; incidentDate: string;
  location: string; latitude: string; longitude: string; address: string; city: string; region: string;
  source: string; sourceType: string; tags: string; assignedTo: string;
}

const initialForm: FormData = {
  title: '', description: '', category: '', severity: '', incidentDate: '',
  location: '', latitude: '', longitude: '', address: '', city: '', region: '',
  source: '', sourceType: '', tags: '', assignedTo: '',
};

export default function CreateIncidentPage() {
  const navigate = useNavigate();
  const [form, setForm] = useState<FormData>(initialForm);
  const [loading, setLoading] = useState(false);

  const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>) => {
    const { name, value } = e.target;
    setForm((prev) => ({ ...prev, [name]: value }));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    try {
      const payload: Record<string, any> = {
        title: form.title, description: form.description, category: form.category, severity: form.severity,
        incidentDate: form.incidentDate || undefined, location: form.location || undefined,
        latitude: form.latitude ? Number(form.latitude) : undefined, longitude: form.longitude ? Number(form.longitude) : undefined,
        address: form.address || undefined, city: form.city || undefined, region: form.region || undefined,
        source: form.source || undefined, sourceType: form.sourceType || undefined,
        tags: form.tags ? form.tags.split(',').map((t) => t.trim()).filter(Boolean) : [],
        assignedTo: form.assignedTo || undefined,
      };
      Object.keys(payload).forEach((key) => payload[key] === undefined && delete payload[key]);
      const response = await incidentsApi.create(payload);
      const result = response.data as any;
      const incidentId = result.data?.id || result.id;
      navigate(`/incidents/${incidentId}`);
    } catch (err: any) {
      alert(err?.response?.data?.message || err?.message || 'Failed to create incident');
    } finally { setLoading(false); }
  };

  return (
    <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ duration: 0.4 }} className="space-y-6 max-w-3xl">
      <div className="flex items-center gap-4">
        <Link to="/incidents" className="p-2 rounded-xl hover:bg-white/5 text-white/40 hover:text-white transition-all">
          <ArrowLeft className="w-5 h-5" />
        </Link>
        <div>
          <h1 className="text-2xl font-bold text-white tracking-tight">Report New Incident</h1>
          <p className="text-white/40 text-sm mt-1">Submit a new security incident report</p>
        </div>
      </div>

      <div className="card-premium-lg p-6 lg:p-8">
        <form onSubmit={handleSubmit} className="space-y-6">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="sm:col-span-2">
              <label className="block text-sm text-white/60 mb-1.5 font-medium">Title *</label>
              <input name="title" value={form.title} onChange={handleChange} required className="input w-full" placeholder="Incident title" />
            </div>
            <div className="sm:col-span-2">
              <label className="block text-sm text-white/60 mb-1.5 font-medium">Description *</label>
              <textarea name="description" value={form.description} onChange={handleChange} required rows={5} className="input w-full resize-y" placeholder="Detailed description of the incident" />
            </div>
            <div>
              <label className="block text-sm text-white/60 mb-1.5 font-medium">Category *</label>
              <select name="category" value={form.category} onChange={handleChange} required className="input w-full">
                {CATEGORY_OPTIONS.map((opt) => <option key={opt.value} value={opt.value}>{opt.label}</option>)}
              </select>
            </div>
            <div>
              <label className="block text-sm text-white/60 mb-1.5 font-medium">Severity *</label>
              <select name="severity" value={form.severity} onChange={handleChange} required className="input w-full">
                {SEVERITY_OPTIONS.map((opt) => <option key={opt.value} value={opt.value}>{opt.label}</option>)}
              </select>
            </div>
            <div>
              <label className="block text-sm text-white/60 mb-1.5 font-medium">Incident Date *</label>
              <input type="datetime-local" name="incidentDate" value={form.incidentDate} onChange={handleChange} required className="input w-full" />
            </div>
            <div>
              <label className="block text-sm text-white/60 mb-1.5 font-medium">Location</label>
              <input name="location" value={form.location} onChange={handleChange} className="input w-full" placeholder="e.g. Downtown area" />
            </div>
            <div className="grid grid-cols-2 gap-2">
              <div>
                <label className="block text-sm text-white/60 mb-1.5 font-medium">Latitude</label>
                <input type="number" step="any" name="latitude" value={form.latitude} onChange={handleChange} className="input w-full" placeholder="0.0" />
              </div>
              <div>
                <label className="block text-sm text-white/60 mb-1.5 font-medium">Longitude</label>
                <input type="number" step="any" name="longitude" value={form.longitude} onChange={handleChange} className="input w-full" placeholder="0.0" />
              </div>
            </div>
            <div>
              <label className="block text-sm text-white/60 mb-1.5 font-medium">Address</label>
              <input name="address" value={form.address} onChange={handleChange} className="input w-full" placeholder="Street address" />
            </div>
            <div className="grid grid-cols-2 gap-2">
              <div>
                <label className="block text-sm text-white/60 mb-1.5 font-medium">City</label>
                <input name="city" value={form.city} onChange={handleChange} className="input w-full" placeholder="City" />
              </div>
              <div>
                <label className="block text-sm text-white/60 mb-1.5 font-medium">Region</label>
                <input name="region" value={form.region} onChange={handleChange} className="input w-full" placeholder="Region" />
              </div>
            </div>
            <div>
              <label className="block text-sm text-white/60 mb-1.5 font-medium">Source</label>
              <input name="source" value={form.source} onChange={handleChange} className="input w-full" placeholder="Source name" />
            </div>
            <div>
              <label className="block text-sm text-white/60 mb-1.5 font-medium">Source Type</label>
              <select name="sourceType" value={form.sourceType} onChange={handleChange} className="input w-full">
                {SOURCE_TYPE_OPTIONS.map((opt) => <option key={opt.value} value={opt.value}>{opt.label}</option>)}
              </select>
            </div>
            <div>
              <label className="block text-sm text-white/60 mb-1.5 font-medium">Tags (comma separated)</label>
              <input name="tags" value={form.tags} onChange={handleChange} className="input w-full" placeholder="tag1, tag2, tag3" />
            </div>
            <div>
              <label className="block text-sm text-white/60 mb-1.5 font-medium">Assigned To (user ID)</label>
              <input name="assignedTo" value={form.assignedTo} onChange={handleChange} className="input w-full" placeholder="User ID" />
            </div>
          </div>
          <div className="flex items-center gap-3 pt-4 border-t border-white/5">
            <Button type="submit" variant="primary" isLoading={loading}>Submit Incident</Button>
            <Link to="/incidents"><Button type="button" variant="secondary">Cancel</Button></Link>
          </div>
        </form>
      </div>
    </motion.div>
  );
}