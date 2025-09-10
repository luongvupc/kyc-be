# For the demo

Start BE:

```
  npm run start:dev
```

Start FE

```
  cd ../kyc-fe
  python3 -m http.server 9889
```
http://localhost:9889

Start ngrok for testing webhook

```
  ngrok http 3000
```

and copy the URL like https://cb374c4260f5.ngrok-free.app/kyc/webhook, paste to Sumsub's webhook AND paste https://cb374c4260f5.ngrok-free.app to FE for testing https://cockpit.sumsub.com/checkus/devSpace/webhooks/webhookManager. (login email: vulh@elinext.com)

# start the local development

- watch mode
$ npm run start:dev

- Run redis (rate limitting)

```
  docker compose up -d redis
```

- Redis monitoring

```
  docker exec -it redis redis-cli
  keys *
```

# Notes

- When using the RateLimitGuard, it should be after the JwtAuthGuard @UseGuards(JwtAuthGuard,RateLimitGuard)

## Email Testing with MailHog

For development and testing, this project includes MailHog - a local email testing service that captures all outgoing emails.

### Starting MailHog

```bash
# Start MailHog along with other services
docker compose up -d mailhog

# Or start all services
docker compose up -d
```

### Accessing MailHog

- **Web UI**: http://localhost:8025
- **SMTP Port**: 1025 (for sending emails)

### How It Works

1. **Development Mode**: When `NODE_ENV=development`, emails are sent to MailHog
2. **Email Capture**: All emails are captured and displayed in the MailHog web interface
3. **No Real Emails**: Emails never leave your local machine
4. **Testing**: Perfect for testing email verification, password resets, etc.

### Testing Email Flow

1. **Register a user** - verification email will be sent to MailHog
2. **Check MailHog UI** at http://localhost:8025
3. **Click verification link** from the captured email
4. **User account verified** and ready for login

### Environment Variables

Add to your `.env` file:
```bash
NODE_ENV=development
APP_URL=http://localhost:3000
```

### Production Email Setup

When ready for production, configure real email services:

```bash
# SMTP Configuration
SMTP_HOST=smtp.gmail.com
SMTP_PORT=587
SMTP_SECURE=false
SMTP_USER=your-email@gmail.com
SMTP_PASS=your-app-password
```

## API Endpoints