
import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Search,
  Plus,
  Edit,
  Trash2,
  X,
  Scissors,
  Clock,
  Image as ImageIcon,
  Eye,
  EyeOff,
  ArrowLeft
} from 'lucide-react';

import API from '../../services/api';
import './ManageServices.css';

const initialForm = {
  name: '',
  category: '',
  description: '',
  duration: '',
  price: '',
  image: '',
  availability: true,
  status: 'Active',
  styles: [
    {
      name: '',
      description: '',
      price: '',
      duration: '',
      image: ''
    }
  ]
};

function getToken() {
  return (
    localStorage.getItem('token') ||
    sessionStorage.getItem('token')
  );
}

function getPhotoUrl(photo) {
  if (!photo) return '';

  if (photo.startsWith('http://') || photo.startsWith('https://')) {
    return photo;
  }

  if (photo.startsWith('/uploads/')) {
    //return `http://localhost:5000${photo}`;
      return `${import.meta.env.VITE_SERVER_URL || "http://localhost:5000"}${photo}`;
  }

  let cleanPath = photo.replace(/\\/g, '/');

  if (cleanPath.includes('/public/')) {
    cleanPath = cleanPath.split('/public/')[1];
    return `/${cleanPath}`;
  }

  return cleanPath.startsWith('/') ? cleanPath : `/${cleanPath}`;
}

function ServiceImage({ image, name }) {
  const [imageError, setImageError] = useState(false);

  useEffect(() => {
    setImageError(false);
  }, [image]);

  if (!image || imageError) {
    return (
      <div className="service-image-placeholder">
        <ImageIcon size={35} />
        <span>No Image</span>
      </div>
    );
  }

  return (
    <img
      src={getPhotoUrl(image)}
      alt={name || 'Service'}
      className="service-card-image"
      onError={() => setImageError(true)}
    />
  );
}

