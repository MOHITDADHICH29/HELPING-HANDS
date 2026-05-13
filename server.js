require('dotenv').config();
const express = require('express');
const path = require('path');
const fs = require('fs');
const helmet = require('helmet');
const donorRouter = require('./donor/donor.routes');

const app = express();
const isProd = process.env.NODE_ENV === 'production';

if (isProd) {
    app.set('trust proxy', 1);
    app.use(helmet({ contentSecurityPolicy: false }));
}

app.use(express.urlencoded({ extended: false }));
app.use(express.json());
app.use(express.static(path.join(__dirname, 'public')));
app.use('/electricity', express.static(path.join(__dirname, 'public', 'electricity')));

const { registerUser, authenticateUser } = require('./user');

app.use('/donor', donorRouter);

app.post('/register', (req, res) => {
    const { username, password } = req.body;
    try {
        registerUser(username, password);
        res.status(201).send('User registered successfully');
    } catch (error) {
        res.status(400).send(error.message);
    }
});

app.post('/login', (req, res) => {
    const { username, password } = req.body;
    const isAuthenticated = authenticateUser(username, password);
    if (isAuthenticated) {
        res.status(200).send('Login successful');
    } else {
        res.status(401).send('Invalid username or password');
    }
});

app.get('/electricity', (req, res) => {
    res.redirect(301, '/electricity/');
});

app.get('/blood-banks', (req, res) => {
    res.redirect(301, '/blood-banks/');
});

app.get('/', (req, res) => {
    res.sendFile(path.join(__dirname, 'homepage.html'));
});

app.get('/index.html', (req, res) => {
    res.sendFile(path.join(__dirname, 'homepage.html'));
});

app.get('/donors', (req, res) => {
    const data = fs.readFileSync(path.join(__dirname, 'donor', 'public', 'donors.json'));
    res.type('application/json').send(data);
});

const PORT = Number(process.env.PORT) || 3000;
const HOST = process.env.HOST || '0.0.0.0';
const server = app.listen(PORT, HOST, () => {
    console.log(`Server listening (${isProd ? 'production' : 'development'}) on http://${HOST}:${PORT}`);
});
server.on('error', (err) => {
    if (err.code === 'EADDRINUSE') {
        console.error(
            `\nPort ${PORT} is already in use (an old server may still be running).\n` +
                'Windows: Task Manager → Details → end "node.exe", or:\n' +
                `  netstat -ano | findstr :${PORT}\n` +
                '  taskkill /PID <pid_from_last_column> /F\n' +
                'Then run npm start again.\n'
        );
    }
    throw err;
});
