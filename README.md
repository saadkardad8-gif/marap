# Bladi Bars · Moroccan Rap Games

Jeux de culture rap marocain en Darija, français et anglais : devine le rappeur, devine le son, complète la punchline, 3 indices, Rap IQ, défi du jour, classement, communauté et panneau d'admin.

React 19 · Vite · Tailwind v4 · Framer Motion · Express 5 · MongoDB · JWT

## Lancer en local

```powershell
npm run install:all
npm run dev
```

- Site : http://localhost:5180 · API : http://localhost:4100
- Sans `MONGODB_URI`, une base MongoDB locale démarre toute seule (données dans `~/.marap-data`).
- Admin local : `admin@marap.local` / `Admin#2026` → `/admin`
- `npm run seed` remet le contenu (artistes, jeux, questions, défis) à zéro. Les comptes joueurs sont gardés.

## Personnaliser

- Visuel du hero : déposer l'image dans `client/public/brand/hero.jpg`.
- Liens réseaux sociaux : `client/src/config.js`.
- Artistes, questions, jeux et défis : depuis `/admin`.

## Version GitHub Pages (sans serveur)

Site : https://saadkardad8-gif.github.io/marap/

Chaque envoi sur `main` reconstruit et publie automatiquement cette version (`.github/workflows/pages.yml`).
Les 5 jeux, le défi du jour, les défis de la semaine et les fiches artistes tournent dans le navigateur.
L'XP, les succès et l'historique sont gardés sur l'appareil du joueur (localStorage).
Pas de comptes, de classement partagé, de communauté ni d'admin dans cette version : pour ça, il faut la version serveur ci-dessous.

Tester en local, dans `client` : `npm run build:pages` puis `npx vite preview --mode pages` → http://localhost:4173/marap/

Le contenu (artistes, jeux, rimes, quiz) vient de `server/src/data/catalog.js` : le modifier puis pousser suffit à mettre à jour le site.

## Version complète (Render + MongoDB Atlas)

1. Créer une base gratuite sur MongoDB Atlas et copier la chaîne de connexion (`mongodb+srv://…/marap`). Dans *Network Access*, autoriser `0.0.0.0/0`.
2. Pousser ce dossier sur un dépôt GitHub (le `.env` n'est pas envoyé).
3. Sur Render : *New → Blueprint*, choisir le dépôt. `render.yaml` est lu automatiquement.
4. Renseigner `MONGODB_URI`, `ADMIN_EMAIL`, `ADMIN_PASSWORD` (privé) et `CLIENT_ORIGIN` (l'URL Render du site).

Au premier démarrage, la base est remplie et le compte admin est créé.

Variables : voir `server/.env.example`.
