-- Migration: Add password reset fields to user table
-- Run this SQL script to add the required fields for password reset functionality

ALTER TABLE user 
ADD COLUMN passwordResetToken VARCHAR(255) NULL,
ADD COLUMN passwordResetExpires DATETIME NULL;

-- Add index for better performance when looking up reset tokens
CREATE INDEX idx_user_password_reset_token ON user(passwordResetToken);
