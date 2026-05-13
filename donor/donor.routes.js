const express = require('express');
const path = require('path');
const fs = require('fs');
const multer = require('multer');

const router = express.Router();

router.use(express.static(path.join(__dirname, 'public')));

const uploadsDir = path.join(__dirname, 'public', 'uploads');
if (!fs.existsSync(uploadsDir)) {
    fs.mkdirSync(uploadsDir, { recursive: true });
}

const storage = multer.diskStorage({
    destination: (req, file, cb) => {
        cb(null, uploadsDir);
    },
    filename: (req, file, cb) => {
        const uniqueName = Date.now() + '-' + Math.round(Math.random() * 1E9);
        cb(null, uniqueName + path.extname(file.originalname));
    }
});

const upload = multer({
    storage: storage,
    limits: { fileSize: 5 * 1024 * 1024 },
    fileFilter: (req, file, cb) => {
        if (file.mimetype.startsWith('image/')) {
            cb(null, true);
        } else {
            cb(new Error('Only image files are allowed'));
        }
    }
});

function appendDonorToPublicJson(entry) {
    const jsonPath = path.join(__dirname, 'public', 'donors.json');
    const raw = fs.readFileSync(jsonPath, 'utf8');
    const list = JSON.parse(raw);
    if (!Array.isArray(list)) {
        throw new Error('donors.json is not an array');
    }
    list.push(entry);
    fs.writeFileSync(jsonPath, `${JSON.stringify(list, null, 2)}\n`, 'utf8');
}

const Validator = {
    validateName(name) {
        if (!name) {
            return { isValid: false, error: 'Name is required' };
        }
        name = name.trim().replace(/\s+/g, ' ');
        if (name.length < 2 || name.length > 50) {
            return { isValid: false, error: 'Name must be between 2-50 characters' };
        }
        const nameRegex = /^[A-Za-z]+(?:\s+[A-Za-z]+)*$/;
        if (!nameRegex.test(name)) {
            return { isValid: false, error: 'Name can only contain letters and spaces' };
        }
        return { isValid: true, value: name };
    },

    validateMobile(number) {
        if (!number) {
            return { isValid: false, error: 'Mobile number is required' };
        }
        const mobileStr = String(number).trim().replace(/\s+/g, '');
        const mobileRegex = /^[6-9]\d{9}$/;
        if (!mobileRegex.test(mobileStr)) {
            return { isValid: false, error: 'Invalid mobile number. Must be 10 digits starting with 6-9' };
        }
        return { isValid: true, value: parseInt(mobileStr, 10) };
    },

    validateBloodGroup(bloodGroup) {
        if (bloodGroup === null || bloodGroup === undefined) {
            return { isValid: false, error: 'Blood group is required' };
        }
        const bloodGroupStr = String(bloodGroup).trim().toUpperCase();
        const validBloodGroups = ['A+', 'A-', 'B+', 'B-', 'AB+', 'AB-', 'O+', 'O-'];
        if (bloodGroupStr === '') {
            return { isValid: false, error: 'Blood group cannot be empty' };
        }
        if (!validBloodGroups.includes(bloodGroupStr)) {
            return { isValid: false, error: `Invalid blood group. Must be one of: ${validBloodGroups.join(', ')}` };
        }
        return { isValid: true, value: bloodGroupStr };
    },

    validateLocation(location, fieldName) {
        if (!location) {
            return { isValid: false, error: `${fieldName} is required` };
        }
        location = location.trim();
        if (location.length < 2 || location.length > 50) {
            return { isValid: false, error: `${fieldName} must be between 2-50 characters` };
        }
        const locationRegex = /^[A-Za-z\s]+$/;
        if (!locationRegex.test(location)) {
            return { isValid: false, error: `${fieldName} can only contain letters and spaces` };
        }
        return { isValid: true, value: location };
    },

    validateDob(dobStr) {
        if (!dobStr || String(dobStr).trim() === '') {
            return { isValid: false, error: 'Date of birth is required' };
        }
        const s = String(dobStr).trim();
        if (!/^\d{4}-\d{2}-\d{2}$/.test(s)) {
            return { isValid: false, error: 'Use the date picker (YYYY-MM-DD)' };
        }
        const d = new Date(s + 'T12:00:00.000Z');
        if (Number.isNaN(d.getTime())) {
            return { isValid: false, error: 'Invalid date of birth' };
        }
        const today = new Date();
        const todayUtc = new Date(Date.UTC(today.getFullYear(), today.getMonth(), today.getDate()));
        if (d > todayUtc) {
            return { isValid: false, error: 'Date of birth cannot be in the future' };
        }
        const min = new Date(Date.UTC(today.getFullYear() - 120, today.getMonth(), today.getDate()));
        if (d < min) {
            return { isValid: false, error: 'Please enter a realistic date of birth' };
        }
        const age18 = new Date(Date.UTC(today.getFullYear() - 18, today.getMonth(), today.getDate()));
        if (d > age18) {
            return { isValid: false, error: 'Donors must be at least 18 years old' };
        }
        return { isValid: true, value: s };
    }
};

