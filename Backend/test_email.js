const nodemailer = require('nodemailer');
const dotenv = require('dotenv');
dotenv.config();

const transporter = nodemailer.createTransport({
    host: process.env.SMTP_HOST,
    port: parseInt(process.env.SMTP_PORT || '587'),
    secure: process.env.SMTP_PORT === '465',
    auth: {
        user: process.env.SMTP_USER,
        pass: process.env.SMTP_PASS,
    },
    tls: {
        rejectUnauthorized: false
    }
});

const mailOptions = {
    from: process.env.SMTP_FROM,
    to: process.env.SMTP_USER, // Send to self
    subject: 'DGTCIP - SMTP Connectivity Test',
    text: 'If you see this, your SMTP settings are correct.'
};

console.log('Attempting to send test email...');
transporter.sendMail(mailOptions, (error, info) => {
    if (error) {
        console.error('SMTP Test Failed:', error);
    } else {
        console.log('SMTP Test Successful:', info.response);
    }
});
