POUNDS SHOP - Discord OAuth2 backend starter

Files:
- server.js: Node.js + Express OAuth2 Authorization Code flow
- package.json: dependencies and start command
- .env.example: environment variable template only; never upload real .env
- .gitignore: excludes .env and node_modules

Important:
1) Deploy this backend to a Node.js host such as Render.
2) Set these environment variables in the host dashboard:
   DISCORD_CLIENT_ID
   DISCORD_CLIENT_SECRET
   REDIRECT_URI (must exactly match Discord Developer Portal OAuth2 Redirects)
   SESSION_SECRET (a long random secret)
   NODE_ENV=production
3) Set Render start command to: npm start
4) In Discord Developer Portal > OAuth2 > Redirects, add the exact REDIRECT_URI.
5) Open https://YOUR-SERVICE.onrender.com/ and press Verify with Discord.

Do not commit a real .env file or expose the Client Secret. This starter only verifies identity (identify scope); it does not assign roles or store tokens.
