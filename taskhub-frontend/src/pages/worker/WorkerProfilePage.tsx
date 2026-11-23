import React, { useEffect, useState } from 'react';
import { workerService } from '../../services/workerService';
import { WorkerProfile } from '../../types';
import { User, Check, AlertCircle, Plus, X } from 'lucide-react';

export const WorkerProfilePage: React.FC = () => {
  const [profile, setProfile] = useState<WorkerProfile | null>(null);
  const [bio, setBio] = useState('');
  const [experienceYears, setExperienceYears] = useState(0);
  const [qualifications, setQualifications] = useState('');
  const [skills, setSkills] = useState<string[]>([]);
  const [newSkill, setNewSkill] = useState('');
  const [isAvailable, setIsAvailable] = useState(true);

  const [message, setMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  useEffect(() => {
    workerService.getMyProfile().then((res) => {
      if (res.success && res.data) {
        setProfile(res.data);
        setBio(res.data.bio || '');
        setExperienceYears(res.data.experienceYears || 0);
        setQualifications(res.data.qualifications || '');
        setSkills(res.data.skills || []);
        setIsAvailable(res.data.isAvailable);
      }
    });
  }, []);

  const addSkill = () => {
    if (newSkill.trim() && !skills.includes(newSkill.trim())) {
      setSkills([...skills, newSkill.trim()]);
      setNewSkill('');
    }
  };

  const removeSkill = (skillToRemove: string) => {
    setSkills(skills.filter((s) => s !== skillToRemove));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setMessage(null);
    setError(null);
    setIsSubmitting(true);

    try {
      const res = await workerService.updateMyProfile({
        bio,
        experienceYears: Number(experienceYears),
        qualifications,
        skills,
        isAvailable,
      });

      if (res.success) {
        setMessage('Profile updated successfully!');
      }
    } catch (err: any) {
      setError(err.response?.data?.message || 'Failed to update profile');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="max-w-3xl mx-auto py-8 px-4 space-y-6">
      <div>
        <h1 className="text-3xl font-extrabold text-gray-900">Worker Profile Settings</h1>
        <p className="text-sm text-gray-600 mt-1">
          Keep your skills, bio, and availability up to date to receive matched client orders.
        </p>
      </div>

      {message && (
        <div className="flex items-center gap-2 p-4 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-800 text-sm">
          <Check className="w-4 h-4 text-emerald-600" />
          <span>{message}</span>
        </div>
      )}

      {error && (
        <div className="flex items-center gap-2 p-4 rounded-xl bg-red-50 border border-red-200 text-red-700 text-sm">
          <AlertCircle className="w-4 h-4" />
          <span>{error}</span>
        </div>
      )}

      <form onSubmit={handleSubmit} className="bg-white p-6 sm:p-8 rounded-3xl border border-gray-200 shadow-sm space-y-6">
        {/* Availability Toggle */}
        <div className="flex items-center justify-between p-4 bg-gray-50 rounded-2xl border border-gray-200">
          <div>
            <span className="font-bold text-sm text-gray-900 block">Available for New Orders</span>
            <span className="text-xs text-gray-500">Toggle off if you are currently busy or taking time off</span>
          </div>
          <input
            type="checkbox"
            checked={isAvailable}
            onChange={(e) => setIsAvailable(e.target.checked)}
            className="w-5 h-5 text-blue-600 rounded focus:ring-blue-500"
          />
        </div>

        {/* Bio */}
        <div>
          <label className="block text-xs font-semibold text-gray-700 uppercase mb-1">Professional Bio</label>
          <textarea
            rows={4}
            value={bio}
            onChange={(e) => setBio(e.target.value)}
            placeholder="Introduce yourself, your expertise, background, and what clients can expect..."
            className="w-full p-3.5 bg-gray-50 border border-gray-300 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
          />
        </div>

        {/* Skills Tag Input */}
        <div>
          <label className="block text-xs font-semibold text-gray-700 uppercase mb-1">Skills & Tools</label>
          <div className="flex gap-2 mb-2">
            <input
              type="text"
              value={newSkill}
              onChange={(e) => setNewSkill(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter') {
                  e.preventDefault();
                  addSkill();
                }
              }}
              placeholder="e.g. Figma, React, Word Formatting, Logo Design"
              className="flex-1 px-3.5 py-2 bg-gray-50 border border-gray-300 rounded-xl text-sm"
            />
            <button
              type="button"
              onClick={addSkill}
              className="px-4 py-2 bg-gray-100 hover:bg-gray-200 font-semibold text-xs rounded-xl flex items-center gap-1"
            >
              <Plus className="w-3.5 h-3.5" /> Add
            </button>
          </div>

          <div className="flex flex-wrap gap-1.5">
            {skills.map((s) => (
              <span key={s} className="inline-flex items-center gap-1 px-3 py-1 rounded-full bg-blue-50 text-blue-700 text-xs font-medium">
                {s}
                <button type="button" onClick={() => removeSkill(s)} className="hover:text-blue-900">
                  <X className="w-3 h-3" />
                </button>
              </span>
            ))}
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-semibold text-gray-700 uppercase mb-1">Years of Experience</label>
            <input
              type="number"
              min={0}
              value={experienceYears}
              onChange={(e) => setExperienceYears(Number(e.target.value))}
              className="w-full px-3.5 py-2.5 bg-gray-50 border border-gray-300 rounded-xl text-sm"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-gray-700 uppercase mb-1">Qualifications & Certifications</label>
            <input
              type="text"
              value={qualifications}
              onChange={(e) => setQualifications(e.target.value)}
              placeholder="Degrees, licenses, certifications..."
              className="w-full px-3.5 py-2.5 bg-gray-50 border border-gray-300 rounded-xl text-sm"
            />
          </div>
        </div>

        <button
          type="submit"
          disabled={isSubmitting}
          className="w-full py-3 bg-blue-600 hover:bg-blue-700 text-white font-bold rounded-xl shadow-md disabled:opacity-50"
        >
          {isSubmitting ? 'Saving...' : 'Save Profile Changes'}
        </button>
      </form>
    </div>
  );
};
