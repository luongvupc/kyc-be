# Authentication Configuration Guide

## Environment Variables

Create a `.env` file in your project root with the following variables:

```bash
# JWT Configuration
JWT_SECRET=your-super-secret-key-change-in-production
JWT_ACCESS_EXPIRES_IN=15m
JWT_REFRESH_EXPIRES_IN=7d
JWT_ISSUER=your-app-name
JWT_AUDIENCE=your-app-users

# Database Configuration
DB_HOST=localhost
DB_PORT=5432
DB_USERNAME=postgres
DB_PASSWORD=root
DB_DATABASE=nestjs

# Redis Configuration (for rate limiting)
USE_REDIS=false
REDIS_URL=redis://localhost:6379
```

## Features

### 1. Access Tokens
- **Expiration**: 15 minutes (configurable)
- **Purpose**: Short-lived tokens for API access
- **Security**: Automatically expire to limit exposure

### 2. Refresh Tokens
- **Expiration**: 7 days (configurable)
- **Purpose**: Long-lived tokens for getting new access tokens
- **Security**: Stored as hashed values in database

### 3. Token Management
- **Refresh Endpoint**: `/auth/refresh` - Get new access token
- **Logout Endpoint**: `/auth/logout` - Invalidate current session
- **Logout All Devices**: `/auth/logout-all` - Invalidate all sessions

### 4. Security Features
- **Token Rotation**: Refresh tokens can be rotated
- **Session Invalidation**: Logout clears refresh token hash
- **Configurable Expiration**: Environment-based token lifetimes
- **Audience & Issuer**: JWT claims for additional security

## API Endpoints

### POST /auth/login
Login with email and password, returns access and refresh tokens.

**Request:**
```json
{
  "email": "user@example.com",
  "password": "password123"
}
```

**Response:**
```json
{
  "access_token": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...",
  "refresh_token": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...",
  "expires_in": 900,
  "refresh_expires_in": 604800,
  "token_type": "Bearer",
  "user": {
    "id": 1,
    "email": "user@example.com",
    "role": "user"
  }
}
```

### POST /auth/refresh
Get a new access token using a refresh token.

**Request:**
```json
{
  "refresh_token": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9..."
}
```

**Response:**
```json
{
  "access_token": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...",
  "expires_in": 900,
  "token_type": "Bearer",
  "user": {
    "id": 1,
    "email": "user@example.com",
    "role": "user"
  }
}
```

### POST /auth/logout
Logout current user (requires valid access token).

**Headers:**
```
Authorization: Bearer <access_token>
```

**Response:**
```json
{
  "message": "Logged out successfully"
}
```

### POST /auth/logout-all
Logout from all devices (requires valid access token).

**Headers:**
```
Authorization: Bearer <access_token>
```

**Response:**
```json
{
  "message": "Logged out from all devices successfully"
}
```

## Usage Flow

1. **Login**: User authenticates and receives access + refresh tokens
2. **API Access**: Use access token for API calls
3. **Token Refresh**: When access token expires, use refresh token to get new one
4. **Logout**: Clear refresh token to invalidate session

## Security Best Practices

1. **Store refresh tokens securely** (httpOnly cookies in production)
2. **Rotate refresh tokens** periodically
3. **Use HTTPS** in production
4. **Set appropriate token expiration times**
5. **Implement rate limiting** on auth endpoints
6. **Log authentication events** for security monitoring
