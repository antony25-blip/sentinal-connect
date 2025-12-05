import React, { useEffect, useState } from "react";
import { useNavigate } from 'react-router-dom';
import API from '../api';

const AdminDashboard = () => {
  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [reportCounts, setReportCounts] = useState({}); // New state for report counts
  const navigate = useNavigate();

  const currentUserId = localStorage.getItem('user_id');

  useEffect(() => {
    const checkAdminAndFetchUsers = async () => {
      try {
        // Fetch current user's role to ensure admin access
        const userRes = await API.get('/users/me');
        console.log('AdminDashboard: /users/me response data:', userRes.data);
        console.log('AdminDashboard: User role from /users/me:', userRes.data.role);
        if (userRes.data.role !== 'admin') {
          alert('Access Denied: You are not an administrator.');
          navigate('/messages'); // Redirect non-admins
          return;
        }

        // Fetch all users if admin
        const usersRes = await API.get('/admin/users');
        console.log('AdminDashboard: /admin/users response data:', usersRes.data);
        setUsers(usersRes.data);

        // Fetch report counts
        const reportCountsRes = await API.get('/admin/report-counts');
        console.log('AdminDashboard: /admin/report-counts response data:', reportCountsRes.data);
        // Map report counts to a more accessible format (e.g., an object where keys are user IDs)
        const countsMap = reportCountsRes.data.reduce((acc, report) => {
          acc[report.reportedUserId] = report.reportCount;
          return acc;
        }, {});
        setReportCounts(countsMap);

      } catch (err) {
        console.error('AdminDashboard: Error fetching admin data:', err.response?.data || err.message);
        setError('Failed to load admin data.');
        // If admin check fails due to token or network error, redirect to login
        if (err.response?.status === 401 || err.response?.status === 403) {
          navigate('/login');
        }
      } finally {
        setLoading(false);
      }
    };
    checkAdminAndFetchUsers();
  }, [navigate]);

  const handleChangeRole = async (id, currentRole) => {
    if (id === currentUserId) {
      alert("Cannot change your own role.");
      return;
    }
    const newRole = currentRole === 'admin' ? 'user' : 'admin';
    if (!window.confirm(`Are you sure you want to change user ${id} to ${newRole}?`)) {
      return;
    }
    try {
      await API.put(`/admin/users/${id}/role`, { role: newRole });
      setUsers(users.map(user => (user._id === id ? { ...user, role: newRole } : user)));
    } catch (err) {
      console.error('Error changing role:', err.response?.data || err.message);
      alert(`Failed to change role: ${err.response?.data?.msg || err.message}`);
    }
  };

  const handleDeleteUser = async (id) => {
    if (id === currentUserId) {
      alert("Cannot delete your own account from here.");
      return;
    }
    if (!window.confirm(`Are you sure you want to delete user ${id}? This action cannot be undone.`)) {
      return;
    }
    try {
      await API.delete(`/admin/users/${id}`);
      setUsers(users.filter(user => user._id !== id));
    } catch (err) {
      console.error('Error deleting user:', err.response?.data || err.message);
      alert(`Failed to delete user: ${err.response?.data?.msg || err.message}`);
    }
  };

  if (loading) {
    return <div className="p-6">Loading Admin Dashboard...</div>;
  }

  if (error) {
    return <div className="p-6" style={{ color: 'red' }}>{error}</div>;
  }

  return (
    <div className="p-6">
      <h1 className="text-3xl font-bold mb-4">Admin Dashboard</h1>

      <section className="mb-8">
        <h2 className="text-xl font-semibold mb-2">Users</h2>
        <div className="bg-white p-4 rounded shadow-md mt-2">
          {users.length === 0 ? (
            <p>No users found.</p>
          ) : (
            <table className="min-w-full divide-y divide-gray-200">
              <thead className="bg-gray-50">
                <tr>
                  <th scope="col" className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Name</th>
                  <th scope="col" className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Email</th>
                  <th scope="col" className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Role</th>
                  <th scope="col" className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Reports</th> {/* New Reports column */}
                  <th scope="col" className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Actions</th>
                </tr>
              </thead>
              <tbody className="bg-white divide-y divide-gray-200">
                {users.map(user => {
                  const reportCount = reportCounts[user._id] || 0;
                  const reportCountColor = reportCount > 9 ? 'red' : 'inherit';
                  return (
                    <tr key={user._id}>
                      <td className="px-6 py-4 whitespace-nowrap">{user.name}</td>
                      <td className="px-6 py-4 whitespace-nowrap">{user.email}</td>
                      <td className="px-6 py-4 whitespace-nowrap">{user.role}</td>
                      <td className="px-6 py-4 whitespace-nowrap" style={{ color: reportCountColor, fontWeight: reportCount > 0 ? 'bold' : 'normal' }}>{reportCount}</td> {/* Display report count */}
                      <td className="px-6 py-4 whitespace-nowrap text-sm font-medium">
                        <button
                          onClick={() => handleChangeRole(user._id, user.role)}
                          className={`text-indigo-600 hover:text-indigo-900 mr-4 ${user._id === currentUserId ? 'opacity-50 cursor-not-allowed' : ''}`}
                          disabled={user._id === currentUserId}
                        >
                          {user.role === 'admin' ? 'Demote to User' : 'Promote to Admin'}
                        </button>
                        <button
                          onClick={() => handleDeleteUser(user._id)}
                          className={`text-red-600 hover:text-red-900 ${user._id === currentUserId ? 'opacity-50 cursor-not-allowed' : ''}`}
                          disabled={user._id === currentUserId}
                        >
                          Delete
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          )}
        </div>
      </section>
    </div>
  );
};

export default AdminDashboard;
