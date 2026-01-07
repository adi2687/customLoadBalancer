import nodemailer from 'nodemailer';
import dotenv from 'dotenv';

dotenv.config();

const transporter = nodemailer.createTransport({
  service: 'gmail',
  auth: {
    user: process.env.EMAIL_USER,
    pass: process.env.EMAIL_PASS
  }
});
const deployed="https://outfit-ai-liart.vercel.app"
export const sendWelcomeEmail = async (to, username) => {
  try {
    
    const mailOptions = {
      from: process.env.EMAIL_USER,
      to,
      subject: 'Welcome to Outfit AI!',
      html: `
      hey 
      `
    };

    const info = await transporter.sendMail(mailOptions);
    console.log('Welcome email sent successfully:', info.messageId);
    console.log('Preview URL:', nodemailer.getTestMessageUrl(info));
    return {success:true,info};
  } catch (error) {
    console.error('Error sending welcome email:', error);
    console.error('Email configuration:', {
      user: process.env.EMAIL_USER,
      pass: process.env.EMAIL_PASS ? '***Password exists***' : '***Password missing***'
    });
    // Don't throw the error to prevent registration from failing if email fails
    return {success:false};
  }
};
export const sendPasswordResetEmail = async (to, resetLink) => {
  try {
    const mailOptions = {
      from: process.env.EMAIL_USER,
      to,
      subject: 'Password Reset - Outfit AI',
      html: `
        <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; padding: 20px; color: #333;">
          <div style="background: linear-gradient(135deg, #6e8efb, #a777e3); padding: 20px; border-radius: 8px 8px 0 0; text-align: center;">
            <h1 style="color: white; margin: 0;">Reset Your Password</h1>
          </div>
          <div style="background-color: #f8f9fa; padding: 20px; border-radius: 0 0 8px 8px; border: 1px solid #ddd; border-top: none;">
            <h2>Password Reset Request</h2>
            <p>We received a request to reset your password. Click the button below to create a new password:</p>
            <div style="margin: 30px 0; text-align: center;">
              <a href="${resetLink}" style="background: linear-gradient(135deg, #6e8efb, #a777e3); color: white; padding: 10px 20px; text-decoration: none; border-radius: 5px; font-weight: bold;">Reset Password</a>
            </div>
            <p>If you didn't request a password reset, you can safely ignore this email.</p>
            <p>This link will expire in 1 hour for security reasons.</p>
            <p style="margin-top: 30px; font-size: 12px; color: #666; text-align: center;">
              © ${new Date().getFullYear()} Outfit AI. All rights reserved.
            </p>
          </div>
        </div>
      `
    };

    const info = await transporter.sendMail(mailOptions);
    console.log('Password reset email sent successfully:', info.messageId);
    return info;
  } catch (error) {
    console.error('Error sending password reset email:', error);
    throw error;
  }
};