function ManageServices() {
  const navigate = useNavigate();

  const [services, setServices] = useState([]);
  const [search, setSearch] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('All');
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  const [showForm, setShowForm] = useState(false);
  const [editingService, setEditingService] = useState(null);
  const [formData, setFormData] = useState(initialForm);

  const [imageFile, setImageFile] = useState(null);
  const [imagePreview, setImagePreview] = useState('');

  const getConfig = () => ({
    headers: {
      Authorization: `Bearer ${getToken()}`
    }
  });

  const fetchServices = async () => {
    try {
      setLoading(true);
      setError('');

      const response = await API.get(
        '/services/admin/all',
        getConfig()
      );

      setServices(response.data.services || []);
    } catch (err) {
      console.error('Fetch services error:', err);

      setError(
        err.response?.data?.message ||
        'Unable to load services.'
      );
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    const customer =
      localStorage.getItem('customer') ||
      sessionStorage.getItem('customer');

    if (!getToken()) {
      navigate('/login');
      return;
    }

    if (customer) {
      try {
        const user = JSON.parse(customer);

        if (user.role !== 'admin') {
          navigate('/dashboard');
          return;
        }
      } catch {
        navigate('/login');
        return;
      }
    }

    fetchServices();
  }, []);

  const handleChange = (e) => {
    const { name, value, type, checked } = e.target;

    setFormData((previous) => ({
      ...previous,
      [name]: type === 'checkbox' ? checked : value
    }));
  };

  const handleImageChange = (e) => {
    const file = e.target.files[0];

    if (!file) return;

    if (!file.type.startsWith('image/')) {
      setError('Please select a valid image.');
      e.target.value = '';
      return;
    }

    if (file.size > 5 * 1024 * 1024) {
      setError('Image size must not exceed 5 MB.');
      e.target.value = '';
      return;
    }

    setError('');
    setImageFile(file);

    const previewUrl = URL.createObjectURL(file);
    setImagePreview(previewUrl);
  };

  const handleStyleChange = (index, field, value) => {
    setFormData((previous) => {
      const updatedStyles = [...previous.styles];

      updatedStyles[index] = {
        ...updatedStyles[index],
        [field]: value
      };

      return {
        ...previous,
        styles: updatedStyles
      };
    });
  };

  const addStyle = () => {
    setFormData((previous) => ({
      ...previous,
      styles: [
        ...previous.styles,
        {
          name: '',
          description: '',
          price: '',
          duration: '',
          image: ''
        }
      ]
    }));
  };

  const removeStyle = (index) => {
    setFormData((previous) => ({
      ...previous,
      styles: previous.styles.filter((_, i) => i !== index)
    }));
  };

  const handleAdd = () => {
    setEditingService(null);

    setFormData({
      ...initialForm,
      styles: [{ ...initialForm.styles[0] }]
    });

    setImageFile(null);
    setImagePreview('');

    setError('');
    setSuccess('');
    setShowForm(true);
  };

  const handleEdit = (service) => {
    setEditingService(service);

    setFormData({
      name: service.name || '',
      category: service.category || '',
      description: service.description || '',
      duration: service.duration ?? '',
      price: service.price ?? '',
      image: service.image || '',
      availability: service.availability ?? true,
      status: service.status || 'Active',
      styles:
        service.styles?.length > 0
          ? service.styles.map((style) => ({
              name: style.name || '',
              description: style.description || '',
              price: style.price ?? '',
              duration: style.duration ?? '',
              image: style.image || ''
            }))
          : [{ ...initialForm.styles[0] }]
    });

    setImageFile(null);
    setImagePreview(getPhotoUrl(service.image));

    setError('');
    setSuccess('');
    setShowForm(true);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();

    setError('');
    setSuccess('');

    if (!imageFile && !formData.image) {
      setError('Please select a service photo.');
      return;
    }

    if (!formData.name.trim() || !formData.category) {
      setError('Please enter the service name and category.');
      return;
    }

    if (
      formData.styles.some(
        (style) =>
          !style.name.trim() ||
          style.price === '' ||
          style.duration === ''
      )
    ) {
      setError(
        'Please complete the name, price and duration for every style.'
      );
      return;
    }

    const cleanedStyles = formData.styles.map((style) => ({
      ...style,
      price: Number(style.price),
      duration: Number(style.duration)
    }));

    const data = new FormData();

    data.append('name', formData.name.trim());
    data.append('category', formData.category);
    data.append('description', formData.description.trim());
    data.append('duration', Number(formData.duration));
    data.append('price', Number(formData.price));
    data.append('availability', formData.availability);
    data.append('status', formData.status);
    data.append('styles', JSON.stringify(cleanedStyles));

    if (imageFile) {
      data.append('image', imageFile);
    } else if (formData.image) {
      data.append('image', formData.image);
    }

    try {
      setSaving(true);

      const uploadConfig = {
        headers: {
          Authorization: `Bearer ${getToken()}`,
          'Content-Type': 'multipart/form-data'
        }
      };

      if (editingService) {
        await API.put(
          `/services/${editingService._id}`,
          data,
          uploadConfig
        );

        setSuccess('Service updated successfully.');
      } else {
        await API.post(
          '/services',
          data,
          uploadConfig
        );

        setSuccess('Service added successfully.');
      }

      setShowForm(false);
      setEditingService(null);
      setFormData(initialForm);
      setImageFile(null);
      setImagePreview('');

      await fetchServices();
    } catch (err) {
      console.error('Save service error:', err);

      setError(
        err.response?.data?.message ||
        'Unable to save the service. Please check the information.'
      );
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (service) => {
    const confirmed = window.confirm(
      `Are you sure you want to delete "${service.name}"?`
    );

    if (!confirmed) return;

    try {
      setError('');
      setSuccess('');

      await API.delete(
        `/services/${service._id}`,
        getConfig()
      );

      setSuccess('Service deleted successfully.');
      await fetchServices();
    } catch (err) {
      console.error('Delete service error:', err);

      setError(
        err.response?.data?.message ||
        'Unable to delete this service.'
      );
    }
  };

  const handleToggleStatus = async (service) => {
    const newStatus =
      service.status === 'Active' ? 'Inactive' : 'Active';

    try {
      setError('');
      setSuccess('');

      await API.put(
        `/services/${service._id}`,
        {
          status: newStatus,
          availability: newStatus === 'Active'
        },
        getConfig()
      );

      setSuccess(`Service ${newStatus.toLowerCase()} successfully.`);
      await fetchServices();
    } catch (err) {
      console.error('Update service status error:', err);

      setError(
        err.response?.data?.message ||
        'Unable to update service status.'
      );
    }
  };

  const categories = [
    'All',
    ...new Set(services.map((service) => service.category).filter(Boolean))
  ];

  const filteredServices = services.filter((service) => {
    const searchValue = search.toLowerCase();

    const matchesSearch =
      service.name?.toLowerCase().includes(searchValue) ||
      service.category?.toLowerCase().includes(searchValue) ||
      service.description?.toLowerCase().includes(searchValue);

    const matchesCategory =
      categoryFilter === 'All' ||
      service.category === categoryFilter;

    return matchesSearch && matchesCategory;
  });

  const activeCount = services.filter(
    (service) => service.status === 'Active'
  ).length;

  const inactiveCount = services.length - activeCount;

  return (
    <div className="manage-services-page">

      <div className="manage-services-header">
        <div>
          <button
            className="back-button"
            onClick={() => navigate('/admin/dashboard')}
          >
            <ArrowLeft size={18} />
            Back to Dashboard
          </button>

          <h1>Manage Services</h1>
          <p>Manage salon services, prices, photos and availability.</p>
        </div>

        <button className="add-service-btn" onClick={handleAdd}>
          <Plus size={18} />
          Add New Service
        </button>
      </div>

      {error && (
        <div className="service-message error-message">
          {error}
          <button onClick={() => setError('')}>
            <X size={16} />
          </button>
        </div>
      )}

      {success && (
        <div className="service-message success-message">
          {success}
          <button onClick={() => setSuccess('')}>
            <X size={16} />
          </button>
        </div>
      )}

      <div className="service-summary">
        <div className="service-summary-card">
          <div className="summary-icon">
            <Scissors size={24} />
          </div>
          <div>
            <h3>{services.length}</h3>
            <p>Total Services</p>
          </div>
        </div>

        <div className="service-summary-card">
          <div className="summary-icon">
            <Eye size={24} />
          </div>
          <div>
            <h3>{activeCount}</h3>
            <p>Active Services</p>
          </div>
        </div>

        <div className="service-summary-card">
          <div className="summary-icon">
            <EyeOff size={24} />
          </div>
          <div>
            <h3>{inactiveCount}</h3>
            <p>Inactive Services</p>
          </div>
        </div>
      </div>

      <div className="service-filters">
        <div className="service-search">
          <Search size={19} />
          <input
            type="text"
            placeholder="Search services..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </div>

        <select
          value={categoryFilter}
          onChange={(e) => setCategoryFilter(e.target.value)}
        >
          {categories.map((category) => (
            <option key={category} value={category}>
              {category === 'All' ? 'All Categories' : category}
            </option>
          ))}
        </select>
      </div>

      {loading ? (
        <div className="services-loading">
          Loading services...
        </div>
      ) : filteredServices.length === 0 ? (
        <div className="empty-services">
          <Scissors size={40} />
          <h3>No Services Found</h3>
          <p>Add a new service or change your search.</p>
        </div>
      ) : (
        <div className="services-grid">
          {filteredServices.map((service) => (
            <div className="admin-service-card" key={service._id}>

              <div className="service-card-image-wrapper">
                <ServiceImage
                  image={service.image}
                  name={service.name}
                />

                <span
                  className={`service-status ${
                    service.status === 'Active' ? 'active' : 'inactive'
                  }`}
                >
                  {service.status}
                </span>
              </div>

              <div className="admin-service-content">
                <span className="service-category">
                  {service.category}
                </span>

                <h3>{service.name}</h3>

                <p className="service-description">
                  {service.description}
                </p>

                <div className="service-information">
                  <span>
                    <Clock size={16} />
                    {service.duration} min
                  </span>

                  <span>
                    OMR {Number(service.price).toFixed(2)}
                  </span>
                </div>

                {service.styles?.length > 0 && (
                  <p className="service-style-count">
                    {service.styles.length} style(s) available
                  </p>
                )}

                <div className="service-card-actions">
                  <button
                    className="edit-service-btn"
                    onClick={() => handleEdit(service)}
                  >
                    <Edit size={16} />
                    Edit
                  </button>

                  <button
                    className="toggle-service-btn"
                    onClick={() => handleToggleStatus(service)}
                  >
                    {service.status === 'Active' ? (
                      <>
                        <EyeOff size={16} />
                        Deactivate
                      </>
                    ) : (
                      <>
                        <Eye size={16} />
                        Activate
                      </>
                    )}
                  </button>

                  <button
                    className="delete-service-btn"
                    onClick={() => handleDelete(service)}
                  >
                    <Trash2 size={16} />
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      {showForm && (
        <div
          className="service-modal-overlay"
          onClick={() => {
            setShowForm(false);
            setEditingService(null);
            setImageFile(null);
            setImagePreview('');
          }}
        >
          <div
            className="service-modal"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="service-modal-header">
              <div>
                <h2>
                  {editingService ? 'Edit Service' : 'Add New Service'}
                </h2>
                <p>Enter the service information below.</p>
              </div>

              <button
                className="close-modal-btn"
                onClick={() => {
                  setShowForm(false);
                  setEditingService(null);
                  setImageFile(null);
                  setImagePreview('');
                }}
              >
                <X size={22} />
              </button>
            </div>

            <form onSubmit={handleSubmit}>
              <div className="service-form-grid">

                <div className="form-group">
                  <label>Service Name *</label>
                  <input
                    type="text"
                    name="name"
                    value={formData.name}
                    onChange={handleChange}
                    placeholder="Enter service name"
                    required
                  />
                </div>

                <div className="form-group">
                  <label>Category *</label>
                  <input
                    type="text"
                    name="category"
                    value={formData.category}
                    onChange={handleChange}
                    placeholder="Enter or select a category"
                    list="service-categories"
                    required
                  />

                  <datalist id="service-categories">
                    <option value="Hair Styling" />
                    <option value="Facial Treatment" />
                    <option value="Full Body Massage" />
                    <option value="Manicure" />
                    <option value="Makeup" />
                  </datalist>
                </div>

                <div className="form-group full-width">
                  <label>Description *</label>
                  <textarea
                    name="description"
                    value={formData.description}
                    onChange={handleChange}
                    placeholder="Enter service description"
                    rows="3"
                    required
                  />
                </div>

                <div className="form-group">
                  <label>Duration (minutes) *</label>
                  <input
                    type="number"
                    name="duration"
                    value={formData.duration}
                    onChange={handleChange}
                    min="1"
                    placeholder="Example: 60"
                    required
                  />
                </div>

                <div className="form-group">
                  <label>Price (OMR) *</label>
                  <input
                    type="number"
                    name="price"
                    value={formData.price}
                    onChange={handleChange}
                    min="0"
                    step="0.01"
                    placeholder="Example: 18"
                    required
                  />
                </div>

                <div className="form-group full-width">
                  <label>Service Photo *</label>

                  <input
                    type="file"
                    accept="image/*"
                    onChange={handleImageChange}
                  />

                  <small>
                    Choose an image from your computer. Maximum size: 5 MB.
                  </small>

                  {(imagePreview || formData.image) && (
                    <div className="service-photo-preview">
                      <p>Photo Preview</p>

                      <img
                        src={imagePreview || getPhotoUrl(formData.image)}
                        alt="Selected service"
                        onError={(e) => {
                          e.currentTarget.style.display = 'none';
                        }}
                      />
                    </div>
                  )}
                </div>

                <div className="form-group full-width">
                  <label className="checkbox-label">
                    <input
                      type="checkbox"
                      name="availability"
                      checked={formData.availability}
                      onChange={handleChange}
                    />
                    Service is available for customers
                  </label>
                </div>

                <div className="form-group">
                  <label>Status</label>
                  <select
                    name="status"
                    value={formData.status}
                    onChange={handleChange}
                  >
                    <option value="Active">Active</option>
                    <option value="Inactive">Inactive</option>
                  </select>
                </div>
              </div>

              <div className="service-styles-section">
                <div className="styles-heading">
                  <div>
                    <h3>Service Styles</h3>
                    <p>Add the available styles for this service.</p>
                  </div>

                  <button
                    type="button"
                    className="add-style-btn"
                    onClick={addStyle}
                  >
                    <Plus size={16} />
                    Add Style
                  </button>
                </div>

                {formData.styles.map((style, index) => (
                  <div className="style-form-card" key={index}>
                    <div className="style-form-heading">
                      <h4>Style {index + 1}</h4>

                      {formData.styles.length > 1 && (
                        <button
                          type="button"
                          onClick={() => removeStyle(index)}
                          className="remove-style-btn"
                        >
                          <Trash2 size={16} />
                          Remove
                        </button>
                      )}
                    </div>

                    <div className="service-form-grid">
                      <div className="form-group">
                        <label>Style Name *</label>
                        <input
                          type="text"
                          value={style.name}
                          onChange={(e) =>
                            handleStyleChange(index, 'name', e.target.value)
                          }
                          placeholder="Example: Natural Makeup"
                          required
                        />
                      </div>

                      <div className="form-group">
                        <label>Style Price (OMR) *</label>
                        <input
                          type="number"
                          min="0"
                          step="0.01"
                          value={style.price}
                          onChange={(e) =>
                            handleStyleChange(index, 'price', e.target.value)
                          }
                          required
                        />
                      </div>

                      <div className="form-group">
                        <label>Duration (minutes) *</label>
                        <input
                          type="number"
                          min="1"
                          value={style.duration}
                          onChange={(e) =>
                            handleStyleChange(index, 'duration', e.target.value)
                          }
                          required
                        />
                      </div>

                      <div className="form-group">
                        <label>Style Description</label>
                        <input
                          type="text"
                          value={style.description}
                          onChange={(e) =>
                            handleStyleChange(
                              index,
                              'description',
                              e.target.value
                            )
                          }
                          placeholder="Enter style description"
                        />
                      </div>
                    </div>
                  </div>
                ))}
              </div>

              {error && (
                <div className="service-message error-message">
                  {error}
                </div>
              )}

              <div className="service-form-actions">
                <button
                  type="button"
                  className="cancel-service-btn"
                  onClick={() => {
                    setShowForm(false);
                    setEditingService(null);
                    setImageFile(null);
                    setImagePreview('');
                  }}
                  disabled={saving}
                >
                  Cancel
                </button>

                <button
                  type="submit"
                  className="save-service-btn"
                  disabled={saving}
                >
                  {saving
                    ? 'Saving...'
                    : editingService
                    ? 'Update Service'
                    : 'Add Service'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}

export default ManageServices;