router.get('/', (req, res) => {
    res.redirect(302, '/donor/public/index.html');
});

router.get('/register', (req, res) => {
    res.sendFile(path.join(__dirname, 'index.html'));
});

router.post('/register', upload.single('idImage'), (req, res) => {
    try {
        if (!req.file) {
            return res.redirect('/donor/register?error=' + encodeURIComponent('Please upload an ID document image'));
        }

        const nameValidation = Validator.validateName(req.body.Name);
        if (!nameValidation.isValid) {
            try { fs.unlinkSync(req.file.path); } catch (e) { /* ignore */ }
            return res.redirect('/donor/register?error=' + encodeURIComponent(nameValidation.error));
        }

        const mobileValidation = Validator.validateMobile(req.body['Mobile Number']);
        if (!mobileValidation.isValid) {
            try { fs.unlinkSync(req.file.path); } catch (e) { /* ignore */ }
            return res.redirect('/donor/register?error=' + encodeURIComponent(mobileValidation.error));
        }

        const bloodGroupValidation = Validator.validateBloodGroup(req.body['Blood Group']);
        if (!bloodGroupValidation.isValid) {
            try { fs.unlinkSync(req.file.path); } catch (e) { /* ignore */ }
            return res.redirect('/donor/register?error=' + encodeURIComponent(bloodGroupValidation.error));
        }

        const dobValidation = Validator.validateDob(req.body.dob);
        if (!dobValidation.isValid) {
            try { fs.unlinkSync(req.file.path); } catch (e) { /* ignore */ }
            return res.redirect('/donor/register?error=' + encodeURIComponent(dobValidation.error));
        }

        const locationFields = ['State', 'District', 'City'];
        for (const field of locationFields) {
            const locationValidation = Validator.validateLocation(req.body[field], field);
            if (!locationValidation.isValid) {
                try { fs.unlinkSync(req.file.path); } catch (e) { /* ignore */ }
                return res.redirect('/donor/register?error=' + encodeURIComponent(locationValidation.error));
            }
        }

        appendDonorToPublicJson({
            State: req.body.State,
            District: req.body.District,
            City: req.body.City,
            'Blood Group': bloodGroupValidation.value,
            Name: nameValidation.value,
            'Mobile Number': mobileValidation.value,
            dob: dobValidation.value,
            idImage: path.basename(req.file.path)
        });

        res.redirect('/donor/register?success=' + encodeURIComponent('Registration successful! You are listed in the donor directory.'));
    } catch (error) {
        console.error('[donor/register]', error);
        if (req.file) {
            try { fs.unlinkSync(req.file.path); } catch (e) { /* ignore */ }
        }
        const msg =
            error.code === 'ENOENT'
                ? 'Server could not update donor list file. Check deployment file permissions.'
                : 'Could not save registration. Please try again or contact support.';
        res.redirect('/donor/register?error=' + encodeURIComponent(msg));
    }
});

router.use((err, req, res, next) => {
    if (!err) return next();
    console.error('[donor]', err.message);
    if (req.method === 'POST' && req.path === '/register') {
        return res.redirect('/donor/register?error=' + encodeURIComponent(err.message || 'Upload or form error'));
    }
    next(err);
});

module.exports = router;
