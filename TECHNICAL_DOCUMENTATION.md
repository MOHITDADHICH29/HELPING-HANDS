# Blood Donor Registration System - Technical Documentation

## System Overview
The Blood Donor Registration System is a web-based application that facilitates blood donor registration with OCR (Optical Character Recognition) verification capabilities. The system validates user-submitted information against uploaded ID documents to ensure data accuracy and prevent fraud.

## Technology Stack

### Backend Technologies
- **Node.js & Express.js**: Core backend framework
- **SQLite3**: Database management
- **Tesseract.js**: OCR processing
- **Multer**: File upload handling
- **bcrypt**: Password hashing (for future authentication)
- **express-validator**: Input validation
- **helmet**: Security middleware

### Frontend Technologies
- **HTML5**: Structure
- **CSS3**: Styling
- **Bootstrap 4.6.0**: UI framework
- **Vanilla JavaScript**: Client-side functionality

## System Architecture

### 1. Server Configuration (server.js)
- Express.js server setup with static file serving
- Multer configuration for file uploads
- Route handlers for registration and home page
- Error logging system

### 2. Database Schema (src/config/database.js)
```sql
-- Donors Table
CREATE TABLE donors (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    name TEXT NOT NULL,
    mobile_number TEXT NOT NULL,
    blood_group TEXT NOT NULL,
    state TEXT NOT NULL,
    district TEXT NOT NULL,
    city TEXT NOT NULL,
    id_document_path TEXT NOT NULL,
    ocr_verification_status TEXT,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP
);

-- Error Logs Table
CREATE TABLE error_logs (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    error_type TEXT NOT NULL,
    error_message TEXT NOT NULL,
    stack_trace TEXT,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP
);
```

## Key Features

### 1. Form Validation
The system implements comprehensive validation for all input fields:

- **Name Validation**:
  - 2-50 characters
  - Letters and spaces only
  - Proper formatting

- **Mobile Number Validation**:
  - 10 digits
  - Starts with 6-9
  - Indian mobile number format

- **Blood Group Validation**:
  - Valid blood group types (A+, A-, B+, B-, AB+, AB-, O+, O-)
  - Case-insensitive validation

- **Location Validation**:
  - State, District, and City validation
  - 2-50 characters
  - Letters and spaces only

### 2. OCR Verification System

#### OCR Process Flow:
1. **Document Upload**:
   - Handled by Multer
   - 5MB file size limit
   - Image files only

2. **Text Extraction**:
   - Uses Tesseract.js
   - 10-second timeout limit
   - English language processing

3. **Data Verification**:
   - Name extraction using regex patterns
   - Blood group extraction and standardization
   - Verification against submitted form data

#### OCR Patterns
- **Name Extraction Patterns**:
  ```javascript
  const namePatterns = [
      /(?:NAME|NAME:|FULL NAME|FULL NAME:)\s*([A-Z]+(?:\s+[A-Z]+)*)/i,
      /([A-Z]+(?:\s+[A-Z]+)*)\s+(?:S\/O|D\/O|W\/O|SON OF|DAUGHTER OF|WIFE OF)/i,
      /^([A-Z]+(?:\s+[A-Z]+)*)/
  ];
  ```

- **Blood Group Patterns**:
  ```javascript
  const bloodGroupPatterns = [
      /(?:blood\s*(?:group|type|grp)?\s*:?\s*|bg\s*:?\s*|b\.?g\.?\s*:?\s*)((?:A|B|AB|O)\s*[+-]?\s*|(?:A|B|AB|O)\s*(?:POSITIVE|NEGATIVE|POS|NEG))/i,
      /(?:^|\s)((?:A|B|AB|O)\s*[+-]|(?:A|B|AB|O)\s*(?:POSITIVE|NEGATIVE|POS|NEG))(?:\s|$)/i,
      /(?:^|\s)(A|B|AB|O)(?:\s|$)/i
  ];
  ```

### 3. Error Handling
- **Database Errors**: Logged with stack traces
- **OCR Errors**: Timeout and processing errors handled
- **Validation Errors**: Detailed error messages
- **File Upload Errors**: Size and type validation

### 4. Security Measures
- **File Upload Security**:
  - File type validation
  - Size limits
  - Unique filename generation

- **Input Sanitization**:
  - XSS prevention
  - SQL injection prevention
  - Input validation

## Directory Structure
```
/
├── data/                  # Database files
├── public/               # Static files
│   ├── uploads/         # Uploaded documents
│   ├── blood donor/    # Images and assets
│   ├── index.html      # Registration page
│   └── style.css       # Styles
├── src/
│   ├── config/         # Configuration files
│   └── models/         # Database models
├── learnmore/           # Information pages
├── server.js           # Main application file
└── package.json        # Dependencies
```

## Setup and Deployment

### Prerequisites
- Node.js (v12 or higher)
- NPM (v6 or higher)

### Installation
1. Clone the repository
2. Install dependencies:
   ```bash
   npm install
   ```
3. Create `.env` file based on `.env.example`
4. Start the server:
   ```bash
   npm start
   ```

### Development
- Run in development mode:
  ```bash
   npm run dev
   ```
- Run tests:
  ```bash
   npm test
   ```

## Dependencies
```json
{
  "dependencies": {
    "bcrypt": "^5.1.1",
    "cors": "^2.8.5",
    "dotenv": "^16.0.3",
    "express": "^4.21.2",
    "express-rate-limit": "^6.7.0",
    "express-validator": "^7.0.1",
    "helmet": "^7.0.0",
    "jsonwebtoken": "^9.0.2",
    "multer": "^1.4.5-lts.1",
    "nodemailer": "^6.9.1",
    "sharp": "^0.32.6",
    "sqlite3": "^5.1.6",
    "string-similarity": "^4.0.4",
    "tesseract.js": "^4.1.4",
    "uuid": "^9.0.0",
    "validator": "^13.12.0",
    "winston": "^3.8.2"
  }
}
```

## Future Enhancements
1. User authentication system
2. Admin dashboard
3. Email notifications
4. Advanced OCR processing
5. Mobile application integration

## Troubleshooting

### Common Issues
1. **OCR Timeout**:
   - Increase timeout duration in server.js
   - Check image quality
   - Verify Tesseract installation

2. **Database Errors**:
   - Check file permissions
   - Verify SQLite installation
   - Check disk space

3. **Upload Issues**:
   - Verify directory permissions
   - Check file size limits
   - Confirm supported file types

## Support
For technical support or questions, please refer to the documentation or create an issue in the repository.

## License
This project is licensed under the MIT License - see the LICENSE file for details.