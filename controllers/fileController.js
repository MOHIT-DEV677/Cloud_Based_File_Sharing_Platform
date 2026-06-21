const crypto = require('crypto');
const { Upload } = require('@aws-sdk/lib-storage');
const { GetObjectCommand } = require('@aws-sdk/client-s3');
const { getSignedUrl } = require('@aws-sdk/s3-request-presigner');
const pool = require('../config/db');
const s3 = require('../config/s3');

// UPLOAD + ENCRYPT FILE
exports.uploadFile = async (req, res) => {
  try {
    const file = req.file;
    if (!file) {
      return res.status(400).json({ error: 'No file uploaded' });
    }

    // Generate AES-256 encryption key and IV
    const encryptionKey = crypto.randomBytes(32);
    const iv = crypto.randomBytes(16);

    // Encrypt the file buffer
    const cipher = crypto.createCipheriv(
      'aes-256-cbc', 
      encryptionKey, 
      iv
    );
    
    const encryptedBuffer = Buffer.concat([
      cipher.update(file.buffer),
      cipher.final()
    ]);

    // Create unique S3 key
    const s3Key = `uploads/${req.user.userId}/` +
      `${Date.now()}-${file.originalname}`;

    // Upload encrypted file to S3
    const upload = new Upload({
      client: s3,
      params: {
        Bucket: process.env.S3_BUCKET_NAME,
        Key: s3Key,
        Body: encryptedBuffer,
        ContentType: file.mimetype
      }
    });

    await upload.done();

    // Save metadata to MySQL
    const [result] = await pool.query(
      `INSERT INTO files 
       (user_id, original_name, s3_key, 
        encryption_key, iv, file_size, file_type)
       VALUES (?, ?, ?, ?, ?, ?, ?)`,
      [
        req.user.userId,
        file.originalname,
        s3Key,
        encryptionKey.toString('hex'),
        iv.toString('hex'),
        file.size,
        file.mimetype
      ]
    );

    res.json({
      message: 'File uploaded and encrypted successfully',
      fileId: result.insertId
    });

  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};

// GET ALL FILES FOR LOGGED IN USER
exports.getFiles = async (req, res) => {
  try {
    const [rows] = await pool.query(
      `SELECT id, original_name, file_size, 
       file_type, uploaded_at 
       FROM files 
       WHERE user_id = ?
       ORDER BY uploaded_at DESC`,
      [req.user.userId]
    );

    res.json({ files: rows });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};

// GENERATE TIME-LIMITED PRESIGNED SHARE LINK
exports.generateShareLink = async (req, res) => {
  try {
    const { fileId } = req.params;
    const { expiryHours = 24 } = req.body;

    // Check file belongs to this user
    const [rows] = await pool.query(
      'SELECT * FROM files WHERE id = ? AND user_id = ?',
      [fileId, req.user.userId]
    );

    if (!rows[0]) {
      return res.status(404).json({ 
        error: 'File not found' 
      });
    }

    // Generate presigned URL
    const command = new GetObjectCommand({
      Bucket: process.env.S3_BUCKET_NAME,
      Key: rows[0].s3_key
    });

    const presignedUrl = await getSignedUrl(s3, command, {
  expiresIn: expiryHours * 3600
});

    // Save share link to MySQL
    const expiresAt = new Date(
  Date.now() + expiryHours * 3600 * 1000
);

await pool.query(
  `INSERT INTO share_links 
   (file_id, presigned_url, expires_at) 
   VALUES (?, ?, ?)`,
  [fileId, presignedUrl, expiresAt]
);

// CHANGE THE RESPONSE TO THIS:
res.json({
  message: 'Share link generated successfully',
  shareLink: `http://localhost:3000/shared/${fileId}`,
  expiresAt,
  expiresIn: `${expiryHours} hours`
});


  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};

// DOWNLOAD + DECRYPT FILE
exports.downloadFile = async (req, res) => {
  try {
    const { fileId } = req.params;

    // Get file metadata from MySQL
    const [rows] = await pool.query(
      'SELECT * FROM files WHERE id = ?',
      [fileId]
    );

    if (!rows[0]) {
      return res.status(404).json({ 
        error: 'File not found' 
      });
    }

    const file = rows[0];

    // Fetch encrypted file from S3
    const command = new GetObjectCommand({
      Bucket: process.env.S3_BUCKET_NAME,
      Key: file.s3_key
    });

    const s3Response = await s3.send(command);

    // Convert S3 stream to buffer
    const chunks = [];
    for await (const chunk of s3Response.Body) {
      chunks.push(chunk);
    }
    const encryptedBuffer = Buffer.concat(chunks);

    // Decrypt the file
    const encryptionKey = Buffer.from(
      file.encryption_key, 'hex'
    );
    const iv = Buffer.from(file.iv, 'hex');

    const decipher = crypto.createDecipheriv(
      'aes-256-cbc',
      encryptionKey,
      iv
    );

    const decryptedBuffer = Buffer.concat([
      decipher.update(encryptedBuffer),
      decipher.final()
    ]);

    // Send decrypted file to browser
    res.setHeader(
      'Content-Disposition',
      `attachment; filename="${file.original_name}"`
    );
    res.setHeader('Content-Type', file.file_type);
    res.send(decryptedBuffer);

  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};
// GET FILE INFO FROM SHARE TOKEN
exports.getSharedFile = async (req, res) => {
  try {
    const { fileId } = req.params;

    // Get file details with share link info
    const [rows] = await pool.query(
      `SELECT 
        f.id, 
        f.original_name, 
        f.file_size,
        f.file_type, 
        f.uploaded_at,
        s.expires_at
       FROM files f
       JOIN share_links s ON s.file_id = f.id
       WHERE f.id = ?
       ORDER BY s.created_at DESC
       LIMIT 1`,
      [fileId]
    );

    // Check if file exists
    if (!rows || rows.length === 0) {
      return res.status(404).json({
        error: 'File not found or link is invalid'
      });
    }

    const file = rows[0];

    // Check if expires_at exists
    if (!file.expires_at) {
      return res.status(404).json({
        error: 'Share link not found'
      });
    }

    // Check if link has expired
    const now = new Date();
    const expiry = new Date(file.expires_at);

    if (now > expiry) {
      return res.status(410).json({
        error: 'This share link has expired'
      });
    }

    // Send safe file info — no encryption keys
    res.json({
      fileName: file.original_name,
      fileSize: file.file_size,
      fileType: file.file_type,
      uploadedAt: file.uploaded_at,
      expiresAt: file.expires_at,
      fileId: file.id
    });

  } catch (err) {
    console.error('getSharedFile error:', err);
    res.status(500).json({ error: err.message });
  }
};