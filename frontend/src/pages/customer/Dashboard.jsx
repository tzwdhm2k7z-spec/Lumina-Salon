
import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useDispatch } from 'react-redux';

import {
  Home,
  CalendarPlus,
  Scissors,
  CalendarDays,
  Gift,
  UserRound,
  MapPin,
  Phone,
  Mail,
  Clock,
  ArrowRight,
  Sparkles,
  LogOut
} from 'lucide-react';

import API from '../../services/api';
import { logout } from '../../redux/store';
import './Dashboard.css';

function getServiceImage(image) {
  if (!image) return '';

  if (image.startsWith('http://') || image.startsWith('https://')) {
    return image;
  }

  if (image.startsWith('/uploads/')) {
    //return `http://localhost:5000${image}`;
      return `${import.meta.env.VITE_SERVER_URL || "http://localhost:5000"}${image}`;
  }

  return image.startsWith('/') ? image : `/${image}`;
}

// Convert time into minutes for correct sorting
function convertTimeToMinutes(time) {
  if (!time) return 0;

  const match = String(time)
    .trim()
    .match(/^(\d{1,2}):(\d{2})\s*(AM|PM)?$/i);

  if (!match) return 0;

  let hours = Number(match[1]);
  const minutes = Number(match[2]);
  const period = match[3]?.toUpperCase();

  if (period === 'PM' && hours !== 12) {
    hours += 12;
  }

  if (period === 'AM' && hours === 12) {
    hours = 0;
  }

  return hours * 60 + minutes;
}

// Format time as 12-hour AM/PM
function formatAppointmentTime(time) {
  if (!time) return 'Not available';

  const match = String(time)
    .trim()
    .match(/^(\d{1,2}):(\d{2})\s*(AM|PM)?$/i);

  if (!match) return time;

  let hours = Number(match[1]);
  const minutes = match[2];
  let period = match[3]?.toUpperCase();

  // Convert 24-hour time into 12-hour time
  if (!period) {
    period = hours >= 12 ? 'PM' : 'AM';
    hours = hours % 12 || 12;
  }

  return `${String(hours).padStart(2, '0')}:${minutes} ${period}`;
}

// Get appointment date in YYYY-MM-DD format
function getAppointmentDateKey(date) {
  if (!date) return '';

  const dateString = String(date);

  if (/^\d{4}-\d{2}-\d{2}/.test(dateString)) {
    return dateString.substring(0, 10);
  }

  const parsedDate = new Date(date);

  if (Number.isNaN(parsedDate.getTime())) {
    return '';
  }

  const parts = new Intl.DateTimeFormat('en-CA', {
    timeZone: 'Asia/Muscat',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit'
  }).formatToParts(parsedDate);

  const year = parts.find((p) => p.type === 'year').value;
  const month = parts.find((p) => p.type === 'month').value;
  const day = parts.find((p) => p.type === 'day').value;

  return `${year}-${month}-${day}`;
}

