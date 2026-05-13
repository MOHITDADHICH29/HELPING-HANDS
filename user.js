const fs = require('fs');
const bcrypt = require('bcryptjs');
const usersFilePath = 'users.json'; // File to store user data

// Function to register a new user
const registerUser = (username, password) => {
    const hashedPassword = bcrypt.hashSync(password, 10);
    const newUser = { username, password: hashedPassword };

    // Read existing users
    let users = []; 

    if (fs.existsSync(usersFilePath)) {
        const data = fs.readFileSync(usersFilePath);
        users = JSON.parse(data);
    }

    // Check if user already exists
    const userExists = users.find(user => user.username === username);
    if (userExists) {
        throw new Error('User already exists');
    }

    // Add new user and save to file
    users.push(newUser);
    fs.writeFileSync(usersFilePath, JSON.stringify(users)); 
};

// Function to authenticate a user
const authenticateUser = (username, password) => {
    if (fs.existsSync(usersFilePath)) {
        const data = fs.readFileSync(usersFilePath);
        const users = JSON.parse(data);
        const user = users.find(user => user.username === username);
        if (user && bcrypt.compareSync(password, user.password)) {
            return true; // Authentication successful
        }
    }
    return false; // Authentication failed
};

module.exports = { registerUser, authenticateUser };
