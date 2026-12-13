import { useEffect, useState } from 'react';
import { Mail, Phone, CalendarDays, Pencil } from 'lucide-react';
import Card from '../ui/Card';
import Button from '../ui/Button';
import Input from '../ui/Input';
import Modal from '../ui/Modal';
import SmartImage from '../ui/SmartImage';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import { authApi } from '../../services/authApi';

/** Build the initials shown when there is no avatar image. */
function initialsOf(name) {
  return String(name || 'W')
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((part) => part[0])
    .join('')
    .toUpperCase();
}

/**
 * Profile summary card with an "Edit Profile" modal.
 * Editing is local-only (no backend) — Save toasts success and closes.
 */
export default function ProfileInfo({ user }) {
  const { token, updateUser } = useAuth();
  const { addToast } = useToast();
  const [open, setOpen] = useState(false);
  const [saving, setSaving] = useState(false);
  const [form, setForm] = useState({
    name: user?.name || '',
    email: user?.email || '',
    phone: user?.phone || '',
  });

  useEffect(() => {
    setForm({
      name: user?.name || '',
      email: user?.email || '',
      phone: user?.phone || '',
    });
  }, [user, open]);

  const handleChange = (field) => (e) =>
    setForm((prev) => ({ ...prev, [field]: e.target.value }));

  const handleSave = async (e) => {
    e.preventDefault();
    if (!token) {
      addToast('Please sign in to update your profile', 'error');
      return;
    }

    const trimmedName = form.name.trim();
    if (trimmedName.length < 2) {
      addToast('Name must be at least 2 characters', 'error');
      return;
    }

    setSaving(true);
    try {
      const response = await authApi.updateProfile({
        name: trimmedName,
        phone: form.phone.trim(),
      });
      const updated = response.data?.user;
      if (updated) {
        updateUser(updated);
      }
      setOpen(false);
      addToast('Profile updated', 'success');
    } catch (err) {
      addToast(err.response?.data?.message || 'Could not update profile', 'error');
    } finally {
      setSaving(false);
    }
  };

  const memberSince =
    user?.memberSince ||
    (user?.createdAt ? String(new Date(user.createdAt).getFullYear()) : '');

  const details = [
    { icon: Mail, label: 'Email', value: user?.email },
    { icon: Phone, label: 'Phone', value: user?.phone || (token ? 'Not added yet' : '') },
    { icon: CalendarDays, label: 'Member since', value: memberSince },
  ].filter((item) => item.value);

  return (
    <Card className="p-6 sm:p-8">
      <div className="flex flex-col items-start gap-6 sm:flex-row sm:items-center">
        <div className="relative h-24 w-24 shrink-0">
          {user?.avatar ? (
            <SmartImage
              src={user.avatar}
              alt={`${user?.name || 'Customer'} profile photo`}
              className="h-24 w-24 rounded-full"
              imgClassName="rounded-full"
            />
          ) : (
            <div className="flex h-24 w-24 items-center justify-center rounded-full bg-gold-glow font-heading text-2xl text-gold-dark">
              {initialsOf(user?.name)}
            </div>
          )}
        </div>

        <div className="min-w-0 flex-1">
          <p className="font-accent text-xs uppercase tracking-[0.2em] text-gold-dark">
            My Account
          </p>
          <h2 className="mt-1 break-words font-heading text-2xl text-ink sm:text-3xl">
            {user?.name || 'Welcome'}
          </h2>
          {user?.email && <p className="mt-1 break-all text-ink-soft">{user.email}</p>}
        </div>

        {token && (
          <Button
            variant="outline"
            size="sm"
            leftIcon={<Pencil size={16} />}
            onClick={() => setOpen(true)}
            className="self-start"
          >
            Edit Profile
          </Button>
        )}
      </div>

      <dl className="mt-8 grid gap-4 border-t border-sand/70 pt-6 sm:grid-cols-2">
        {details.map(({ icon: DetailIcon, label, value }) => (
          <div key={label} className="flex min-w-0 items-start gap-3">
            <span className="mt-0.5 flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-gold-glow text-gold-dark">
              <DetailIcon size={18} />
            </span>
            <div className="min-w-0 flex-1">
              <dt className="font-accent text-xs uppercase tracking-[0.15em] text-ink-mute">
                {label}
              </dt>
              <dd className="mt-0.5 truncate text-ink">{value}</dd>
            </div>
          </div>
        ))}
      </dl>

      <Modal
        open={open}
        onClose={() => setOpen(false)}
        title="Edit Profile"
        footer={
          <div className="flex justify-end gap-3">
            <Button variant="ghost" onClick={() => setOpen(false)} disabled={saving}>
              Cancel
            </Button>
            <Button type="submit" form="edit-profile-form" loading={saving}>
              Save Changes
            </Button>
          </div>
        }
      >
        <form id="edit-profile-form" onSubmit={handleSave} className="space-y-4">
          <Input
            label="Full Name"
            value={form.name}
            onChange={handleChange('name')}
            placeholder="Your name"
            minLength={2}
            maxLength={80}
            required
          />
          <Input
            label="Email"
            type="email"
            value={form.email}
            disabled
            hint="Email cannot be changed because it is used for sign-in."
          />
          <Input
            label="Phone"
            type="tel"
            value={form.phone}
            onChange={handleChange('phone')}
            placeholder="+91 98765 43210"
            maxLength={20}
          />
        </form>
      </Modal>
    </Card>
  );
}
