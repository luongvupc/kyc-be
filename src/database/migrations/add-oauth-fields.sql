-- Migration: Add OAuth fields to user table
-- Run this SQL script to add the required fields for OAuth authentication

ALTER TABLE user 
ADD COLUMN oauthProvider VARCHAR(50) NULL,
ADD COLUMN oauthId VARCHAR(255) NULL,
ADD COLUMN firstName VARCHAR(100) NULL,
ADD COLUMN lastName VARCHAR(100) NULL,
ADD COLUMN displayName VARCHAR(255) NULL;

-- Make password nullable for OAuth users
ALTER TABLE user MODIFY COLUMN password VARCHAR(255) NULL;

-- Add indexes for better performance
CREATE INDEX idx_user_oauth_provider ON user(oauthProvider);
CREATE INDEX idx_user_oauth_id ON user(oauthId);
CREATE INDEX idx_user_email_oauth ON user(email, oauthProvider);

-- Add unique constraint for OAuth provider + ID combination
ALTER TABLE user ADD CONSTRAINT uk_user_oauth UNIQUE (oauthProvider, oauthId);
