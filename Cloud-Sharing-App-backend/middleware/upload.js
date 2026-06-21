const multer = require('multer');

const storage = multer.memoryStorage();

const fileFilter = (req, file, cb) => {
  const blockedExtensions = [
    '.exe', '.sh', '.bat', 
    '.cmd', '.msi', '.dll'
  ];
  
  const fileExtension = '.' + 
    file.originalname.split('.').pop().toLowerCase();
  
  if (blockedExtensions.includes(fileExtension)) {
    return cb(
      new Error('This file type is not allowed'), 
      false
    );
  }
  
  cb(null, true);
};

const upload = multer({
  storage,
  fileFilter,
  limits: { 
    fileSize: 100 * 1024 * 1024 // 100MB
  }
});

module.exports = upload;