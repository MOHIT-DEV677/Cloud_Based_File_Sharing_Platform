const router = require('express').Router();
const auth = require('../middleware/auth');
const upload = require('../middleware/upload');
const {
  uploadFile,
  getFiles,
  generateShareLink,
  downloadFile,
  getSharedFile          // add this
} = require('../controllers/fileController');

// Add this route — no auth middleware needed
router.get('/shared/:fileId', getSharedFile);
router.post('/upload', auth, upload.single('file'), uploadFile);
router.get('/', auth, getFiles);
router.post('/:fileId/share', auth, generateShareLink);
router.get('/:fileId/download', downloadFile);
module.exports = router;