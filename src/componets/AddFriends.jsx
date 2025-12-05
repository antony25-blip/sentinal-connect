import React, { useState, useEffect, useCallback, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import API from '../api';
import { getImageUrl } from '../utils/imageUtils';

export default function AddFriends() {
  const [search, setSearch] = useState('');
  const [users, setUsers] = useState([]);
  const [pending, setPending] = useState({ incoming: [], outgoing: [] });
  const [friends, setFriends] = useState([]);
  const [initialLoading, setInitialLoading] = useState(true); // Renamed from loading
  const [searching, setSearching] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [sending, setSending] = useState(null);
  const [darkMode, setDarkMode] = useState(localStorage.getItem('darkMode') === 'true');

  const navigate = useNavigate();
  const userId = localStorage.getItem('user_id');
  const token = localStorage.getItem('token');

  // Use useRef to store the latest state values without triggering useEffects
  const pendingRef = useRef(pending);
  const friendsRef = useRef(friends);

  useEffect(() => {
    pendingRef.current = pending;
  }, [pending]);

  useEffect(() => {
    friendsRef.current = friends;
  }, [friends]);

  console.log('AddFriends: Current userId:', userId);

  // New state to track if pending data is fetched
  const [pendingFetched, setPendingFetched] = useState(false);

  // Use useCallback to memoize fetchPendingAndFriends
  const fetchPendingAndFriends = useCallback(async () => {
    // Removed setLoading(true) from here
    try {
      const [pendingRes, friendsRes] = await Promise.all([
        API.get('/friends/requests'),
        API.get('/friends/list')
      ]);

      console.log('fetchPendingAndFriends: Raw pendingRes.data:', pendingRes.data);

      const allPendingRequests = Array.isArray(pendingRes.data) ? pendingRes.data : [];

      const incomingPendingRequests = allPendingRequests
        .filter(req => req.to && req.to._id && req.to._id.toString() === userId && req.status === 'pending')
        .map(req => ({ ...req, from: req.from && req.from._id ? req.from._id.toString() : '', requestId: req._id && req._id.toString() ? req._id.toString() : '' }));

      const outgoingPendingRequests = allPendingRequests
        .filter(req => req.from && req.from._id && req.from._id.toString() === userId && req.to && req.to._id && req.status === 'pending')
        .map(req => ({ ...req, to: req.to && req.to._id ? req.to._id.toString() : '', requestId: req._id && req._id.toString() ? req._id.toString() : '' }));

      const currentFriends = Array.isArray(friendsRes.data) ? friendsRes.data.map(f => f._id.toString()) : [];

      console.log('fetchPendingAndFriends: Outgoing Pending Requests (after filter and map):', outgoingPendingRequests);

      // Only update state if there's an actual change to prevent unnecessary re-renders
      if (JSON.stringify(pendingRef.current.incoming) !== JSON.stringify(incomingPendingRequests) ||
          JSON.stringify(pendingRef.current.outgoing) !== JSON.stringify(outgoingPendingRequests)) {
        setPending({ incoming: incomingPendingRequests, outgoing: outgoingPendingRequests });
      }
      if (JSON.stringify(friendsRef.current) !== JSON.stringify(currentFriends)) {
        setFriends(currentFriends);
      }
      setPendingFetched(true); // Set pendingFetched to true after data is processed
    } catch (err) {
      console.error('Error fetching pending/friends:', err);
      setError('Failed to fetch friends or pending requests.');
      setPendingFetched(false);
    } finally {
      // Removed setLoading(false) from here
    }
  }, [userId]); // Dependencies for useCallback: only userId

  // Fetch users with search (made into a useCallback)
  const fetchUsers = useCallback(async (q = '') => {
    setSearching(true);
    try {
      const res = await API.get(`/users/search?q=${encodeURIComponent(q)}`);
      let data = Array.isArray(res.data) ? res.data : [];

      console.log('fetchUsers: Raw user search data:', data);

      // Filter out the current user
      data = data.filter(u => u._id && u._id.toString() !== userId);

      console.log('fetchUsers: Current pending.outgoing:', pending.outgoing);

      // Enhance user data with outgoing request status
      const enhancedUsers = data.map(user => {
        const hasOutgoingRequest = pendingRef.current.outgoing.some(req => req.to === user._id.toString());
        const isFriend = friendsRef.current.includes(user._id.toString());
        return { ...user, _id: user._id.toString(), hasOutgoingRequest, isFriend };
      });

      console.log('fetchUsers: Enhanced users before setting state:', enhancedUsers);

      // Only update state if there's an actual change
      if (JSON.stringify(users) !== JSON.stringify(enhancedUsers)) {
        setUsers(enhancedUsers);
      }
    } catch (err) {
      console.error('Error fetching users:', err);
      setError('Failed to fetch users.');
    } finally {
      setSearching(false);
    }
  }, [userId]); // Dependencies for useCallback (removed 'pending.outgoing' and 'friends')

  // Initial data fetch effect
  useEffect(() => {
    if (!token) {
      navigate('/login');
      return;
    }
    const initialLoad = async () => {
      setInitialLoading(true); // Start initial loading
      await fetchPendingAndFriends();
      setInitialLoading(false); // End initial loading
    };
    initialLoad();
  }, [token, userId, navigate, fetchPendingAndFriends]);

  // Effect to fetch users once pending data is available or search changes
  useEffect(() => {
    if (token && userId && pendingFetched && !initialLoading) { // Only fetch users after initial loading is done
      fetchUsers(search);
    }
  }, [token, userId, search, pendingFetched, fetchUsers, initialLoading]);


  const handleSearchChange = (e) => {
    setSearch(e.target.value);
  };

  const sendRequest = async (to) => {
    console.log('Frontend: sendRequest called with target user ID:', to);
    setSending(to);
    setError('');
    // setSuccess(''); // Removed
    try {
      const res = await API.post('/friends/send', { to });
      console.log('Frontend: API.post /friends/send response:', res.data);
      if (res.data.message) {
        // setSuccess('Friend request sent!'); // Removed

        // Optimistically update the UI
        setUsers(prevUsers =>
          prevUsers.map(user =>
            user._id === to ? { ...user, hasOutgoingRequest: true } : user
          )
        );
        setPending(prevPending => ({
          ...prevPending,
          outgoing: [...prevPending.outgoing, { to: to, requestId: res.data.request._id }],
        }));
        
      } else if (res.data.error) {
        setError(res.data.error);
      }
    } catch (err) {
      console.error('Frontend: Error sending friend request:', err.response?.data || err.message);
      setError(err.response?.data?.message || 'Failed to send request.');
    } finally {
      setSending(null);
      // setTimeout(() => setSuccess(''), 2000); // Removed
    }
  };

  const cancelRequest = async (requestId) => {
    console.log('Frontend: cancelRequest called with request ID:', requestId);
    setError('');
    // setSuccess(''); // Removed
    try {
      const response = await API.delete('/friends/cancel', { data: { requestId } });
      // setSuccess('Friend request cancelled!'); // Removed

      // Optimistically update the UI
      const cancelledUserId = pending.outgoing.find(req => req.requestId === requestId)?.to;
      if (cancelledUserId) {
        setUsers(prevUsers =>
          prevUsers.map(user =>
            user._id === cancelledUserId ? { ...user, hasOutgoingRequest: false } : user
          )
        );
      }
      setPending(prevPending => ({
        ...prevPending,
        outgoing: prevPending.outgoing.filter(req => req.requestId !== requestId),
      }));

    } catch (err) {
      console.error('Frontend: Error cancelling friend request:', err.response?.data || err.message);
      setError(err.response?.data?.message || 'Failed to cancel request.');
    } finally {
      // setTimeout(() => setSuccess(''), 2000); // Removed
    }
  };

  if (initialLoading || searching) return <div>Loading...</div>; // Use initialLoading here
  if (error) return <div className="text-red-500">{error}</div>;
  if (!userId) return <div>User not logged in.</div>;

  return (
    <div className="page-fade-in" style={{ padding: '2rem', fontFamily: "'Roboto', sans-serif", backgroundColor: darkMode ? "#000" : "#fff", color: darkMode ? "#fff" : "#060E53", minHeight: '100vh' }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.5rem' }}>
        <button
          onClick={() => navigate('/messages')}
          style={{
            background: "transparent",
            border: "none",
            color: darkMode ? "#fff" : "#060E53",
            fontSize: "1.8rem",
            cursor: "pointer",
            paddingRight: '1rem'
          }}
        >
          ←
        </button>
        <h2 style={{ margin: 0, color: darkMode ? "#fff" : "#060E53", flexGrow: 1, textAlign: 'center' }}>Add Friends</h2>
        <button
          onClick={() => setDarkMode(!darkMode)}
          style={{
            background: "transparent",
            border: "none",
            fontSize: "1.4rem",
            cursor: "pointer",
            color: darkMode ? "#fff" : "#060E53",
            padding: '0.5rem', // Add padding for better click area
          }}
        >
          {darkMode ? '☀️' : '🌙'}
        </button>
      </div>
      <div style={{ display: 'flex', justifyContent: 'center', marginBottom: '1.5rem' }}>
        <input
          type="text"
          placeholder="Search users by name..."
          value={search}
          onChange={handleSearchChange}
          style={{ width: '100%', maxWidth: 400, padding: '0.7rem 1rem', borderRadius: '8px', border: `1px solid ${darkMode ? "#555" : "#ccc"}`, marginBottom: '1.5rem', fontSize: '1.1rem', backgroundColor: darkMode ? "#222" : "#fff", color: darkMode ? "#fff" : "#060E53" }}
        />
      </div>
      {searching && <div style={{ color: darkMode ? "#aaa" : "#888", marginBottom: '1rem' }}>Searching...</div>}
      {error && <div style={{ color: 'red', marginBottom: '1rem' }}>{error}</div>}
      {/* {success && <div style={{ color: 'green', marginBottom: '1rem' }}>{success}</div>} */}
      <ul style={{ listStyle: 'none', padding: 0, display: 'flex', flexDirection: 'column', gap: '1rem' }}>
        {users.length === 0 && <li style={{ color: darkMode ? "#aaa" : "#888" }}>No users found.</li>}
        {users.map(user => {
          // Find if there's an incoming request from this user (outgoing handled by user.hasOutgoingRequest)
          const incomingRequest = pending.incoming.find(req => req.from === user._id);

          console.log(`User ID: ${user._id}, Name: ${user.name}, Has Outgoing Request: ${user.hasOutgoingRequest}, Is Friend: ${user.isFriend}, Incoming Request: ${!!incomingRequest}`);

          return (
            <li key={user._id} style={{ marginBottom: '0.5rem', display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '0.8rem 1rem', border: `1px solid ${darkMode ? "#555" : "#ccc"}`, borderRadius: '8px', backgroundColor: darkMode ? "#222" : "#fff", boxShadow: darkMode ? 'none' : '0 2px 4px rgba(0,0,0,0.05)' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '1rem' }}>
                {user.profilePicture ? (
                  <img
                    src={getImageUrl(user.profilePicture)}
                    alt="Profile"
                    style={{ width: '40px', height: '40px', borderRadius: '50%', objectFit: 'cover' }}
                  />
                ) : (
                  <div style={{ width: '40px', height: '40px', borderRadius: '50%', backgroundColor: (darkMode ? "#555" : "#ccc"), display: 'flex', justifyContent: 'center', alignItems: 'center', color: (darkMode ? "#bbb" : "#666"), fontSize: '0.7rem' }}>
                    No Img
                  </div>
                )}
                <span style={{ fontSize: '1.1rem', color: darkMode ? "#fff" : "#060E53" }}>{user.name || 'Unknown'}</span>
              </div>
              {user.isFriend ? (
                <span style={{ color: 'green', fontWeight: 'bold' }}>Already Friends</span>
              ) : user.hasOutgoingRequest ? (
                <button
                  onClick={() => cancelRequest(pendingRef.current.outgoing.find(req => req.to === user._id)?.requestId)}
                  disabled={sending === user._id}
                  type="button"
                  style={{ background: '#dc3545', color: 'white', border: 'none', borderRadius: '8px', padding: '0.5rem 1rem', cursor: sending === user._id ? 'not-allowed' : 'pointer', opacity: sending === user._id ? 0.6 : 1, fontSize: '0.9rem' }}
                >
                  Cancel Request
                </button>
              ) : incomingRequest ? (
                <span style={{ color: darkMode ? "#aaa" : "#888", fontStyle: 'italic' }}>Incoming Request</span>
              ) : (
                <button
                  onClick={() => sendRequest(user._id)}
                  disabled={sending === user._id}
                  type="button"
                  style={{ background: '#060E53', color: 'white', border: 'none', borderRadius: '8px', padding: '0.5rem 1rem', cursor: sending === user._id ? 'not-allowed' : 'pointer', opacity: sending === user._id ? 0.6 : 1, fontSize: '0.9rem' }}
                >
                  {sending === user._id ? 'Sending...' : 'Add Friend'}
                </button>
              )}
            </li>
          );
        })}
      </ul>
    </div>
  );
};