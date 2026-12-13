
import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Search,
  Eye,
  Edit,
  Trash2,
  ArrowLeft,
  X,
  Users
} from 'lucide-react';

import API from '../../services/api';
import './ManageCustomers.css';

function ManageCustomers() {
  const navigate = useNavigate();

  const [customers, setCustomers] = useState([]);
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  const [selectedCustomer, setSelectedCustomer] = useState(null);
  const [appointments, setAppointments] = useState([]);
  const [showDetails, setShowDetails] = useState(false);

  const [editingCustomer, setEditingCustomer] = useState(null);
  const [formData, setFormData] = useState({
    name: '',
    email: '',
    phone: '',
    loyaltyPoints: 0
  });

  const getToken = () =>
    localStorage.getItem('token') ||
    sessionStorage.getItem('token');

  // Load customers
  const fetchCustomers = async () => {
    try {
      setLoading(true);
      setError('');

      const response = await API.get('/admin/customers', {
        headers: {
          Authorization: `Bearer ${getToken()}`
        }
      });

      setCustomers(response.data.customers || []);
    } catch (err) {
      setError(
        err.response?.data?.message ||
        'Unable to load customers.'
      );
    } finally {
      setLoading(false);
    }
  };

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

      fetchCustomers();
    } catch {
      navigate('/login');
    }
  }, [navigate]);

  // Search customers
  const filteredCustomers = customers.filter((customer) => {
    const searchValue = search.toLowerCase();

    return (
      customer.name?.toLowerCase().includes(searchValue) ||
      customer.email?.toLowerCase().includes(searchValue) ||
      customer.phone?.includes(searchValue)
    );
  });

  // Open customer details
  const handleView = async (id) => {
    try {
      setError('');

      const response = await API.get(
        `/admin/customers/${id}`,
        {
          headers: {
            Authorization: `Bearer ${getToken()}`
          }
        }
      );

      setSelectedCustomer(response.data.customer);
      setAppointments(response.data.appointments || []);
      setShowDetails(true);
    } catch (err) {
      setError(
        err.response?.data?.message ||
        'Unable to load customer details.'
      );
    }
  };

  // Open edit form
  const handleEdit = (customer) => {
    setEditingCustomer(customer);

    setFormData({
      name: customer.name || '',
      email: customer.email || '',
      phone: customer.phone || '',
      loyaltyPoints: customer.loyaltyPoints || 0
    });
  };

  // Update form values
  const handleChange = (e) => {
    const { name, value } = e.target;

    setFormData((previous) => ({
      ...previous,
      [name]: value
    }));
  };

  // Save customer changes
  const handleUpdate = async (e) => {
    e.preventDefault();

    try {
      setError('');
      setSuccess('');

      const response = await API.put(
        `/admin/customers/${editingCustomer._id}`,
        {
          ...formData,
          loyaltyPoints: Number(formData.loyaltyPoints)
        },
        {
          headers: {
            Authorization: `Bearer ${getToken()}`
          }
        }
      );

      setSuccess(response.data.message);
      setEditingCustomer(null);

      await fetchCustomers();
    } catch (err) {
      setError(
        err.response?.data?.message ||
        'Unable to update customer.'
      );
    }
  };

  // Delete customer
  const handleDelete = async (customer) => {
    const confirmed = window.confirm(
      `Are you sure you want to delete ${customer.name}?`
    );

    if (!confirmed) return;

    try {
      setError('');
      setSuccess('');

      const response = await API.delete(
        `/admin/customers/${customer._id}`,
        {
          headers: {
            Authorization: `Bearer ${getToken()}`
          }
        }
      );

      setSuccess(response.data.message);
      await fetchCustomers();
    } catch (err) {
      setError(
        err.response?.data?.message ||
        'Unable to delete customer.'
      );
    }
  };

  const formatDate = (date) => {
    if (!date) return 'Not available';

    return new Date(date).toLocaleDateString();
  };

  return (
    <div className="manage-customers-page">

      {/* Header */}
      <header className="customers-header">
        <div>
          <button
            className="customers-back-button"
            onClick={() => navigate('/admin/dashboard')}
          >
            <ArrowLeft size={17} />
            Back to Dashboard
          </button>

          <h1>Manage Customers</h1>
          <p>View and manage Lumina Salon customers</p>
        </div>

        <div className="customers-header-icon">
          <Users size={25} />
        </div>
      </header>

      {/* Messages */}
      {error && (
        <div className="customers-message error-message">
          {error}
          <button onClick={() => setError('')}>
            <X size={16} />
          </button>
        </div>
      )}

      {success && (
        <div className="customers-message success-message">
          {success}
          <button onClick={() => setSuccess('')}>
            <X size={16} />
          </button>
        </div>
      )}

      {/* Customer summary */}
      <section className="customers-summary">
        <div className="customers-summary-icon">
          <Users size={25} />
        </div>

        <div>
          <p>Total Customers</p>
          <h2>{customers.length}</h2>
        </div>
      </section>

      {/* Customer table */}
      <section className="customers-table-section">

        <div className="customers-table-heading">
          <div>
            <h2>Customer List</h2>
            <p>Manage registered customer information</p>
          </div>

          <div className="customers-search">
            <Search size={18} />

            <input
              type="text"
              placeholder="Search customers..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </div>
        </div>

        {loading ? (
          <p className="customers-loading">
            Loading customers...
          </p>
        ) : (
          <div className="customers-table-wrapper">
            <table className="customers-table">
              <thead>
                <tr>
                  <th>Customer</th>
                  <th>Email Address</th>
                  <th>Phone Number</th>
                  <th>Loyalty Points</th>
                  <th>Actions</th>
                </tr>
              </thead>

              <tbody>
                {filteredCustomers.length > 0 ? (
                  filteredCustomers.map((customer) => (
                    <tr key={customer._id}>
                      <td>
                        <div className="customer-name-cell">
                          <div className="customer-avatar">
  {customer.profilePicture ? (
    <img
      src={
        customer.profilePicture.startsWith("http")
          ? customer.profilePicture
          //: `http://localhost:5000${customer.profilePicture}`
          :`${import.meta.env.VITE_SERVER_URL || "http://localhost:5000"}${customer.profilePicture}`
      }
      alt={customer.name}
      onError={(e) => {
        e.currentTarget.style.display = "none";
      }}
    />
  ) : (
    customer.name?.charAt(0).toUpperCase()
  )}
</div>

                          <strong>{customer.name}</strong>
                        </div>
                      </td>

                      <td>{customer.email}</td>
                      <td>{customer.phone}</td>

                      <td>
                        <span className="loyalty-badge">
                          {customer.loyaltyPoints || 0} points
                        </span>
                      </td>

                      <td>
                        <div className="customer-actions">
                          <button
                            title="View Details"
                            onClick={() => handleView(customer._id)}
                          >
                            <Eye size={17} />
                          </button>

                          <button
                            title="Edit Customer"
                            onClick={() => handleEdit(customer)}
                          >
                            <Edit size={17} />
                          </button>

                          <button
                            title="Delete Customer"
                            className="delete-action"
                            onClick={() => handleDelete(customer)}
                          >
                            <Trash2 size={17} />
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))
                ) : (
                  <tr>
                    <td colSpan="5" className="no-customers">
                      No customers found.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        )}
      </section>

      {/* Edit Customer Modal */}
      {editingCustomer && (
        <div className="customers-modal-overlay">
          <div className="customers-modal">

            <div className="customers-modal-header">
              <h2>Edit Customer</h2>

              <button onClick={() => setEditingCustomer(null)}>
                <X />
              </button>
            </div>

            <form onSubmit={handleUpdate}>

              <label>Full Name</label>
              <input
                type="text"
                name="name"
                value={formData.name}
                onChange={handleChange}
                required
              />

              <label>Email Address</label>
              <input
                type="email"
                name="email"
                value={formData.email}
                onChange={handleChange}
                required
              />

              <label>Phone Number</label>
              <input
                type="tel"
                name="phone"
                value={formData.phone}
                onChange={handleChange}
                required
              />

              <label>Loyalty Points</label>
              <input
                type="number"
                name="loyaltyPoints"
                min="0"
                step="1"
                value={formData.loyaltyPoints}
                onChange={handleChange}
                required
              />

              <div className="customers-modal-actions">
                <button
                  type="button"
                  className="cancel-button"
                  onClick={() => setEditingCustomer(null)}
                >
                  Cancel
                </button>

                <button type="submit" className="save-button">
                  Save Changes
                </button>
              </div>

            </form>
          </div>
        </div>
      )}

      {/* Customer Details Modal */}
      {showDetails && selectedCustomer && (
        <div className="customers-modal-overlay">
          <div className="customers-modal details-modal">

            <div className="customers-modal-header">
              <h2>Customer Details</h2>

              <button onClick={() => setShowDetails(false)}>
                <X />
              </button>
            </div>

            <div className="customer-detail-info">
              <h3>{selectedCustomer.name}</h3>
              <p>{selectedCustomer.email}</p>
              <p>Phone: {selectedCustomer.phone}</p>
              <p>
                Loyalty Points: {selectedCustomer.loyaltyPoints || 0}
              </p>
              <p>
                Registered: {formatDate(selectedCustomer.createdAt)}
              </p>
            </div>

            <h3 className="appointment-history-title">
              Appointment History
            </h3>

            {appointments.length > 0 ? (
              <div className="appointment-history-list">
                {appointments.map((appointment) => (
                  <div
                    className="appointment-history-item"
                    key={appointment._id}
                  >
                    <div>
                      <strong>
                        {appointment.serviceId?.name || 'Service'}
                      </strong>

                      <p>
                        {formatDate(appointment.appointmentDate)}
                        {' • '}
                        {appointment.appointmentTime}
                      </p>
                    </div>

                    <span className="appointment-status">
                      {appointment.status}
                    </span>
                  </div>
                ))}
              </div>
            ) : (
              <p className="no-appointment-history">
                No appointment history available.
              </p>
            )}

            <button
              className="details-close-button"
              onClick={() => setShowDetails(false)}
            >
              Close
            </button>

          </div>
        </div>
      )}

    </div>
  );
}

export default ManageCustomers;
