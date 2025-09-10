# OAuth Authentication

This module implements OAuth authentication with Facebook and Google using Passport.js strategies.

## Features

- **Facebook OAuth** - Login with Facebook account
- **Google OAuth** - Login with Google account
- **Hybrid Authentication** - Support for both OAuth and traditional email/password
- **Automatic User Creation** - New OAuth users are automatically created
- **Account Linking** - Existing users can link OAuth accounts
- **JWT Integration** - OAuth users receive JWT tokens for API access

## OAuth Flow

### 1. Get OAuth URLs
```
GET /auth/oauth/urls  -> Returns OAuth provider URLs
```

### 2. Initiate OAuth
```
GET /auth/facebook     -> Redirects to Facebook
GET /auth/google       -> Redirects to Google
```

### 3. OAuth Callback
```
GET /auth/facebook/callback  -> Returns JSON with user data and JWT tokens
GET /auth/google/callback    -> Returns JSON with user data and JWT tokens
```

### 4. User Processing
- Validate OAuth profile
- Create or update user account
- Generate JWT tokens
- Return JSON response for frontend consumption

## API Endpoints

### OAuth Authentication
- `GET /auth/oauth/urls` - Get OAuth provider URLs
- `GET /auth/facebook` - Initiate Facebook OAuth
- `GET /auth/facebook/callback` - Facebook OAuth callback
- `GET /auth/google` - Initiate Google OAuth
- `GET /auth/google/callback` - Google OAuth callback

### OAuth Management
- `GET /auth/oauth/status` - Check OAuth account status (requires JWT)
- `POST /auth/oauth/unlink` - Unlink OAuth account (requires JWT)

## Environment Variables

```bash
# Facebook OAuth
FACEBOOK_APP_ID=your_facebook_app_id
FACEBOOK_APP_SECRET=your_facebook_app_secret
FACEBOOK_CALLBACK_URL=http://localhost:3000/auth/facebook/callback

# Google OAuth
GOOGLE_CLIENT_ID=your_google_client_id
GOOGLE_CLIENT_SECRET=your_google_client_secret
GOOGLE_CALLBACK_URL=http://localhost:3000/auth/google/callback

# Frontend
FRONTEND_URL=http://localhost:3000
```

## Database Schema

The User entity has been extended with OAuth fields:

```typescript
@Entity()
export class User {
  // ... existing fields
  
  @Column({ nullable: true })
  oauthProvider: string;  // 'facebook' or 'google'
  
  @Column({ nullable: true })
  oauthId: string;        // OAuth provider's user ID
  
  @Column({ nullable: true })
  firstName: string;      // First name from OAuth
  
  @Column({ nullable: true })
  lastName: string;       // Last name from OAuth
  
  @Column({ nullable: true })
  displayName: string;    // Display name from OAuth
  
  @Column({ nullable: true })
  password: string;       // Now nullable for OAuth users
}
```

## OAuth Strategies

### Facebook Strategy
- **Scope**: `email`, `public_profile`
- **Profile Fields**: `emails`, `name`, `id`, `displayName`
- **Callback URL**: `/auth/facebook/callback`

### Google Strategy
- **Scope**: `email`, `profile`
- **Profile Fields**: `emails`, `name`, `id`, `displayName`
- **Callback URL**: `/auth/google/callback`

## User Management

### New OAuth Users
- Automatically created with verified email
- Assigned default role 'user'
- No password required

### Existing Users
- Can link OAuth accounts to existing email
- OAuth info is added to existing profile
- Email verification status maintained

### Hybrid Authentication
- Users can login with either OAuth or email/password
- OAuth users skip password verification
- Traditional users require password

## Security Features

- **Email Verification**: OAuth emails are pre-verified
- **JWT Tokens**: Secure API access after OAuth
- **Account Linking**: Prevents duplicate accounts
- **Token Expiration**: Configurable JWT expiration
- **Refresh Tokens**: Long-term session management

## Frontend Integration

### OAuth Initiation
```javascript
// Get OAuth URLs from backend
const response = await fetch('/auth/oauth/urls');
const { data } = await response.json();

// Redirect to OAuth provider
window.location.href = data.facebook;  // or data.google
```

### OAuth Callback Handling
```javascript
// After OAuth callback, the backend returns JSON response
// Your frontend should handle the OAuth flow and make a request to the callback URL
const response = await fetch('/auth/facebook/callback'); // or /auth/google/callback
const result = await response.json();

if (result.success) {
  const { user, auth } = result.data;
  
  // Store tokens
  localStorage.setItem('access_token', auth.access_token);
  localStorage.setItem('refresh_token', auth.refresh_token);
  
  // Store user info
  localStorage.setItem('user', JSON.stringify(user));
  
  // Redirect to dashboard
  window.location.href = '/dashboard';
}
```

### OAuth Status Check
```javascript
// Check if user has linked OAuth accounts
const response = await fetch('/auth/oauth/status', {
  headers: {
    'Authorization': `Bearer ${accessToken}`
  }
});
const { data } = await response.json();

console.log('OAuth Status:', data);
// { hasOAuth: true, oauthProvider: 'facebook', oauthId: '123', isLinked: false }
```

### Unlink OAuth Account
```javascript
// Unlink OAuth account (requires password to be set)
const response = await fetch('/auth/oauth/unlink', {
  method: 'POST',
  headers: {
    'Authorization': `Bearer ${accessToken}`
  }
});
const result = await response.json();
```

## Testing

### Development Setup
1. Create OAuth apps in Facebook/Google developer consoles
2. Set callback URLs to localhost for development
3. Add credentials to `.env` file
4. Run database migration
5. Test OAuth flow

### Production Setup
1. Update callback URLs to production domain
2. Configure proper CORS settings
3. Use HTTPS for all OAuth callbacks
4. Set appropriate JWT expiration times

## Troubleshooting

### Common Issues
- **Invalid OAuth State**: Check callback URLs and app configuration
- **Missing Scopes**: Ensure required scopes are requested
- **Database Errors**: Run migration script for OAuth fields
- **CORS Issues**: Configure proper CORS for OAuth callbacks

### Debug Endpoints
- `/auth/debug-env` - Check environment configuration
- `/auth/test-email` - Test email service connection
