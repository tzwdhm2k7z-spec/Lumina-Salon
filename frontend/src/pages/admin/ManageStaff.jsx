
import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Search,
  Users,
  Plus,
  Edit,
  Trash2,
  ArrowLeft,
  X
} from 'lucide-react';

import API from '../../services/api';
import './ManageStaff.css';

const initialForm = {
  name: '',
  email: '',
  phone: '',
  position: '',
  specialization: '',
  experience: '',
  employmentType: 'Full-time',
  photo: '',
  status: 'Active'
};

// Convert the entered image path into a browser URL
function getPhotoUrl(photo) {
  if (!photo) return '';

  const value = photo.trim();

  // Online image
  if (value.startsWith('http://') || value.startsWith('https://')) {
    return value;
  }

  // Windows computer path
  const normalized = value.replace(/\\/g, '/');
  const publicIndex = normalized.toLowerCase().indexOf('/public/');

  if (publicIndex !== -1) {
    return normalized.substring(publicIndex + 7);
  }

  // Local public folder path
  return normalized.startsWith('/')
    ? normalized
    : `/${normalized}`;
}

function StaffPhoto({ photo, name }) {
  const [imageError, setImageError] = useState(false);

  const imageUrl = getPhotoUrl(photo);

  return (
    <div className="staff-avatar-container">
      {imageUrl && !imageError && (
        <img
          src={imageUrl}
          alt={name}
          className="staff-avatar"
          onError={() => setImageError(true)}
        />
      )}

      {(!imageUrl || imageError) && (
        <div className="staff-avatar staff-avatar-placeholder">
          {name?.charAt(0).toUpperCase() || '?'}
        </div>
      )}
    </div>
  );
}

