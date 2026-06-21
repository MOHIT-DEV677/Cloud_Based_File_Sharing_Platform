import { useState, useEffect } from 'react';
import axios from 'axios';
import { useNavigate } from 'react-router-dom';

export default function Dashboard() {
  const [files, setFiles] = useState([]);
  const [file, setFile] = useState(null);
  const [shareLink, setShareLink] = useState('');
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState('');
  const navigate = useNavigate();

  const token = localStorage.getItem('token');
  const headers = { Authorization: `Bearer ${token}` };

  useEffect(() => {
    if (!token) {
      navigate('/');
      return;
    }
    fetchFiles();
  }, []);

  const fetchFiles = async () => {
    try {
      const res = await axios.get(
        'http://localhost:5000/api/files',
        { headers }
      );
      setFiles(res.data.files);
    } catch (err) {
      setError('Failed to fetch files');
    }
  };

  const uploadFile = async () => {
    if (!file) {
      return setError('Please select a file first');
    }
    
    setUploading(true);
    setError('');

    try {
      const formData = new FormData();
      formData.append('file', file);

      await axios.post(
        'http://localhost:5000/api/files/upload',
        formData,
        { headers }
      );

      alert('File uploaded and encrypted successfully!');
      setFile(null);
      fetchFiles();
    } catch (err) {
      setError(err.response?.data?.error || 'Upload failed');
    } finally {
      setUploading(false);
    }
  };

  const generateLink = async (fileId) => {
    try {
      const res = await axios.post(
        `http://localhost:5000/api/files/${fileId}/share`,
        { expiryHours: 24 },
        { headers }
      );
      setShareLink(res.data.shareLink);
    } catch (err) {
      setError('Failed to generate share link');
    }
  };

  const downloadFile = (fileId) => {
    window.open(
      `http://localhost:5000/api/files/${fileId}/download`
    );
  };

  const logout = () => {
    localStorage.removeItem('token');
    navigate('/');
  };

  const formatSize = (bytes) => {
    if (bytes < 1024) return bytes + ' B';
    if (bytes < 1024 * 1024) 
      return (bytes / 1024).toFixed(1) + ' KB';
    return (bytes / (1024 * 1024)).toFixed(1) + ' MB';
  };

  const styles = {
    container: {
      maxWidth: 900,
      margin: '0 auto',
      padding: 30,
      fontFamily: 'Arial, sans-serif'
    },
    header: {
      display: 'flex',
      justifyContent: 'space-between',
      alignItems: 'center',
      marginBottom: 30,
      paddingBottom: 15,
      borderBottom: '2px solid #007bff'
    },
    uploadBox: {
      padding: 20,
      border: '2px dashed #ddd',
      borderRadius: 8,
      marginBottom: 25,
      background: '#f9f9f9'
    },
    button: {
      padding: '8px 16px',
      background: '#007bff',
      color: 'white',
      border: 'none',
      borderRadius: 4,
      cursor: 'pointer',
      marginRight: 8
    },
    dangerButton: {
      padding: '8px 16px',
      background: '#dc3545',
      color: 'white',
      border: 'none',
      borderRadius: 4,
      cursor: 'pointer'
    },
    shareBox: {
      padding: 15,
      background: '#e8f5e9',
      borderRadius: 6,
      marginBottom: 20,
      wordBreak: 'break-all'
    },
    table: {
      width: '100%',
      borderCollapse: 'collapse'
    },
    th: {
      padding: 12,
      background: '#007bff',
      color: 'white',
      textAlign: 'left'
    },
    td: {
      padding: 12,
      borderBottom: '1px solid #eee'
    }
  };

  return (
    <div style={styles.container}>

      {/* Header */}
      <div style={styles.header}>
        <h2 style={{ margin: 0 }}>
          Secure File Sharing
        </h2>
        <button 
          style={styles.dangerButton} 
          onClick={logout}
        >
          Logout
        </button>
      </div>

      {/* Error Message */}
      {error && (
        <p style={{ color: 'red', marginBottom: 15 }}>
          {error}
        </p>
      )}

      {/* Upload Section */}
      <div style={styles.uploadBox}>
        <h3 style={{ marginTop: 0 }}>Upload New File</h3>
        <input
          type="file"
          onChange={e => setFile(e.target.files[0])}
          style={{ marginRight: 10 }}
        />
        <button
          style={styles.button}
          onClick={uploadFile}
          disabled={uploading}
        >
          {uploading 
            ? 'Encrypting & Uploading...' 
            : 'Upload & Encrypt'}
        </button>
      </div>

      {/* Share Link Display */}
      {shareLink && (
        <div style={styles.shareBox}>
          <strong>Share Link (expires in 24 hours):</strong>
          <p style={{ margin: '8px 0' }}>{shareLink}</p>
          <button
            style={styles.button}
            onClick={() => {
              navigator.clipboard.writeText(shareLink);
              alert('Link copied!');
            }}
          >
            Copy Link
          </button>
          <button
            style={{ 
              ...styles.button, 
              background: '#6c757d' 
            }}
            onClick={() => setShareLink('')}
          >
            Close
          </button>
        </div>
      )}

      {/* Files Table */}
      <h3>Your Files ({files.length})</h3>
      {files.length === 0 ? (
        <p style={{ color: '#888' }}>
          No files uploaded yet.
        </p>
      ) : (
        <table style={styles.table}>
          <thead>
            <tr>
              <th style={styles.th}>File Name</th>
              <th style={styles.th}>Size</th>
              <th style={styles.th}>Type</th>
              <th style={styles.th}>Uploaded</th>
              <th style={styles.th}>Actions</th>
            </tr>
          </thead>
          <tbody>
            {files.map(f => (
              <tr key={f.id}>
                <td style={styles.td}>{f.original_name}</td>
                <td style={styles.td}>
                  {formatSize(f.file_size)}
                </td>
                <td style={styles.td}>{f.file_type}</td>
                <td style={styles.td}>
                  {new Date(f.uploaded_at)
                    .toLocaleDateString()}
                </td>
                <td style={styles.td}>
                  <button
                    style={styles.button}
                    onClick={() => generateLink(f.id)}
                  >
                    Share
                  </button>
                  <button
                    style={{
                      ...styles.button,
                      background: '#28a745'
                    }}
                    onClick={() => downloadFile(f.id)}
                  >
                    Download
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
    </div>
  );
}