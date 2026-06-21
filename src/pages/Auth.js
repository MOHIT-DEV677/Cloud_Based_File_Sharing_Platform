import { useState } from 'react';
import axios from 'axios';
import { useNavigate } from 'react-router-dom';

export default function Auth() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [isLogin, setIsLogin] = useState(true);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const navigate = useNavigate();

  const handleSubmit = async () => {
    setError('');
    setLoading(true);
    
    try {
      const url = isLogin
        ? 'http://localhost:5000/api/auth/login'
        : 'http://localhost:5000/api/auth/register';

      const res = await axios.post(url, { email, password });

      if (isLogin) {
        localStorage.setItem('token', res.data.token);
        navigate('/dashboard');
      } else {
        setError('');
        alert('Registered successfully! Please login.');
        setIsLogin(true);
      }
    } catch (err) {
      setError(err.response?.data?.error || 'Something went wrong');
    } finally {
      setLoading(false);
    }
  };

  const styles = {
    container: {
      maxWidth: 400,
      margin: '100px auto',
      padding: 30,
      boxShadow: '0 2px 10px rgba(0,0,0,0.1)',
      borderRadius: 8,
      fontFamily: 'Arial, sans-serif'
    },
    input: {
      display: 'block',
      width: '100%',
      padding: '10px',
      marginBottom: 15,
      border: '1px solid #ddd',
      borderRadius: 4,
      fontSize: 14,
      boxSizing: 'border-box'
    },
    button: {
      width: '100%',
      padding: 12,
      background: '#007bff',
      color: 'white',
      border: 'none',
      borderRadius: 4,
      fontSize: 16,
      cursor: 'pointer'
    },
    error: {
      color: 'red',
      marginBottom: 10,
      fontSize: 13
    },
    toggle: {
      textAlign: 'center',
      marginTop: 15,
      color: '#007bff',
      cursor: 'pointer',
      fontSize: 14
    }
  };

  return (
    <div style={styles.container}>
      <h2 style={{ textAlign: 'center', marginBottom: 25 }}>
        {isLogin ? 'Login' : 'Register'}
      </h2>

      {error && <p style={styles.error}>{error}</p>}

      <input
        style={styles.input}
        type="email"
        placeholder="Email"
        value={email}
        onChange={e => setEmail(e.target.value)}
      />
      <input
        style={styles.input}
        type="password"
        placeholder="Password"
        value={password}
        onChange={e => setPassword(e.target.value)}
      />
      <button
        style={styles.button}
        onClick={handleSubmit}
        disabled={loading}
      >
        {loading ? 'Please wait...' : (isLogin ? 'Login' : 'Register')}
      </button>

      <p
        style={styles.toggle}
        onClick={() => setIsLogin(!isLogin)}
      >
        {isLogin
          ? "Don't have an account? Register"
          : 'Already have an account? Login'}
      </p>
    </div>
  );
}