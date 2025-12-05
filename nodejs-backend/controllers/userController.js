const User = require('../models/User');
const multer = require('multer');
const path = require('path');
const Report = require('../models/Report'); // Import the Report model

// Set up multer for file storage
const storage = multer.diskStorage({
    destination: function (req, file, cb) {
        const uploadPath = path.join(__dirname, '..', '..', 'public', 'uploads'); // Corrected path to project root's public/uploads
        console.log('Multer destination path (corrected):', uploadPath);
        cb(null, uploadPath);
    },
    filename: function (req, file, cb) {
        cb(null, file.fieldname + '-' + Date.now() + path.extname(file.originalname));
    }
});

const upload = multer({
    storage: storage,
    limits: { fileSize: 1000000 }, // 1MB file size limit
    fileFilter: function (req, file, cb) {
        checkFileType(file, cb);
    }
}).single('profilePicture'); // 'profilePicture' is the name of the form field

// Check File Type
function checkFileType(file, cb) {
    // Allowed ext
    const filetypes = /jpeg|jpg|png|gif/;
    // Check ext
    const extname = filetypes.test(path.extname(file.originalname).toLowerCase());
    // Check mime
    const mimetype = filetypes.test(file.mimetype);

    if (mimetype && extname) {
        return cb(null, true);
    } else {
        cb('Error: Images Only!');
    }
}

// Upload Profile Picture
exports.uploadProfilePicture = async (req, res) => {
    console.log('Backend: uploadProfilePicture function reached.');
    upload(req, res, async (err) => {
        if (err) {
            return res.status(400).json({ msg: err });
        }
        if (!req.file) {
            console.log('Backend: uploadProfilePicture - No file selected.');
            return res.status(400).json({ msg: 'No file selected' });
        }

        try {
            const userId = req.user.id;
            const user = await User.findById(userId);
            if (!user) {
                console.log(`Backend: uploadProfilePicture - User not found for ID: ${userId}`);
                return res.status(404).json({ msg: 'User not found' });
            }

            const oldProfilePicture = user.profilePicture;
            user.profilePicture = '/uploads/' + req.file.filename; // Store the path relative to public
            await user.save();
            console.log(`Backend: uploadProfilePicture - User ${userId} profile picture updated from '${oldProfilePicture}' to '${user.profilePicture}'`);
            res.json({ msg: 'Profile picture uploaded', profilePicture: user.profilePicture });
        } catch (error) {
            console.error('Backend: uploadProfilePicture - Error saving user profile or path:', error.message);
            res.status(500).send('Server error');
        }
    });
};

// Update User Profile (e.g., about section)
exports.updateProfile = async (req, res) => {
    try {
        const userId = req.user.id;
        const { about } = req.body;

        const user = await User.findById(userId);
        if (!user) {
            return res.status(404).json({ msg: 'User not found' });
        }

        user.about = about || ''; // Update about field
        await user.save();
        res.json({ msg: 'Profile updated', user: { id: user._id, name: user.name, email: user.email, age: user.age, profilePicture: user.profilePicture, about: user.about } });
    } catch (err) {
        console.error(err.message);
        res.status(500).send('Server error');
    }
};

// Get current user's profile
exports.getMe = async (req, res) => {
    try {
        console.log('getMe: req.user:', req.user);
        console.log('getMe: req.user.id:', req.user.id);
        const user = await User.findById(req.user.id).select('-password').populate('friends'); // Populate friends to get count
        console.log('getMe: User found:', user ? user.email : 'None');
        if (!user) {
            return res.status(404).json({ msg: 'User not found' });
        }
        res.json(user);
    } catch (err) {
        console.error('getMe: Error fetching user:', err.message);
        res.status(500).send('Server error');
    }
};

// Get all users (excluding passwords)
exports.getAllUsers = async (req, res) => {
    try {
        const users = await User.find().select('-password');
        res.json(users);
    } catch (err) {
        console.error(err.message);
        res.status(500).send('Server error');
    }
};

// Search users by name (case-insensitive)
exports.searchUsers = async (req, res) => {
    try {
      const q = req.query.q || '';
      const regex = new RegExp(q, 'i'); // case-insensitive
      const users = await User.find(
        { name: { $regex: regex } },
        { password: 0 } // don’t return password
      );
      res.json(users);
    } catch (e) {
      res.status(500).json({ error: e.message });
    }
  };

// Get children for the authenticated user
exports.getChildren = async (req, res) => {
    try {
        const userId = req.user.id;
        const user = await User.findById(userId).populate('children', 'name profilePicture');
        if (!user) {
            return res.status(404).json({ msg: 'User not found' });
        }
        res.json(user.children);
    } catch (err) {
        console.error('getChildren: Error fetching children:', err.message);
        res.status(500).send('Server error');
    }
};

// Report a user
exports.reportUser = async (req, res) => {
    console.log('Backend: reportUser received.');
    try {
        const reporterId = req.user.id; // The logged-in user making the report
        const reportedUserId = req.params.userId; // The user being reported
        const { reason } = req.body; // The reason for the report

        if (!reason || reason.trim() === '') {
            return res.status(400).json({ message: 'Report reason cannot be empty.' });
        }

        if (reporterId === reportedUserId) {
            return res.status(400).json({ message: "You cannot report yourself." });
        }

        // Create a new report document
        const report = new Report({
            reporterId,
            reportedUserId,
            reason,
            status: 'pending', // Default status
        });
        await report.save();

        console.log(`Backend: User ${reporterId} reported user ${reportedUserId} for reason: ${reason}`);
        res.status(201).json({ message: 'User reported successfully', report });
    } catch (err) {
        console.error('Backend: Error in reportUser:', err.message);
        res.status(500).json({ error: err.message });
    }
};

// Get all reports
exports.getAllReports = async (req, res) => {
    try {
        const reports = await Report.find()
            .populate('reporterId', 'name email')
            .populate('reportedUserId', 'name email')
            .sort({ createdAt: -1 });
        res.json(reports);
    } catch (err) {
        console.error('Backend: Error in getAllReports:', err.message);
        res.status(500).json({ error: err.message });
    }
};

// Get report counts for all reported users
exports.getUserReportCounts = async (req, res) => {
    try {
        const reportCounts = await Report.aggregate([
            { $group: { _id: '$reportedUserId', count: { $sum: 1 } } },
            { $lookup: { from: 'users', localField: '_id', foreignField: '_id', as: 'reportedUser' } },
            { $unwind: '$reportedUser' },
            { $project: { _id: 0, reportedUserId: '$_id', reportedUserName: '$reportedUser.name', reportCount: '$count' } },
        ]);
        res.json(reportCounts);
    } catch (err) {
        console.error('Backend: Error in getUserReportCounts:', err.message);
        res.status(500).json({ error: err.message });
    }
};