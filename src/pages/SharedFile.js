import { useState, useEffect } from 'react';
import axios from 'axios';
import { useParams } from 'react-router-dom';

export default function SharedFile() {
  const { fileId } = useParams();
  const [fileInfo, setFileInfo] = useState(null);
  const [error, setError] = useState('');
  const [downloading, setDownloading] = useState(false);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchFileInfo();
  }, []);

  const fetchFileInfo = async () => {
    try {
      const res = await axios.get(
        `http://localhost:5000/api/files/shared/${fileId}`
      );
      setFileInfo(res.data);
    } catch (err) {
      setError(
        err.response?.data?.error || 
        'File not found or link is invalid'
      );
    } finally {
      setLoading(false);
    }
  };

  const handleDownload = async () => {
    setDownloading(true);
    try {
      window.open(
        `http://localhost:5000/api/files/${fileId}/download`
      );
    } catch (err) {
      setError('Download failed. Please try again.');
    } finally {
      setDownloading(false);
    }
  };

  const formatSize = (bytes) => {
    if (bytes < 1024) return bytes + ' B';
    if (bytes < 1024 * 1024)
      return (bytes / 1024).toFixed(1) + ' KB';
    return (bytes / (1024 * 1024)).toFixed(1) + ' MB';
  };

  const getTimeLeft = (expiresAt) => {
    const now = new Date();
    const expiry = new Date(expiresAt);
    const diffMs = expiry - now;
    const diffHours = Math.floor(diffMs / (1000 * 60 * 60));
    const diffMins = Math.floor(
      (diffMs % (1000 * 60 * 60)) / (1000 * 60)
    );

    if (diffHours > 0) return `${diffHours} hours ${diffMins} mins`;
    if (diffMins > 0) return `${diffMins} minutes`;
    return 'Expiring soon';
  };

  const getFileIcon = (fileType) => {
    if (!fileType) return '📄';
    if (fileType.includes('pdf')) return '📕';
    if (fileType.includes('image')) return '🖼️';
    if (fileType.includes('video')) return '🎥';
    if (fileType.includes('audio')) return '🎵';
    if (fileType.includes('zip') || 
        fileType.includes('rar')) return '🗜️';
    if (fileType.includes('word') || 
        fileType.includes('document')) return '📝';
    if (fileType.includes('sheet') || 
        fileType.includes('excel')) return '📊';
    return '📄';
  };

  const styles = {
    page: {
      minHeight: '100vh',
      background: '#f0f4f8',
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'center',
      fontFamily: 'Arial, sans-serif',
      padding: 20
    },
    card: {
      background: 'white',
      borderRadius: 12,
      padding: 40,
      maxWidth: 500,
      width: '100%',
      boxShadow: '0 4px 20px rgba(0,0,0,0.1)',
      textAlign: 'center'
    },
    icon: {
      fontSize: 64,
      marginBottom: 16
    },
    fileName: {
      fontSize: 22,
      fontWeight: 'bold',
      marginBottom: 8,
      wordBreak: 'break-all',
      color: '#1a1a1a'
    },
    infoGrid: {
      display: 'grid',
      gridTemplateColumns: '1fr 1fr',
      gap: 12,
      margin: '24px 0',
      textAlign: 'left'
    },
    infoBox: {
      background: '#f8f9fa',
      padding: 12,
      borderRadius: 8
    },
    infoLabel: {
      fontSize: 11,
      color: '#888',
      textTransform: 'uppercase',
      marginBottom: 4
    },
    infoValue: {
      fontSize: 14,
      fontWeight: '600',
      color: '#333'
    },
    expiryBox: {
      background: '#fff3cd',
      border: '1px solid #ffc107',
      borderRadius: 8,
      padding: 12,
      marginBottom: 24,
      fontSize: 13,
      color: '#856404'
    },
    downloadButton: {
      width: '100%',
      padding: '14px',
      background: '#007bff',
      color: 'white',
      border: 'none',
      borderRadius: 8,
      fontSize: 16,
      fontWeight: 'bold',
      cursor: 'pointer'
    },
    secureNote: {
      marginTop: 16,
      fontSize: 12,
      color: '#888'
    },
    errorCard: {
      background: 'white',
      borderRadius: 12,
      padding: 40,
      maxWidth: 400,
      width: '100%',
      boxShadow: '0 4px 20px rgba(0,0,0,0.1)',
      textAlign: 'center'
    },
    errorIcon: {
      fontSize: 64,
      marginBottom: 16
    },
    errorTitle: {
      fontSize: 20,
      fontWeight: 'bold',
      color: '#dc3545',
      marginBottom: 8
    },
    errorMessage: {
      color: '#666',
      fontSize: 14
    }
  };

  // Loading state
  if (loading) {
    return (
      <div style={styles.page}>
        <div style={styles.card}>
          <p style={{ fontSize: 16, color: '#666' }}>
            Loading file details...
          </p>
        </div>
      </div>
    );
  }

  // Error state — expired or not found
  if (error) {
    return (
      <div style={styles.page}>
        <div style={styles.errorCard}>
          <div style={styles.errorIcon}>
            {error.includes('expired') ? '⏰' : '❌'}
          </div>
          <div style={styles.errorTitle}>
            {error.includes('expired') 
              ? 'Link Expired' 
              : 'File Not Found'}
          </div>
          <p style={styles.errorMessage}>{error}</p>
          <p style={{ 
            fontSize: 12, 
            color: '#aaa', 
            marginTop: 20 
          }}>
            Ask the sender to generate a new share link.
          </p>
        </div>
      </div>
    );
  }

  // Success state — show file info
  return (
    <div style={styles.page}>
      <div style={styles.card}>

        {/* File Icon */}
        <div style={styles.icon}>
          {getFileIcon(fileInfo.fileType)}
        </div>

        {/* File Name */}
        <div style={styles.fileName}>
          {fileInfo.fileName}
        </div>

        {/* File Info Grid */}
        <div style={styles.infoGrid}>
          <div style={styles.infoBox}>
            <div style={styles.infoLabel}>File Size</div>
            <div style={styles.infoValue}>
              {formatSize(fileInfo.fileSize)}
            </div>
          </div>
          <div style={styles.infoBox}>
            <div style={styles.infoLabel}>File Type</div>
            <div style={styles.infoValue}>
              {fileInfo.fileType?.split('/')[1]?.toUpperCase() 
               || 'Unknown'}
            </div>
          </div>
          <div style={styles.infoBox}>
            <div style={styles.infoLabel}>Uploaded On</div>
            <div style={styles.infoValue}>
              {new Date(fileInfo.uploadedAt)
                .toLocaleDateString('en-IN')}
            </div>
          </div>
          <div style={styles.infoBox}>
            <div style={styles.infoLabel}>Expires At</div>
            <div style={styles.infoValue}>
              {new Date(fileInfo.expiresAt)
                .toLocaleDateString('en-IN')}
            </div>
          </div>
        </div>

        {/* Expiry Warning */}
        <div style={styles.expiryBox}>
          ⏱ This link expires in{' '}
          <strong>{getTimeLeft(fileInfo.expiresAt)}</strong>
        </div>

        {/* Download Button */}
        <button
          style={styles.downloadButton}
          onClick={handleDownload}
          disabled={downloading}
        >
          {downloading 
            ? 'Preparing Download...' 
            : '⬇️ Download File'}
        </button>

        {/* Security Note */}
        <p style={styles.secureNote}>
          🔒 This file is encrypted with AES-256. 
          It will be decrypted securely during download.
        </p>

      </div>
    </div>
  );
}