function ManageStaff() {
  const navigate = useNavigate();

  const [staff, setStaff] = useState([]);
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  const [showForm, setShowForm] = useState(false);
  const [editingStaff, setEditingStaff] = useState(null);
  const [formData, setFormData] = useState(initialForm);

  const getToken = () =>
    localStorage.getItem('token') ||
    sessionStorage.getItem('token');

  const getConfig = () => ({
    headers: {
      Authorization: `Bearer ${getToken()}`
    }
  });

  // Load staff members
  const fetchStaff = async () => {
    try {
      setLoading(true);
      setError('');

      const response = await API.get('/staff', getConfig());

      setStaff(response.data.staff || []);
    } catch (err) {
      setError(
        err.response?.data?.message ||
        'Unable to load staff members.'
      );
    } finally {
      setLoading(false);
    }
  };

  // Check admin login
  useEffect(() => {
    const customerData =
      localStorage.getItem('customer') ||
      sessionStorage.getItem('customer');

    if (!getToken() || !customerData) {
      navigate('/login');
      return;
    }

    try {
      const user = JSON.parse(customerData);

      if (user.role !== 'admin') {
        navigate('/dashboard');
        return;
      }

      fetchStaff();
    } catch {
      navigate('/login');
    }
  }, [navigate]);

  // Search staff
  const filteredStaff = staff.filter((member) => {
    const value = search.toLowerCase();

    return (
      member.name?.toLowerCase().includes(value) ||
      member.position?.toLowerCase().includes(value) ||
      member.specialization?.toLowerCase().includes(value) ||
      member.email?.toLowerCase().includes(value)
    );
  });

  // Open add form
  const handleAdd = () => {
    setEditingStaff(null);
    setFormData({ ...initialForm });
    setError('');
    setSuccess('');
    setShowForm(true);
  };

  // Open edit form
  const handleEdit = (member) => {
    setEditingStaff(member);

    setFormData({
      name: member.name || '',
      email: member.email || '',
      phone: member.phone || '',
      position: member.position || '',
      specialization: member.specialization || '',
      experience: member.experience ?? '',
      employmentType: member.employmentType || 'Full-time',
      photo: member.photo || '',
      status: member.status || 'Active'
    });

    setError('');
    setSuccess('');
    setShowForm(true);
  };

  // Handle form inputs
  const handleChange = (e) => {
    const { name, value } = e.target;

    setFormData((previous) => ({
      ...previous,
      [name]: value
    }));
  };

  // Save staff member
  const handleSubmit = async (e) => {
    e.preventDefault();

    try {
      setError('');
      setSuccess('');
      setSaving(true);

      const data = {
        ...formData,
        photo: getPhotoUrl(formData.photo),
        experience: Number(formData.experience)
      };

      let response;

      if (editingStaff) {
        response = await API.put(
          `/staff/${editingStaff._id}`,
          data,
          getConfig()
        );
      } else {
        response = await API.post(
          '/staff',
          data,
          getConfig()
        );
      }

      setSuccess(
        response.data.message ||
        (editingStaff
          ? 'Staff member updated successfully.'
          : 'Staff member added successfully.')
      );

      setShowForm(false);
      setEditingStaff(null);
      setFormData({ ...initialForm });

      await fetchStaff();

    } catch (err) {
      setError(
        err.response?.data?.message ||
        'Unable to save staff information.'
      );
    } finally {
      setSaving(false);
    }
  };

  // Delete staff member
  const handleDelete = async (member) => {
    const confirmed = window.confirm(
      `Are you sure you want to delete ${member.name}?`
    );

    if (!confirmed) return;

    try {
      setError('');
      setSuccess('');

      const response = await API.delete(
        `/staff/${member._id}`,
        getConfig()
      );

      setSuccess(
        response.data.message ||
        'Staff member deleted successfully.'
      );

      await fetchStaff();

    } catch (err) {
      setError(
        err.response?.data?.message ||
        'Unable to delete staff member.'
      );
    }
  };

  return (
    <div className="manage-staff-page">

      {/* Header */}
      <header className="staff-header">
        <div>
          <button
            className="staff-back-button"
            onClick={() => navigate('/admin/dashboard')}
          >
            <ArrowLeft size={17} />
            Back to Dashboard
          </button>

          <h1>Manage Staff</h1>
          <p>View and manage Lumina Salon staff members</p>
        </div>

        <button
          className="add-staff-button"
          onClick={handleAdd}
        >
          <Plus size={18} />
          Add New Staff
        </button>
      </header>

      {/* Messages */}
      {error && (
        <div className="staff-message staff-error">
          {error}
          <button onClick={() => setError('')}>
            <X size={16} />
          </button>
        </div>
      )}

      {success && (
        <div className="staff-message staff-success">
          {success}
          <button onClick={() => setSuccess('')}>
            <X size={16} />
          </button>
        </div>
      )}

      {/* Summary */}
      <section className="staff-summary">
        <div className="staff-summary-icon">
          <Users size={25} />
        </div>

        <div>
          <p>Total Staff Members</p>
          <h2>{staff.length}</h2>
        </div>
      </section>

      {/* Staff Table */}
      <section className="staff-table-section">

        <div className="staff-table-heading">
          <div>
            <h2>Staff Members</h2>
            <p>Manage staff information and employment details</p>
          </div>

          <div className="staff-search">
            <Search size={18} />

            <input
              type="text"
              placeholder="Search staff..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </div>
        </div>

        {loading ? (
          <p className="staff-loading">
            Loading staff members...
          </p>
        ) : (
          <div className="staff-table-wrapper">
            <table className="staff-table">

              <thead>
                <tr>
                  <th>Staff Member</th>
                  <th>Position</th>
                  <th>Specialization</th>
                  <th>Experience</th>
                  <th>Employment</th>
                  <th>Status</th>
                  <th>Actions</th>
                </tr>
              </thead>

              <tbody>
                {filteredStaff.length > 0 ? (
                  filteredStaff.map((member) => (
                    <tr key={member._id}>

                      <td>
                        <div className="staff-name-cell">

                          <StaffPhoto
                            photo={member.photo}
                            name={member.name}
                          />

                          <div>
                            <strong>{member.name}</strong>
                            <small>{member.email}</small>
                          </div>

                        </div>
                      </td>

                      <td>{member.position}</td>
                      <td>{member.specialization}</td>
                      <td>{member.experience} years</td>
                      <td>{member.employmentType}</td>

                      <td>
                        <span
                          className={
                            member.status === 'Active'
                              ? 'staff-status active-status'
                              : 'staff-status inactive-status'
                          }
                        >
                          {member.status}
                        </span>
                      </td>

                      <td>
                        <div className="staff-actions">

                          <button
                            title="Edit Staff"
                            onClick={() => handleEdit(member)}
                          >
                            <Edit size={17} />
                          </button>

                          <button
                            title="Delete Staff"
                            className="staff-delete-button"
                            onClick={() => handleDelete(member)}
                          >
                            <Trash2 size={17} />
                          </button>

                        </div>
                      </td>

                    </tr>
                  ))
                ) : (
                  <tr>
                    <td colSpan="7" className="staff-empty">
                      No staff members found.
                    </td>
                  </tr>
                )}
              </tbody>

            </table>
          </div>
        )}
      </section>

      {/* Add/Edit Staff Modal */}
      {showForm && (
        <div className="staff-modal-overlay">

          <div className="staff-modal">

            <div className="staff-modal-header">
              <h2>
                {editingStaff
                  ? 'Edit Staff Member'
                  : 'Add New Staff'}
              </h2>

              <button
                type="button"
                onClick={() => setShowForm(false)}
              >
                <X />
              </button>
            </div>

            <form onSubmit={handleSubmit}>

              <label>Full Name</label>
              <input
                name="name"
                value={formData.name}
                onChange={handleChange}
                placeholder="Enter full name"
                required
              />

              <label>Email Address</label>
              <input
                type="email"
                name="email"
                value={formData.email}
                onChange={handleChange}
                placeholder="Enter email"
                required
              />

              <label>Phone Number</label>
              <input
                type="tel"
                name="phone"
                value={formData.phone}
                onChange={handleChange}
                placeholder="8-digit Oman phone number"
                pattern="[79][0-9]{7}"
                title="Enter a valid 8-digit Oman phone number."
                required
              />

              <label>Position</label>
              <input
                name="position"
                value={formData.position}
                onChange={handleChange}
                placeholder="e.g. Hair Stylist"
                required
              />

              <label>Specialization</label>
              <input
                name="specialization"
                value={formData.specialization}
                onChange={handleChange}
                placeholder="e.g. Hair Styling"
                required
              />

              <label>Years of Experience</label>
              <input
                type="number"
                name="experience"
                min="0"
                step="1"
                value={formData.experience}
                onChange={handleChange}
                placeholder="Enter years of experience"
                required
              />

              <label>Employment Type</label>
              <select
                name="employmentType"
                value={formData.employmentType}
                onChange={handleChange}
                required
              >
                <option value="Full-time">Full-time</option>
                <option value="Part-time">Part-time</option>
                <option value="Contract">Contract</option>
              </select>

              <label>Photo Path or URL</label>
              <input
                type="text"
                name="photo"
                value={formData.photo}
                onChange={handleChange}
                placeholder="/images/staff/ahmed.jpg"
              />

              {/* Image Preview */}
              {formData.photo.trim() && (
                <div className="staff-photo-preview">
                  <p>Photo Preview</p>

                  <StaffPhoto
                    photo={formData.photo}
                    name={formData.name}
                  />
                </div>
              )}

              {editingStaff && (
                <>
                  <label>Status</label>

                  <select
                    name="status"
                    value={formData.status}
                    onChange={handleChange}
                  >
                    <option value="Active">Active</option>
                    <option value="Inactive">Inactive</option>
                  </select>
                </>
              )}

              <div className="staff-modal-actions">

                <button
                  type="button"
                  className="staff-cancel-button"
                  onClick={() => setShowForm(false)}
                >
                  Cancel
                </button>

                <button
                  type="submit"
                  className="staff-save-button"
                  disabled={saving}
                >
                  {saving
                    ? 'Saving...'
                    : editingStaff
                      ? 'Save Changes'
                      : 'Add Staff'}
                </button>

              </div>

            </form>
          </div>
        </div>
      )}

    </div>
  );
}

export default ManageStaff;