function Dashboard() {
  const navigate = useNavigate();
  const dispatch = useDispatch();

  const customer = JSON.parse(
    localStorage.getItem('customer') ||
    sessionStorage.getItem('customer') ||
    'null'
  );

  const customerId = customer?.id || customer?._id;

  const [services, setServices] = useState([]);
  const [loadingServices, setLoadingServices] = useState(true);
  const [serviceError, setServiceError] = useState('');

  const [nextAppointment, setNextAppointment] = useState(null);
  const [loadingAppointment, setLoadingAppointment] = useState(true);

  // Latest loyalty points from MongoDB
  const [loyaltyPoints, setLoyaltyPoints] = useState(
    customer?.loyaltyPoints || 0
  );

  const handleLogout = () => {
    dispatch(logout());

    localStorage.removeItem('token');
    localStorage.removeItem('customer');

    sessionStorage.removeItem('token');
    sessionStorage.removeItem('customer');

    navigate('/login', { replace: true });
  };

  // Load popular services
  useEffect(() => {
    const fetchServices = async () => {
      try {
        const response = await API.get('/services');

        setServices(response.data.services || []);
      } catch (error) {
        console.error('Error loading services:', error);
        setServiceError('Unable to load popular services.');
      } finally {
        setLoadingServices(false);
      }
    };

    fetchServices();
  }, []);

  // Load appointments and latest loyalty points
  useEffect(() => {
    if (!customerId) {
      console.error('Customer ID not found.');
      setLoadingAppointment(false);
      return;
    }

    const fetchDashboardData = async () => {
      // First, load appointments.
      // The backend checks and completes appointments
      // whose scheduled end time has passed.
      try {
        const response = await API.get(
          `/appointments/customer/${customerId}`
        );

        const appointmentList = Array.isArray(response.data)
          ? response.data
          : response.data?.appointments || [];

        // Remove cancelled and completed appointments
        const upcomingAppointments = appointmentList.filter(
          (appointment) => {
            const status = (appointment.status || '').toLowerCase();

            return (
              status !== 'cancelled' &&
              status !== 'completed'
            );
          }
        );

        // Sort by date first, then by time
        upcomingAppointments.sort((a, b) => {
          const dateA = getAppointmentDateKey(a.appointmentDate);
          const dateB = getAppointmentDateKey(b.appointmentDate);

          if (dateA !== dateB) {
            return dateA.localeCompare(dateB);
          }

          return (
            convertTimeToMinutes(a.appointmentTime) -
            convertTimeToMinutes(b.appointmentTime)
          );
        });

        setNextAppointment(upcomingAppointments[0] || null);

      } catch (error) {
        console.error(
          'Error loading appointments:',
          error.response?.data || error
        );
      } finally {
        setLoadingAppointment(false);
      }

      // Fetch the latest customer information from MongoDB
      try {
        const customerResponse = await API.get(
          `/customers/${customerId}`
        );

        const latestCustomer = customerResponse.data.customer;

        if (latestCustomer) {
          // Update the points displayed on the dashboard
          setLoyaltyPoints(latestCustomer.loyaltyPoints || 0);

          // Update the saved customer information
          const updatedCustomer = {
            ...customer,
            ...latestCustomer
          };

          if (localStorage.getItem('customer')) {
            localStorage.setItem(
              'customer',
              JSON.stringify(updatedCustomer)
            );
          } else {
            sessionStorage.setItem(
              'customer',
              JSON.stringify(updatedCustomer)
            );
          }
        }

      } catch (error) {
        console.error(
          'Error loading loyalty points:',
          error.response?.data || error
        );
      }
    };

    // Load dashboard data when the page opens
    fetchDashboardData();

    // Refresh dashboard data every minute
    const interval = setInterval(() => {
      fetchDashboardData();
    }, 60000);

    return () => clearInterval(interval);
  }, [customerId]);

  const getServiceIcon = (service) => {
    const name = (service.name || '').toLowerCase();
    const category = (service.category || '').toLowerCase();

    if (name.includes('hair') || category.includes('hair')) {
      return '✂️';
    }

    if (name.includes('facial') || category.includes('skin')) {
      return '🌸';
    }

    if (name.includes('massage') || category.includes('relax')) {
      return '🌿';
    }

    if (
      name.includes('manicure') ||
      name.includes('pedicure') ||
      category.includes('nail')
    ) {
      return '💅';
    }

    return '✨';
  };

  const menuItems = [
    { name: 'Dashboard', icon: Home, path: '/dashboard' },
    { name: 'Book Appointment', icon: CalendarPlus, path: '/services' },
    { name: 'Services', icon: Scissors, path: '/services' },
    { name: 'My Appointments', icon: CalendarDays, path: '/appointments' },
    { name: 'Loyalty & Rewards', icon: Gift, path: '/loyalty' },
    { name: 'Profile', icon: UserRound, path: '/profile' },
    { name: 'Location', icon: MapPin, path: '/location' }
  ];

  const formatAppointmentDate = (date) => {
    if (!date) return '';

    return new Date(date).toLocaleDateString('en-GB', {
      day: '2-digit',
      month: 'short',
      year: 'numeric',
      timeZone: 'Asia/Muscat'
    });
  };

  return (
    <div className="dashboard-page">

      {/* Top Navigation */}
      <header className="dashboard-header">
        <div className="dashboard-logo">
          <Sparkles size={22} />
          <span>Lumina Salon & Spa LLC</span>
        </div>

        <nav className="top-navigation">
          <Link to="/dashboard">Home</Link>
          <Link to="/services">Services</Link>
          <Link to="/location">Contact</Link>
          <Link to="/loyalty">Loyalty & Rewards</Link>
        </nav>

        <Link to="/profile" className="dashboard-user">
          <UserRound size={23} />
          <span>My Profile</span>
        </Link>
      </header>

      <div className="dashboard-layout">

        {/* Sidebar */}
        <aside className="dashboard-sidebar">
          {menuItems.map((item, index) => {
            const Icon = item.icon;

            return (
              <Link
                to={item.path}
                className={`sidebar-link ${
                  index === 0 ? 'active' : ''
                }`}
                key={item.name}
              >
                <Icon size={18} />
                <span>{item.name}</span>
              </Link>
            );
          })}

          <button
            type="button"
            className="sidebar-link logout-button"
            onClick={handleLogout}
          >
            <LogOut size={18} />
            <span>Logout</span>
          </button>
        </aside>

        {/* Main Content */}
        <main className="dashboard-main">

          <div className="welcome-heading">
            <h1>Good morning, {customer?.name || 'Customer'}.</h1>
            <p>Take care of yourself. You deserve it. 🌿</p>
          </div>

          {/* Appointment and Loyalty Cards */}
          <div className="dashboard-summary">

            {/* Next Appointment */}
            <div className="summary-card">
              <div className="summary-icon">
                <CalendarDays />
              </div>

              <div className="next-appointment-info">
                <h3>Next Appointment</h3>

                {loadingAppointment ? (
                  <p>Loading appointment...</p>
                ) : nextAppointment ? (
                  <>
                    <p>
                      {nextAppointment.serviceId?.name || 'Salon Service'}
                    </p>

                    <p>
                      {formatAppointmentDate(
                        nextAppointment.appointmentDate
                      )}
                    </p>

                    <p>
                      {formatAppointmentTime(
                        nextAppointment.appointmentTime
                      )}
                    </p>
                  </>
                ) : (
                  <p>No upcoming appointments</p>
                )}
              </div>

              <button
                type="button"
                className="small-action"
                onClick={() => navigate('/appointments')}
              >
                View Details <ArrowRight size={14} />
              </button>
            </div>

            {/* Loyalty Points */}
            <div className="summary-card">
              <div className="summary-icon">
                <Gift />
              </div>

              <div>
                <h3>Loyalty Points</h3>
                <p>{loyaltyPoints} points</p>
              </div>

              <button
                type="button"
                className="small-action"
                onClick={() => navigate('/loyalty')}
              >
                View Rewards <ArrowRight size={14} />
              </button>
            </div>

          </div>

          {/* Quick Links */}
          <div className="quick-links">

            <Link to="/services" className="quick-link">
              <Scissors />
              <span>Browse Services</span>
            </Link>

            <Link to="/services" className="quick-link">
              <CalendarPlus />
              <span>Book an Appointment</span>
            </Link>

            <Link to="/appointments" className="quick-link">
              <CalendarDays />
              <span>View My Appointments</span>
            </Link>

            <Link to="/loyalty" className="quick-link">
              <Gift />
              <span>Loyalty & Rewards</span>
            </Link>

          </div>

          {/* Popular Services */}
          <section className="popular-section">

            <div className="section-heading">
              <h2>Popular Services</h2>

              <Link to="/services">
                View All <ArrowRight size={15} />
              </Link>
            </div>

            {loadingServices && (
              <p>Loading services...</p>
            )}

            {serviceError && (
              <p className="services-error">{serviceError}</p>
            )}

            {!loadingServices &&
              !serviceError &&
              services.length === 0 && (
                <p>No services available at the moment.</p>
              )}

            {!loadingServices &&
              !serviceError &&
              services.length > 0 && (
                <div className="services-grid">

                  {services.map((service) => (
                    <div
                      className="service-card"
                      key={service._id}
                    >

                      <div className="service-image">

                        {service.image ? (
                          <img
                            src={getServiceImage(service.image)}
                            alt={service.name}
                            onError={(e) => {
                              e.currentTarget.style.display = 'none';

                              if (e.currentTarget.nextElementSibling) {
                                e.currentTarget.nextElementSibling.style.display = 'block';
                              }
                            }}
                          />
                        ) : null}

                        <span
                          style={{
                            display: service.image ? 'none' : 'block'
                          }}
                        >
                          {getServiceIcon(service)}
                        </span>

                      </div>

                      <h3>{service.name}</h3>
                      <p>{service.category}</p>

                      <Link
                        to={`/services?serviceId=${service._id}&from=dashboard`}
                        className="view-service-button"
                      >
                        View Service
                      </Link>

                    </div>
                  ))}

                </div>
              )}

          </section>

        </main>

        {/* Right Sidebar */}
        <aside className="dashboard-right">

          <div className="beauty-banner">
            <span>Beauty</span>
            <h2>Wellness<br />Confidence</h2>
            <p>Lumina Salon & Spa</p>
          </div>

          <div className="quick-info">
            <h3>Quick Info</h3>

            <p><Phone size={16} /> +968 24 000 000</p>
            <p><MapPin size={16} /> Al Dakhiliyah, Al Hamra</p>
            <p><Mail size={16} /> info@luminaspa.com</p>
            <p><Clock size={16} /> Opening Hours:9:00am to 7:00pm</p>
          </div>

          <div className="dashboard-quote">
            <Sparkles size={20} />
            <p>
              "Self care is not a luxury,
              it's a necessity."
            </p>
            <span>— Lumina Salon & Spa</span>
          </div>

        </aside>

      </div>

      <footer className="dashboard-footer">
        © 2026 Lumina Salon & Spa LLC · Muscat, Oman
      </footer>

    </div>
  );
}

export default Dashboard;
