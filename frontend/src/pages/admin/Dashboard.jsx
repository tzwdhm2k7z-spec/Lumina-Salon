
import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useDispatch } from 'react-redux';

import {
  Users,
  UserRound,
  CalendarDays,
  Wallet,
  Star,
  LogOut
} from 'lucide-react';

import API from '../../services/api';
import { logout } from '../../redux/store';
import './Dashboard.css';

function Dashboard() {
  const navigate = useNavigate();
  const dispatch = useDispatch();

  const [stats, setStats] = useState({
    totalCustomers: 0,
    totalStaff: 0,
    totalAppointments: 0,
    totalRevenue: 0,
    totalLoyaltyPoints: 0,
    popularServices: [],
    weeklyAppointments: []
  });

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    const token =
      localStorage.getItem('token') ||
      sessionStorage.getItem('token');

    const customerData =
      localStorage.getItem('customer') ||
      sessionStorage.getItem('customer');

    if (!token || !customerData) {
      navigate('/login', { replace: true });
      return;
    }

    let customer;

    try {
      customer = JSON.parse(customerData);
    } catch {
      navigate('/login', { replace: true });
      return;
    }

    if (customer.role !== 'admin') {
      navigate('/dashboard', { replace: true });
      return;
    }

    const fetchStats = async () => {
      try {
        const response = await API.get('/admin/dashboard', {
          headers: {
            Authorization: `Bearer ${token}`
          }
        });

        setStats(response.data);
      } catch (err) {
        setError(
          err.response?.data?.message ||
          'Unable to load dashboard information.'
        );
      } finally {
        setLoading(false);
      }
    };

    fetchStats();
  }, [navigate]);

  // Admin Logout
  const handleLogout = () => {
    dispatch(logout());

    localStorage.removeItem('token');
    localStorage.removeItem('customer');

    sessionStorage.removeItem('token');
    sessionStorage.removeItem('customer');

    navigate('/login', { replace: true });
  };

  if (loading) {
    return <div className="admin-loading">Loading dashboard...</div>;
  }

  return (
    <div className="admin-layout">

      <aside className="admin-sidebar">

        <div className="admin-brand">
          <h2>Lumina</h2>
          <span>Salon & Spa LLC</span>
        </div>

        <nav className="admin-navigation">

          <button
            className="admin-nav-item active"
            onClick={() => navigate('/admin/dashboard')}
          >
            <CalendarDays size={18} />
            Dashboard
          </button>

          <button
            className="admin-nav-item"
            onClick={() => navigate('/admin/customers')}
          >
            <Users size={18} />
            Manage Customers
          </button>

          <button
            className="admin-nav-item"
            onClick={() => navigate('/admin/staff')}
          >
            <UserRound size={18} />
            Manage Staff
          </button>

          <button
            className="admin-nav-item"
            onClick={() => navigate('/admin/services')}
          >
            <Star size={18} />
            Manage Services
          </button>

        </nav>

        <button
          className="admin-logout"
          onClick={handleLogout}
        >
          <LogOut size={18} />
          Logout
        </button>

      </aside>

      <main className="admin-main">

        <header className="admin-header">

          <div>
            <h1>Admin Dashboard</h1>
            <p>Welcome to Lumina Salon & Spa LLC</p>
          </div>

          <div className="admin-profile">
            <div className="admin-avatar">A</div>
            <span>Administrator</span>
          </div>

        </header>

        {error && (
          <div className="admin-error">{error}</div>
        )}

        {/* Statistics */}
        <section className="admin-stat-grid">

          <div className="admin-stat-card">
            <div className="admin-stat-icon">
              <Users />
            </div>
            <p>Total Customers</p>
            <h2>{stats.totalCustomers}</h2>
          </div>

          <div className="admin-stat-card">
            <div className="admin-stat-icon">
              <UserRound />
            </div>
            <p>Active Staff</p>
            <h2>{stats.totalStaff}</h2>
          </div>

          <div className="admin-stat-card">
            <div className="admin-stat-icon">
              <CalendarDays />
            </div>
            <p>Total Appointments</p>
            <h2>{stats.totalAppointments}</h2>
          </div>

          <div className="admin-stat-card">
            <div className="admin-stat-icon">
              <Wallet />
            </div>
            <p>Total Revenue</p>
            <h2>OMR {Number(stats.totalRevenue).toFixed(2)}</h2>
          </div>

        </section>

        {/* Charts */}
        <section className="admin-dashboard-grid">

          {/* Weekly Appointments */}
          <div className="admin-panel">

            <h2>Weekly Appointments</h2>

            {stats.weeklyAppointments.length === 0 ? (
              <p className="admin-empty">
                No appointment data available.
              </p>
            ) : (
              <div className="weekly-chart">

                {stats.weeklyAppointments.map((item) => {

                  const maxTotal = Math.max(
                    ...stats.weeklyAppointments.map(day => day.total),
                    1
                  );

                  const height = (item.total / maxTotal) * 100;

                  return (
                    <div className="chart-column" key={item._id}>

                      <strong>{item.total}</strong>

                      <div className="chart-bar-container">
                        <div
                          className="chart-bar"
                          style={{ height: `${height}%` }}
                        />
                      </div>

                      <span>{item._id}</span>

                    </div>
                  );
                })}

              </div>
            )}

          </div>

          {/* Popular Services Donut Chart */}
          <div className="admin-panel">

            <h2>Popular Services</h2>

            {stats.popularServices.length === 0 ? (
              <p className="admin-empty">
                No service data available.
              </p>
            ) : (
              (() => {

                const totalBookings = stats.popularServices.reduce(
                  (sum, service) => sum + service.totalBookings,
                  0
                );

                const colors = [
                  '#174f3d',
                  '#3c765b',
                  '#78a487',
                  '#a9c5a6',
                  '#d2dfc9',
                  '#e8eee4'
                ];

                let currentAngle = 0;

                const segments = stats.popularServices.map(
                  (service, index) => {

                    const percentage =
                      totalBookings > 0
                        ? (service.totalBookings / totalBookings) * 100
                        : 0;

                    const startAngle = currentAngle;

                    currentAngle += percentage;

                    return {
                      ...service,
                      percentage,
                      color: colors[index % colors.length],
                      startAngle,
                      endAngle: currentAngle
                    };
                  }
                );

                const gradient = segments
                  .map(
                    item =>
                      `${item.color} ${item.startAngle}% ${item.endAngle}%`
                  )
                  .join(', ');

                return (
                  <div className="donut-layout">

                    <div
                      className="donut-chart"
                      style={{
                        background: `conic-gradient(${gradient})`
                      }}
                    >

                      <div className="donut-center">
                        <strong>{totalBookings}</strong>
                        <span>Total Bookings</span>
                      </div>

                    </div>

                    <div className="donut-legend">

                      {segments.map((item, index) => (

                        <div
                          className="donut-legend-item"
                          key={index}
                        >

                          <span
                            className="donut-dot"
                            style={{
                              backgroundColor: item.color
                            }}
                          />

                          <span className="donut-name">
                            {item.serviceName}
                          </span>

                          <strong>
                            {Math.round(item.percentage)}%
                          </strong>

                        </div>

                      ))}

                    </div>

                  </div>
                );

              })()
            )}

          </div>

        </section>

        {/* Loyalty Overview */}
        <section className="admin-panel loyalty-panel">

          <h2>Customer Loyalty Overview</h2>

          <p>Total Loyalty Points</p>

          <h2>{stats.totalLoyaltyPoints}</h2>

        </section>

      </main>

    </div>
  );
}

export default Dashboard;
