const express = require("express");
const bodyParser = require("body-parser");
const path = require("path");

const app = express();
app.use(bodyParser.urlencoded({ extended: true }));
app.use(bodyParser.json());
app.use(express.urlencoded({ extended: true }));
app.use(express.json());

app.use(express.static(__dirname));

const PORT = 3000;

let users = [];
let tempUser = null;
let currentCaptcha = "";
let captchaAttempts = 0;

// ================= HOME PAGE =================
app.get("/", (req, res) => {
    res.sendFile(path.join(__dirname, "register.html"));
});

// ================= REGISTER ROUTE =================
app.post("/register", (req, res) => {

    const { username, password, age, email, mobile } = req.body;
    const userAge = Number(age);

    if (!username || username.length < 5 || username.length > 15)
        return res.json({ success: false, message: "Username must be 5–15 characters" });

    if (!password || password.length < 5 || password.length > 9)
        return res.json({ success: false, message: "Password must be 5–9 characters" });

    if (isNaN(userAge) || userAge < 18 || userAge > 60)
        return res.json({ success: false, message: "Age must be between 18 and 60" });

    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(email))
        return res.json({ success: false, message: "Invalid Email Format" });

    const mobileRegex = /^\d{10}$/;
    if (!mobileRegex.test(mobile))
        return res.json({ success: false, message: "Mobile must be exactly 10 digits" });

    tempUser = { username, password, age: userAge, email, mobile };
    captchaAttempts = 0; // reset attempts for new user


    // IMPORTANT: Send JSON instead of redirect
    res.json({ success: true });
});

// ================= CAPTCHA PAGE =================
app.get("/captcha", (req, res) => {

    // If user not registered yet
    if (!tempUser) {
        return res.redirect("/");
    }

    // Generate NEW captcha every time captcha page loads
    currentCaptcha = generateCaptcha();

    res.sendFile(path.join(__dirname, "captcha.html"));
});
// ================= GET CAPTCHA TEXT =================
app.get("/get-captcha", (req, res) => {
    res.json({ captcha: currentCaptcha });
});


// ================= VERIFY CAPTCHA =================
app.post("/verify-captcha", (req, res) => {

    const { captchaInput } = req.body;

    if (!tempUser) {
        return res.redirect("/");
    }

    if (captchaInput === currentCaptcha) {

        users.push(tempUser);

        const name = tempUser.username;

        tempUser = null;
        currentCaptcha = "";
        captchaAttempts = 0;

        return res.send(successPage(name)); // sends HTML
    } 
    else {

        captchaAttempts++;

        if (captchaAttempts >= 3) {

            tempUser = null;
            currentCaptcha = "";
            captchaAttempts = 0;

            return res.status(403).json({
                redirect: true,
                message: "Too many failed attempts. Please register again."
            });
        }

        currentCaptcha = generateCaptcha();

        return res.status(400).json({
            success: false,
            message: `Invalid Captcha! Attempt ${captchaAttempts} of 3.`
        });
    }
});

// ================= VIEW USERS =================
app.get("/users", (req, res) => {
    res.send(usersPage(users));
});
// ================= CAPTCHA GENERATOR FUNCTION =================
function generateCaptcha() {
    const chars = "ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789";
    let captcha = "";
    for (let i = 0; i < 6; i++) {
        captcha += chars.charAt(Math.floor(Math.random() * chars.length));
    }
    return captcha;
}

function successPage(username) {
    return `
    <!DOCTYPE html>
    <html>
    <head>
        <title>Registration Successful</title>
        <style>
            body {
                height: 100vh;
                margin: 0;
                font-family: "Segoe UI", sans-serif;
                background: linear-gradient(135deg, #00c6ff, #0072ff);
                display: flex;
                justify-content: center;
                align-items: center;
            }

            .card {
                background: white;
                padding: 40px;
                border-radius: 15px;
                width: 400px;
                text-align: center;
                box-shadow: 0 15px 35px rgba(0,0,0,0.2);
            }

            h1 {
                color: #28a745;
                margin-bottom: 15px;
            }

            .btn {
                text-decoration: none;
                padding: 10px 20px;
                background: #0072ff;
                color: white;
                border-radius: 8px;
            }

            .btn:hover {
                background: #005ad1;
            }
        </style>
    </head>
    <body>
        <div class="card">
            <h1>✔ Registration Successful</h1>
            <p>Welcome, <b>${username}</b>!</p>
            <a href="/" class="btn">Register Again</a>
        </div>
    </body>
    </html>
    `;
}

function usersPage(users) {
    let rows = "";

    users.forEach(user => {
        rows += `
            <tr>
                <td>${user.username}</td>
                <td>${user.age}</td>
                <td>${user.email}</td>
                <td>${user.mobile}</td>
            </tr>
        `;
    });

    return `
    <!DOCTYPE html>
    <html>
    <head>
        <title>Registered Users</title>
        <style>
            * {
                margin: 0;
                padding: 0;
                box-sizing: border-box;
                font-family: Arial;
            }

            body {
                min-height: 100vh;
                background: linear-gradient(135deg, #667eea, #764ba2);
                display: flex;
                justify-content: center;
                align-items: center;
            }

            .container {
                background: white;
                padding: 30px;
                border-radius: 12px;
                width: 800px;
                box-shadow: 0 15px 35px rgba(0,0,0,0.2);
            }

            h2 {
                text-align: center;
                margin-bottom: 20px;
                color: #333;
            }

            table {
                width: 100%;
                border-collapse: collapse;
            }

            th, td {
                padding: 12px;
                text-align: center;
            }

            th {
                background: #667eea;
                color: white;
            }

            tr:nth-child(even) {
                background: #f2f2f2;
            }

            tr:hover {
                background: #e6e6ff;
            }

            .btn {
                display: inline-block;
                margin-top: 20px;
                padding: 8px 15px;
                background: #667eea;
                color: white;
                text-decoration: none;
                border-radius: 6px;
            }

            .btn:hover {
                background: #5a67d8;
            }
        </style>
    </head>
    <body>
        <div class="container">
            <h2>Registered Users</h2>
            <table>
                <tr>
                    <th>Username</th>
                    <th>Age</th>
                    <th>Email</th>
                    <th>Mobile</th>
                </tr>
                ${rows}
            </table>
            <div style="text-align:center;">
                <a href="/" class="btn">Back</a>
            </div>
        </div>
    </body>
    </html>
    `;
}


app.listen(PORT, () => {
    console.log(`Server running on http://localhost:${PORT}`);
});
