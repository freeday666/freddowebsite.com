
require('dotenv').config();

const express = require('express');
const session = require('express-session');
const helmet = require('helmet');
const rateLimit = require('express-rate-limit');
const path = require('path');
const crypto = require('crypto');

const app = express();

const PORT = process.env.PORT || 3000;
const CLIENT_ID = process.env.DISCORD_CLIENT_ID;
const CLIENT_SECRET = process.env.DISCORD_CLIENT_SECRET;
const CALLBACK_URL = process.env.DISCORD_CALLBACK_URL;

if (!CLIENT_ID || !CLIENT_SECRET || !CALLBACK_URL ||
    !process.env.SESSION_SECRET) {
  console.error('FOUT: Controleer je .env configuratie.');
  process.exit(1);
}

app.set('trust proxy', 1);
app.use(helmet({
  contentSecurityPolicy: false
}));
app.use(express.json({ limit: '100kb' }));

app.use(session({
  name: 'freddo.sid',
  secret: process.env.SESSION_SECRET,
  resave: false,
  saveUninitialized: false,
  cookie: {
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production',
    sameSite: 'lax',
    maxAge: 24 * 60 * 60 * 1000
  }
}));

app.use('/auth', rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 30
}));

app.use(express.static(path.join(__dirname, 'public')));

// Discord OAuth2 login
app.get('/auth/discord', (req, res) => {
  const state = crypto.randomBytes(24).toString('hex');
  req.session.oauthState = state;

  const params = new URLSearchParams({
    client_id: CLIENT_ID,
    response_type: 'code',
    redirect_uri: CALLBACK_URL,
    scope: 'identify',
    state
  });

  res.redirect(
    'https://discord.com/oauth2/authorize?' + params.toString()
  );
});

// Discord OAuth2 callback
app.get('/auth/discord/callback', async (req, res) => {
  const { code, state } = req.query;

  if (!code || !state || state !== req.session.oauthState) {
    return res.status(400).send('Ongeldige OAuth-aanvraag.');
  }

  delete req.session.oauthState;

  try {
    const tokenResponse = await fetch(
      'https://discord.com/api/v10/oauth2/token',
      {
        method: 'POST',
        headers: {
          'Content-Type': 'application/x-www-form-urlencoded'
        },
        body: new URLSearchParams({
          client_id: CLIENT_ID,
          client_secret: CLIENT_SECRET,
          grant_type: 'authorization_code',
          code,
          redirect_uri: CALLBACK_URL
        })
      }
    );

    const tokens = await tokenResponse.json();

    if (!tokenResponse.ok || !tokens.access_token) {
      console.error('Discord token exchange failed:', tokens.error);
      return res.status(401).send('Discord login is mislukt.');
    }

    const userResponse = await fetch(
      'https://discord.com/api/v10/users/@me',
      {
        headers: {
          Authorization: `Bearer ${tokens.access_token}`
        }
      }
    );

    const user = await userResponse.json();

    if (!userResponse.ok || !user.id) {
      return res.status(401).send('Discord account kon niet worden opgehaald.');
    }

    // Sla alleen noodzakelijke accountinformatie op.
    req.session.user = {
      id: user.id,
      username: user.global_name || user.username,
      avatar: user.avatar
    };

    req.session.save((err) => {
      if (err) {
        console.error(err);
        return res.status(500).send('Sessie opslaan mislukt.');
      }
      res.redirect('/');
    });

  } catch (error) {
    console.error('OAuth error:', error);
    res.status(500).send('Interne serverfout tijdens Discord login.');
  }
});

// Ingelogde gebruiker ophalen
app.get('/api/me', (req, res) => {
  res.json({
    user: req.session.user || null
  });
});

// Serverstatus
app.get('/api/status', (req, res) => {
  res.json({
    name: 'FREDDO HOSTING',
    status: 'online',
    uptime: Math.floor(process.uptime())
  });
});

// Uitloggen
app.post('/auth/logout', (req, res) => {
  req.session.destroy((err) => {
    if (err) {
      return res.status(500).json({ error: 'Uitloggen mislukt.' });
    }

    res.clearCookie('freddo.sid');
    res.json({ success: true });
  });
});

// 404
app.use((req, res) => {
  res.status(404).send('Pagina niet gevonden.');
});

app.listen(PORT, () => {
  console.log('================================');
  console.log(' FREDDO HOSTING IS ONLINE');
  console.log(` http://localhost:${PORT}`);
  console.log('================================');
});
