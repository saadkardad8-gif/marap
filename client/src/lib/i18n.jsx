import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';

// Darija is written the way it's spoken, not translated word for word.
const dict = {
  en: {
    'nav.games': 'Games', 'nav.daily': 'Daily', 'nav.artists': 'Artists', 'nav.leaderboard': 'Leaderboard', 'nav.community': 'Community',
    'nav.login': 'Log in', 'nav.register': 'Sign up', 'nav.profile': 'My profile', 'nav.settings': 'Settings', 'nav.admin': 'Admin', 'nav.logout': 'Log out', 'nav.menu': 'Menu',
    'hero.kicker': 'MARAP games · {games} games · {questions} questions',
    'hero.play': 'Play', 'hero.sub': 'Rappers, bars, clues and culture from Moroccan rap, turned into games. New challenge every day.',
    'hero.cta': 'Play now', 'hero.surprise': 'Surprise me', 'hero.iq': 'Your Rap IQ', 'hero.next': 'next at {xp}', 'hero.streak': '{n} day streak', 'hero.seeBoard': 'See the Rap IQ leaderboard', 'hero.seeProfile': 'See my profile and achievements', 'settings.username': 'Player name', 'settings.reset': 'Reset my progress', 'settings.resetSub': 'Your XP, achievements and history are saved on this device only. Resetting erases them for good.', 'settings.resetConfirm': 'Erase all your progress on this device?', 'settings.resetDone': 'Progress reset', 'hero.guest': 'Playing as guest: sign up to save your Rap IQ',
    'ticker': ['Play', '{games} games', 'New every day', 'Rap IQ', 'Daily', 'Darija bars', 'Leaderboard'],
    'home.top': 'Top games', 'home.mustPlays': '{n} must-plays', 'home.today': 'Today', 'home.daily.title': 'Daily rap · {date}', 'home.daily.desc': 'The same five questions for everyone. One shot a day.',
    'home.daily.done': 'Done for today: {score} pts ({correct}/{total}). Come back tomorrow.', 'home.challenges': 'Live challenges', 'home.challenges.sub': 'Hit the target score, grab the bonus XP.',
    'home.artists': 'The scene', 'home.artists.sub': 'Names that shaped Moroccan rap', 'home.board': 'Rap IQ leaderboard', 'home.board.sub': 'Top players right now',
    'home.community': 'The block', 'home.community.sub': 'What players are saying', 'home.cantChoose': 'Can’t choose?', 'home.pick': 'Pick a game for me', 'home.stats.players': 'players', 'home.stats.played': 'games played', 'home.stats.questions': 'questions', 'home.stats.artists': 'artists',
    'common.play': 'Play', 'common.playNow': 'Play now', 'common.seeAll': 'See all', 'common.loading': 'Loading…', 'common.retry': 'Retry', 'common.error': 'Something went wrong', 'common.save': 'Save', 'common.cancel': 'Cancel', 'common.delete': 'Delete', 'common.edit': 'Edit', 'common.create': 'Create', 'common.search': 'Search', 'common.all': 'All', 'common.questions': 'questions', 'common.sec': 's', 'common.pts': 'pts', 'common.xp': 'XP', 'common.level': 'Lvl', 'common.back': 'Back', 'common.empty': 'Nothing here yet', 'common.close': 'Close', 'app.install': 'Install the app', 'app.ios1': 'Tap the Share button in Safari', 'app.ios2': 'Then choose “Add to Home Screen”', 'app.update': 'A new version of MARAP is ready.', 'app.reload': 'Update', 'app.offline': 'MARAP now works offline. Play anywhere.', 'common.saved': 'Saved',
    'games.title': 'All games', 'games.sub': 'Pick a mode, pick a level, beat the clock.', 'games.count': '{n} games',
    'diff.easy': 'Easy', 'diff.medium': 'Medium', 'diff.hard': 'Hard', 'diff.mixed': 'Mixed', 'diff.pick': 'Difficulty',
    'type.guess-rapper': 'Profiles', 'type.guess-song': 'Releases', 'type.complete-lyrics': 'Bars', 'type.clues': 'Clues', 'type.quiz': 'Culture',
    'play.ready': 'Ready?', 'play.rules': '{n} questions · {s}s each · speed and streaks boost your score', 'play.start': 'Start', 'play.q': 'Question {i}/{n}', 'play.score': 'Score', 'play.streak': 'Streak', 'play.timeUp': 'Time’s up!', 'play.correct': 'Correct!', 'play.wrong': 'Missed', 'play.quit': 'Quit', 'play.clue': 'Clue {i}', 'play.guestNote': 'You’re playing as a guest. Your score won’t be saved.', 'play.dailyDone': 'Already played today', 'play.challenge': 'Challenge', 'play.target': 'Target: {n} pts', 'play.bonus': '+{n} XP bonus', 'play.daily': 'Daily rap', 'play.loadingQ': 'Shuffling the questions…',
    'result.title': 'Round over', 'result.perfect': 'Perfect round!', 'result.great': 'Big performance', 'result.ok': 'Not bad', 'result.low': 'Keep grinding',
    'result.score': 'Score', 'result.correct': 'Correct', 'result.streak': 'Best streak', 'result.xp': 'XP earned', 'result.levelUp': 'Level up! You’re now level {n}', 'result.unlocked': 'Achievement unlocked', 'result.again': 'Play again', 'result.other': 'Other games', 'result.review': 'Review', 'result.challengeMet': 'Challenge completed! Bonus XP added.', 'result.challengeMissed': 'Target missed. Try again before it ends.', 'result.saveCta': 'Create an account to save this score', 'result.share': 'Share', 'result.copied': 'Copied!',
    'artists.title': 'Artists', 'artists.sub': 'The scene, city by city.', 'artists.search': 'Search an artist, a city, a style…', 'artists.city': 'City', 'artists.style': 'Style', 'artists.era': 'Era', 'artists.none': 'No artist matches these filters.', 'artists.tracks': 'Notable releases', 'artists.noTracks': 'No releases listed yet.', 'artists.related': 'Same vibe', 'artists.bio': 'Bio', 'artists.photo': 'Photo', 'artists.playAbout': 'Test yourself on this artist',
    'era.pioneer': 'Pioneers', 'era.golden': '2000s–2010s', 'era.new-wave': 'New wave',
    'board.title': 'Rap IQ leaderboard', 'board.sub': 'Climb with every correct answer.', 'board.all': 'All time', 'board.week': 'This week', 'board.player': 'Player', 'board.empty': 'No games played this week yet. Be the first!', 'board.you': 'You', 'board.emptyAll': 'The throne is empty', 'board.emptyAllSub': 'No one has played yet. Win a round and take the #1 spot.',
    'community.title': 'The block', 'community.sub': 'Shout-outs, flexes and requests. Keep it respectful.', 'community.placeholder': 'Say something to the block…', 'community.post': 'Post', 'community.loginToPost': 'Log in to post', 'community.report': 'Report', 'community.reported': 'Reported', 'community.delete': 'Delete', 'community.more': 'Load more', 'community.empty': 'Be the first to post.',
    'auth.login': 'Log in', 'auth.register': 'Create account', 'auth.email': 'Email', 'auth.emailOrUser': 'Email or username', 'auth.password': 'Password', 'auth.username': 'Username', 'auth.city': 'City (optional)', 'auth.noAccount': 'No account yet?', 'auth.haveAccount': 'Already have an account?', 'auth.welcome': 'Welcome back', 'auth.join': 'Join the cypher', 'auth.pwHint': '8+ characters with a letter and a number',
    'profile.stats': 'Stats', 'profile.games': 'Games', 'profile.accuracy': 'Accuracy', 'profile.bestStreak': 'Best streak', 'profile.perfect': 'Perfect rounds', 'profile.daily': 'Daily streak', 'profile.rank': 'Global rank', 'profile.achievements': 'Achievements', 'profile.history': 'Game history', 'profile.noHistory': 'No games yet.', 'profile.joined': 'Joined {date}', 'profile.edit': 'Edit profile', 'profile.toNext': '{n} XP to level {l}', 'profile.fav': 'Favorite artist',
    'settings.title': 'Settings', 'settings.profile': 'Profile', 'settings.bio': 'Bio', 'settings.color': 'Avatar color', 'settings.password': 'Change password', 'settings.current': 'Current password', 'settings.new': 'New password', 'settings.language': 'Language', 'settings.none': 'None',
    'rank.rookie': 'Rookie', 'rank.underground': 'Underground', 'rank.street-poet': 'Street poet', 'rank.headliner': 'Headliner', 'rank.legend': 'Legend', 'rank.goat': 'GOAT',
    'ach.first-blood': 'First blood', 'ach.first-blood.d': 'Finish your first game', 'ach.perfect-round': 'Flawless', 'ach.perfect-round.d': 'Get every answer right', 'ach.on-fire': 'On fire', 'ach.on-fire.d': '10 correct answers in a row', 'ach.speedster': 'Fast flow', 'ach.speedster.d': '20 correct answers under 3 seconds', 'ach.marathon': 'Marathon', 'ach.marathon.d': 'Play 25 games', 'ach.encyclopedia': 'Encyclopedia', 'ach.encyclopedia.d': '250 correct answers', 'ach.xp-1000': 'Rising', 'ach.xp-1000.d': 'Reach 1,000 XP', 'ach.xp-5000': 'Crowned', 'ach.xp-5000.d': 'Reach 5,000 XP', 'ach.daily-3': 'Regular', 'ach.daily-3.d': '3-day daily streak', 'ach.daily-7': 'Every day', 'ach.daily-7.d': '7-day daily streak', 'ach.challenger': 'Challenger', 'ach.challenger.d': 'Play a challenge',
    'footer.tag': 'The games of Moroccan rap. Made in Morocco 🇲🇦', 'footer.photos': 'Artist photos: Wikimedia Commons (CC BY / CC BY-SA). Credits on each artist page.', 'footer.play': 'Play', 'footer.explore': 'Explore', 'footer.follow': 'Follow', 'footer.rights': 'Fan-made platform. Artist names belong to their owners; lyrics in games are original.', 'footer.disclaimer': 'Artist info is a curated sample. Spot a mistake? Tell us in the community.',
    'notFound.title': 'Off-beat', 'notFound.sub': 'This page doesn’t exist.', 'notFound.home': 'Back home',
    'challenge.ends': 'Ends {when}', 'challenge.starts': 'Starts {when}', 'challenge.accept': 'Accept',
    'time.d': '{n}d', 'time.h': '{n}h', 'time.m': '{n}m', 'time.ago': '{t} ago', 'time.now': 'just now',
  },
  fr: {
    'nav.games': 'Jeux', 'nav.daily': 'Quotidien', 'nav.artists': 'Artistes', 'nav.leaderboard': 'Classement', 'nav.community': 'Communauté',
    'nav.login': 'Connexion', 'nav.register': 'S’inscrire', 'nav.profile': 'Mon profil', 'nav.settings': 'Paramètres', 'nav.admin': 'Admin', 'nav.logout': 'Déconnexion', 'nav.menu': 'Menu',
    'hero.kicker': 'Jeux MARAP · {games} jeux · {questions} questions',
    'hero.play': 'Joue', 'hero.sub': 'Rappeurs, rimes, indices et culture du rap marocain, transformés en jeux. Un nouveau défi chaque jour.',
    'hero.cta': 'Jouer', 'hero.surprise': 'Surprends-moi', 'hero.iq': 'Ton Rap IQ', 'hero.next': 'prochain à {xp}', 'hero.streak': 'Série de {n} jours', 'hero.seeBoard': 'Voir le classement Rap IQ', 'hero.seeProfile': 'Voir mon profil et mes succès', 'settings.username': 'Nom de joueur', 'settings.reset': 'Remettre ma progression à zéro', 'settings.resetSub': 'Ton XP, tes succès et ton historique sont gardés sur cet appareil uniquement. La remise à zéro les efface pour de bon.', 'settings.resetConfirm': 'Effacer toute ta progression sur cet appareil ?', 'settings.resetDone': 'Progression remise à zéro', 'hero.guest': 'Mode invité : inscris-toi pour garder ton Rap IQ',
    'ticker': ['Joue', '{games} jeux', 'Nouveau chaque jour', 'Rap IQ', 'Quotidien', 'Rimes en darija', 'Classement'],
    'home.top': 'Top jeux', 'home.mustPlays': '{n} incontournables', 'home.today': 'Aujourd’hui', 'home.daily.title': 'Rap du jour · {date}', 'home.daily.desc': 'Les mêmes cinq questions pour tout le monde. Une seule chance par jour.',
    'home.daily.done': 'Fait pour aujourd’hui : {score} pts ({correct}/{total}). Reviens demain.', 'home.challenges': 'Défis en cours', 'home.challenges.sub': 'Atteins le score cible et rafle l’XP bonus.',
    'home.artists': 'La scène', 'home.artists.sub': 'Les noms qui ont façonné le rap marocain', 'home.board': 'Classement Rap IQ', 'home.board.sub': 'Les meilleurs joueurs du moment',
    'home.community': 'Le quartier', 'home.community.sub': 'Ce que disent les joueurs', 'home.cantChoose': 'Tu hésites ?', 'home.pick': 'Choisis un jeu pour moi', 'home.stats.players': 'joueurs', 'home.stats.played': 'parties jouées', 'home.stats.questions': 'questions', 'home.stats.artists': 'artistes',
    'common.play': 'Jouer', 'common.playNow': 'Jouer', 'common.seeAll': 'Tout voir', 'common.loading': 'Chargement…', 'common.retry': 'Réessayer', 'common.error': 'Une erreur est survenue', 'common.save': 'Enregistrer', 'common.cancel': 'Annuler', 'common.delete': 'Supprimer', 'common.edit': 'Modifier', 'common.create': 'Créer', 'common.search': 'Rechercher', 'common.all': 'Tous', 'common.questions': 'questions', 'common.sec': 's', 'common.pts': 'pts', 'common.xp': 'XP', 'common.level': 'Niv', 'common.back': 'Retour', 'common.empty': 'Rien pour l’instant', 'common.close': 'Fermer', 'app.install': 'Installer l’app', 'app.ios1': 'Touche le bouton Partager de Safari', 'app.ios2': 'Puis choisis « Sur l’écran d’accueil »', 'app.update': 'Une nouvelle version de MARAP est prête.', 'app.reload': 'Mettre à jour', 'app.offline': 'MARAP marche maintenant hors connexion. Joue partout.', 'common.saved': 'Enregistré',
    'games.title': 'Tous les jeux', 'games.sub': 'Choisis un mode, un niveau, et bats le chrono.', 'games.count': '{n} jeux',
    'diff.easy': 'Facile', 'diff.medium': 'Moyen', 'diff.hard': 'Difficile', 'diff.mixed': 'Mixte', 'diff.pick': 'Difficulté',
    'type.guess-rapper': 'Profils', 'type.guess-song': 'Sorties', 'type.complete-lyrics': 'Rimes', 'type.clues': 'Indices', 'type.quiz': 'Culture',
    'play.ready': 'Prêt ?', 'play.rules': '{n} questions · {s}s chacune · vitesse et séries boostent ton score', 'play.start': 'C’est parti', 'play.q': 'Question {i}/{n}', 'play.score': 'Score', 'play.streak': 'Série', 'play.timeUp': 'Temps écoulé !', 'play.correct': 'Bien joué !', 'play.wrong': 'Raté', 'play.quit': 'Quitter', 'play.clue': 'Indice {i}', 'play.guestNote': 'Tu joues en invité. Ton score ne sera pas enregistré.', 'play.dailyDone': 'Déjà joué aujourd’hui', 'play.challenge': 'Défi', 'play.target': 'Objectif : {n} pts', 'play.bonus': '+{n} XP bonus', 'play.daily': 'Rap du jour', 'play.loadingQ': 'On mélange les questions…',
    'result.title': 'Fin de la manche', 'result.perfect': 'Sans faute !', 'result.great': 'Grosse perf', 'result.ok': 'Pas mal', 'result.low': 'Continue de bosser',
    'result.score': 'Score', 'result.correct': 'Bonnes réponses', 'result.streak': 'Meilleure série', 'result.xp': 'XP gagnée', 'result.levelUp': 'Niveau supérieur ! Tu es niveau {n}', 'result.unlocked': 'Succès débloqué', 'result.again': 'Rejouer', 'result.other': 'Autres jeux', 'result.review': 'Récap', 'result.challengeMet': 'Défi réussi ! XP bonus ajoutée.', 'result.challengeMissed': 'Objectif manqué. Retente avant la fin.', 'result.saveCta': 'Crée un compte pour garder ce score', 'result.share': 'Partager', 'result.copied': 'Copié !',
    'artists.title': 'Artistes', 'artists.sub': 'La scène, ville par ville.', 'artists.search': 'Cherche un artiste, une ville, un style…', 'artists.city': 'Ville', 'artists.style': 'Style', 'artists.era': 'Époque', 'artists.none': 'Aucun artiste ne correspond.', 'artists.tracks': 'Sorties marquantes', 'artists.noTracks': 'Pas encore de sorties listées.', 'artists.related': 'Même vibe', 'artists.bio': 'Bio', 'artists.photo': 'Photo', 'artists.playAbout': 'Teste-toi sur cet artiste',
    'era.pioneer': 'Pionniers', 'era.golden': '2000–2010', 'era.new-wave': 'Nouvelle vague',
    'board.title': 'Classement Rap IQ', 'board.sub': 'Grimpe à chaque bonne réponse.', 'board.all': 'Général', 'board.week': 'Cette semaine', 'board.player': 'Joueur', 'board.empty': 'Aucune partie cette semaine. Sois le premier !', 'board.you': 'Toi', 'board.emptyAll': 'Le trône est vide', 'board.emptyAllSub': 'Personne n’a encore joué. Gagne une manche et prends la 1re place.',
    'community.title': 'Le quartier', 'community.sub': 'Dédicaces, flex et demandes. Reste respectueux.', 'community.placeholder': 'Dis un truc au quartier…', 'community.post': 'Publier', 'community.loginToPost': 'Connecte-toi pour publier', 'community.report': 'Signaler', 'community.reported': 'Signalé', 'community.delete': 'Supprimer', 'community.more': 'Voir plus', 'community.empty': 'Sois le premier à publier.',
    'auth.login': 'Connexion', 'auth.register': 'Créer un compte', 'auth.email': 'Email', 'auth.emailOrUser': 'Email ou pseudo', 'auth.password': 'Mot de passe', 'auth.username': 'Pseudo', 'auth.city': 'Ville (optionnel)', 'auth.noAccount': 'Pas encore de compte ?', 'auth.haveAccount': 'Déjà un compte ?', 'auth.welcome': 'Content de te revoir', 'auth.join': 'Rejoins le cypher', 'auth.pwHint': '8+ caractères avec une lettre et un chiffre',
    'profile.stats': 'Stats', 'profile.games': 'Parties', 'profile.accuracy': 'Précision', 'profile.bestStreak': 'Meilleure série', 'profile.perfect': 'Sans-faute', 'profile.daily': 'Série quotidienne', 'profile.rank': 'Rang mondial', 'profile.achievements': 'Succès', 'profile.history': 'Historique', 'profile.noHistory': 'Aucune partie.', 'profile.joined': 'Inscrit le {date}', 'profile.edit': 'Modifier le profil', 'profile.toNext': '{n} XP avant le niveau {l}', 'profile.fav': 'Artiste préféré',
    'settings.title': 'Paramètres', 'settings.profile': 'Profil', 'settings.bio': 'Bio', 'settings.color': 'Couleur d’avatar', 'settings.password': 'Changer le mot de passe', 'settings.current': 'Mot de passe actuel', 'settings.new': 'Nouveau mot de passe', 'settings.language': 'Langue', 'settings.none': 'Aucun',
    'rank.rookie': 'Débutant', 'rank.underground': 'Underground', 'rank.street-poet': 'Poète de rue', 'rank.headliner': 'Tête d’affiche', 'rank.legend': 'Légende', 'rank.goat': 'GOAT',
    'ach.first-blood': 'Premier sang', 'ach.first-blood.d': 'Termine ta première partie', 'ach.perfect-round': 'Sans faute', 'ach.perfect-round.d': 'Toutes les réponses justes', 'ach.on-fire': 'En feu', 'ach.on-fire.d': '10 bonnes réponses d’affilée', 'ach.speedster': 'Flow rapide', 'ach.speedster.d': '20 bonnes réponses en moins de 3 s', 'ach.marathon': 'Marathon', 'ach.marathon.d': 'Joue 25 parties', 'ach.encyclopedia': 'Encyclopédie', 'ach.encyclopedia.d': '250 bonnes réponses', 'ach.xp-1000': 'En montée', 'ach.xp-1000.d': 'Atteins 1 000 XP', 'ach.xp-5000': 'Couronné', 'ach.xp-5000.d': 'Atteins 5 000 XP', 'ach.daily-3': 'Régulier', 'ach.daily-3.d': 'Série quotidienne de 3 jours', 'ach.daily-7': 'Tous les jours', 'ach.daily-7.d': 'Série quotidienne de 7 jours', 'ach.challenger': 'Challenger', 'ach.challenger.d': 'Joue un défi',
    'footer.tag': 'Les jeux du rap marocain. Made in Morocco 🇲🇦', 'footer.photos': 'Photos d’artistes : Wikimedia Commons (CC BY / CC BY-SA). Crédits sur chaque fiche artiste.', 'footer.play': 'Jouer', 'footer.explore': 'Explorer', 'footer.follow': 'Suivre', 'footer.rights': 'Plateforme de fans. Les noms d’artistes appartiennent à leurs ayants droit ; les paroles des jeux sont originales.', 'footer.disclaimer': 'Les fiches artistes sont un échantillon. Une erreur ? Dis-le dans la communauté.',
    'notFound.title': 'Hors temps', 'notFound.sub': 'Cette page n’existe pas.', 'notFound.home': 'Retour à l’accueil',
    'challenge.ends': 'Fin dans {when}', 'challenge.starts': 'Début dans {when}', 'challenge.accept': 'Relever',
    'time.d': '{n} j', 'time.h': '{n} h', 'time.m': '{n} min', 'time.ago': 'il y a {t}', 'time.now': 'à l’instant',
  },
  dr: {
    'nav.games': 'اللعب', 'nav.daily': 'ديال اليوم', 'nav.artists': 'الفنانين', 'nav.leaderboard': 'الترتيب', 'nav.community': 'الجماعة',
    'nav.login': 'دخول', 'nav.register': 'تسجل', 'nav.profile': 'البروفايل ديالي', 'nav.settings': 'الإعدادات', 'nav.admin': 'الأدمين', 'nav.logout': 'خروج', 'nav.menu': 'المينو',
    'hero.kicker': 'لعب MARAP · {games} لعبات · {questions} سؤال',
    'hero.play': 'لعب', 'hero.sub': 'الرابورات، البارات، الكلوز والثقافة ديال الراب المغربي، ولاو لعب. تحدي جديد كل نهار.',
    'hero.cta': 'يالاه نلعبو', 'hero.surprise': 'فاجئني', 'hero.iq': 'الـ Rap IQ ديالك', 'hero.next': 'الجاي ف {xp}', 'hero.streak': '{n} أيام متتابعين', 'hero.seeBoard': 'شوف الترتيب ديال Rap IQ', 'hero.seeProfile': 'شوف البروفايل والإنجازات ديالي', 'settings.username': 'سمية اللاعب', 'settings.reset': 'رجّع التقدم ديالي للصفر', 'settings.resetSub': 'الـ XP والإنجازات والتاريخ ديالك محفوظين غير فهاد الجهاز. إلا رجعتيهم للصفر كيتمسحو نهائياً.', 'settings.resetConfirm': 'تمسح كاع التقدم ديالك فهاد الجهاز؟', 'settings.resetDone': 'التقدم رجع للصفر', 'hero.guest': 'كتلعب كضيف: تسجل باش تحفظ الـ Rap IQ ديالك',
    'ticker': ['لعب', '{games} لعبات', 'جديد كل نهار', 'Rap IQ', 'ديال اليوم', 'بارات بالدارجة', 'الترتيب'],
    'home.top': 'أحسن اللعب', 'home.mustPlays': '{n} خاصك تلعبهم', 'home.today': 'اليوم', 'home.daily.title': 'راب اليوم · {date}', 'home.daily.desc': 'نفس الخمسة ديال الأسئلة للجميع. فرصة وحدة فالنهار.',
    'home.daily.done': 'ساليتي ديال اليوم: {score} پوان ({correct}/{total}). رجع غدا.', 'home.challenges': 'التحديات دابا', 'home.challenges.sub': 'وصل للسكور المطلوب وداها XP بونوس.',
    'home.artists': 'السين', 'home.artists.sub': 'الأسماء اللي بناو الراب المغربي', 'home.board': 'ترتيب Rap IQ', 'home.board.sub': 'أحسن اللاعبين دابا',
    'home.community': 'الحومة', 'home.community.sub': 'شنو كيقولو اللاعبين', 'home.cantChoose': 'ما عرفتيش شنو تختار؟', 'home.pick': 'ختار ليا شي لعبة', 'home.stats.players': 'لاعب', 'home.stats.played': 'پارتية تلعبات', 'home.stats.questions': 'سؤال', 'home.stats.artists': 'فنان',
    'common.play': 'لعب', 'common.playNow': 'لعب دابا', 'common.seeAll': 'شوف كلشي', 'common.loading': 'كيتشارجا…', 'common.retry': 'عاود', 'common.error': 'وقع شي مشكل', 'common.save': 'سجل', 'common.cancel': 'لغي', 'common.delete': 'مسح', 'common.edit': 'بدل', 'common.create': 'زيد', 'common.search': 'قلب', 'common.all': 'كلشي', 'common.questions': 'سؤال', 'common.sec': 'ث', 'common.pts': 'پوان', 'common.xp': 'XP', 'common.level': 'مستوى', 'common.back': 'رجوع', 'common.empty': 'والو حتى لدابا', 'common.close': 'سد', 'app.install': 'تيليشارجي الأپليكاسيون', 'app.ios1': 'كليكي على بوطونة «Partager» ف Safari', 'app.ios2': 'من بعد ختار «Sur l’écran d’accueil»', 'app.update': 'كاينة نسخة جديدة ديال MARAP.', 'app.reload': 'حدّث', 'app.offline': 'MARAP دابا خدام بلا أنترنيت. لعب فين ما بغيتي.', 'common.saved': 'تسجل',
    'games.title': 'كاع اللعب', 'games.sub': 'ختار المود، ختار المستوى، وغلب الوقت.', 'games.count': '{n} لعبات',
    'diff.easy': 'ساهل', 'diff.medium': 'متوسط', 'diff.hard': 'صعيب', 'diff.mixed': 'مخلط', 'diff.pick': 'المستوى',
    'type.guess-rapper': 'بروفايلات', 'type.guess-song': 'إصدارات', 'type.complete-lyrics': 'بارات', 'type.clues': 'كلوز', 'type.quiz': 'ثقافة',
    'play.ready': 'واجد؟', 'play.rules': '{n} سؤال · {s} ثانية لكل واحد · السرعة والسلسلة كيزيدو فالسكور', 'play.start': 'يالاه', 'play.q': 'السؤال {i}/{n}', 'play.score': 'السكور', 'play.streak': 'السلسلة', 'play.timeUp': 'سالا الوقت!', 'play.correct': 'صحيح!', 'play.wrong': 'غالط', 'play.quit': 'خرج', 'play.clue': 'كلو {i}', 'play.guestNote': 'كتلعب كضيف. السكور ديالك ما غاديش يتسجل.', 'play.dailyDone': 'لعبتيها اليوم', 'play.challenge': 'تحدي', 'play.target': 'الهدف: {n} پوان', 'play.bonus': '+{n} XP بونوس', 'play.daily': 'راب اليوم', 'play.loadingQ': 'كنخلطو الأسئلة…',
    'result.title': 'سالات الجولة', 'result.perfect': 'بلا غلطة!', 'result.great': 'خدمة واعرة', 'result.ok': 'ماشي خايب', 'result.low': 'زيد تمرن',
    'result.score': 'السكور', 'result.correct': 'صحاح', 'result.streak': 'أحسن سلسلة', 'result.xp': 'XP اللي ربحتي', 'result.levelUp': 'طلعتي! دابا نتا فالمستوى {n}', 'result.unlocked': 'إنجاز جديد', 'result.again': 'عاود لعب', 'result.other': 'لعب أخرين', 'result.review': 'المراجعة', 'result.challengeMet': 'نجحتي فالتحدي! XP البونوس تزادت.', 'result.challengeMissed': 'ما وصلتيش للهدف. عاود قبل ما يسالي.', 'result.saveCta': 'دير كونط باش تحفظ هاد السكور', 'result.share': 'پارطاجي', 'result.copied': 'تكوبيا!',
    'artists.title': 'الفنانين', 'artists.sub': 'السين، مدينة بمدينة.', 'artists.search': 'قلب على فنان، مدينة، ستيل…', 'artists.city': 'المدينة', 'artists.style': 'الستيل', 'artists.era': 'الجيل', 'artists.none': 'حتى فنان ما جا مع هاد الفيلتر.', 'artists.tracks': 'إصدارات معروفة', 'artists.noTracks': 'ما كاين حتى إصدار مسجل دابا.', 'artists.related': 'نفس الفايب', 'artists.bio': 'البيو', 'artists.photo': 'الصورة', 'artists.playAbout': 'جرب راسك على هاد الفنان',
    'era.pioneer': 'الرواد', 'era.golden': '2000–2010', 'era.new-wave': 'الموجة الجديدة',
    'board.title': 'ترتيب Rap IQ', 'board.sub': 'طلع مع كل جواب صحيح.', 'board.all': 'ديما', 'board.week': 'هاد السيمانة', 'board.player': 'اللاعب', 'board.empty': 'حتى واحد ما لعب هاد السيمانة. كون نتا الأول!', 'board.you': 'نتا', 'board.emptyAll': 'العرش خاوي', 'board.emptyAllSub': 'حتى واحد ما لعب باقي. ربح جولة وخود البلاصة الأولى.',
    'community.title': 'الحومة', 'community.sub': 'سلامات، فليكس وطلبات. بالاحترام.', 'community.placeholder': 'قول شي حاجة للحومة…', 'community.post': 'نشر', 'community.loginToPost': 'دخل باش تنشر', 'community.report': 'بلغ', 'community.reported': 'تبلغ', 'community.delete': 'مسح', 'community.more': 'زيد شوف', 'community.empty': 'كون نتا الأول اللي ينشر.',
    'auth.login': 'دخول', 'auth.register': 'دير كونط', 'auth.email': 'الإيميل', 'auth.emailOrUser': 'الإيميل ولا السمية', 'auth.password': 'كلمة السر', 'auth.username': 'السمية', 'auth.city': 'المدينة (اختياري)', 'auth.noAccount': 'ما عندكش كونط؟', 'auth.haveAccount': 'عندك كونط؟', 'auth.welcome': 'مرحبا بيك من جديد', 'auth.join': 'دخل للسايفر', 'auth.pwHint': '8 حروف ولا كثر، فيها حرف ورقم',
    'profile.stats': 'الإحصائيات', 'profile.games': 'الپارتيات', 'profile.accuracy': 'الدقة', 'profile.bestStreak': 'أحسن سلسلة', 'profile.perfect': 'بلا غلطة', 'profile.daily': 'سلسلة اليوميات', 'profile.rank': 'الترتيب العام', 'profile.achievements': 'الإنجازات', 'profile.history': 'التاريخ ديال اللعب', 'profile.noHistory': 'حتى پارتية.', 'profile.joined': 'تسجل ف {date}', 'profile.edit': 'بدل البروفايل', 'profile.toNext': 'باقي {n} XP للمستوى {l}', 'profile.fav': 'الفنان المفضل',
    'settings.title': 'الإعدادات', 'settings.profile': 'البروفايل', 'settings.bio': 'البيو', 'settings.color': 'اللون ديال الأفاتار', 'settings.password': 'بدل كلمة السر', 'settings.current': 'كلمة السر دابا', 'settings.new': 'كلمة السر الجديدة', 'settings.language': 'اللغة', 'settings.none': 'والو',
    'rank.rookie': 'مبتدئ', 'rank.underground': 'أندرگراوند', 'rank.street-poet': 'شاعر الزنقة', 'rank.headliner': 'هيدلاينر', 'rank.legend': 'أسطورة', 'rank.goat': 'GOAT',
    'ach.first-blood': 'البداية', 'ach.first-blood.d': 'سالي أول پارتية', 'ach.perfect-round': 'بلا غلطة', 'ach.perfect-round.d': 'جاوب صحيح على كلشي', 'ach.on-fire': 'شاعل', 'ach.on-fire.d': '10 أجوبة صحاح متتابعين', 'ach.speedster': 'فلو سريع', 'ach.speedster.d': '20 جواب صحيح فأقل من 3 ثواني', 'ach.marathon': 'ماراطون', 'ach.marathon.d': 'لعب 25 پارتية', 'ach.encyclopedia': 'موسوعة', 'ach.encyclopedia.d': '250 جواب صحيح', 'ach.xp-1000': 'طالع', 'ach.xp-1000.d': 'وصل ل 1000 XP', 'ach.xp-5000': 'متوج', 'ach.xp-5000.d': 'وصل ل 5000 XP', 'ach.daily-3': 'ديما حاضر', 'ach.daily-3.d': '3 أيام متتابعين', 'ach.daily-7': 'كل نهار', 'ach.daily-7.d': '7 أيام متتابعين', 'ach.challenger': 'تحدي', 'ach.challenger.d': 'لعب شي تحدي',
    'footer.tag': 'اللعب ديال الراب المغربي. صنع فالمغرب 🇲🇦', 'footer.photos': 'تصاور الفنانين: Wikimedia Commons (CC BY / CC BY-SA). الكريدي فكل صفحة ديال فنان.', 'footer.play': 'لعب', 'footer.explore': 'اكتشف', 'footer.follow': 'تبعنا', 'footer.rights': 'منصة ديال الفانز. أسماء الفنانين ديال مولاها؛ الكلمات فاللعب أصلية.', 'footer.disclaimer': 'المعلومات على الفنانين عينة مختارة. شفتي شي غلط؟ قولها فالجماعة.',
    'notFound.title': 'خارج الإيقاع', 'notFound.sub': 'هاد الصفحة ما كايناش.', 'notFound.home': 'رجع للرئيسية',
    'challenge.ends': 'كيسالي من هنا {when}', 'challenge.starts': 'كيبدا من هنا {when}', 'challenge.accept': 'قبل التحدي',
    'time.d': '{n} يوم', 'time.h': '{n} ساعة', 'time.m': '{n} دقيقة', 'time.ago': 'هادي {t}', 'time.now': 'دابا',
  },
};

export const LANGS = [
  { code: 'dr', label: 'الدارجة', short: 'دارجة' },
  { code: 'fr', label: 'Français', short: 'FR' },
  { code: 'en', label: 'English', short: 'EN' },
];

const I18nCtx = createContext(null);
const fill = (s, vars) => (vars ? s.replace(/\{(\w+)\}/g, (_, k) => (vars[k] ?? `{${k}}`)) : s);

export function I18nProvider({ children }) {
  const [lang, setLang] = useState(() => localStorage.getItem('marap_lang') || (navigator.language?.startsWith('fr') ? 'fr' : navigator.language?.startsWith('ar') ? 'dr' : 'fr'));
  useEffect(() => {
    localStorage.setItem('marap_lang', lang);
    document.documentElement.lang = lang === 'dr' ? 'ar-MA' : lang;
    document.documentElement.dir = lang === 'dr' ? 'rtl' : 'ltr';
  }, [lang]);

  const t = useCallback((key, vars) => {
    const v = dict[lang][key] ?? dict.en[key] ?? key;
    return Array.isArray(v) ? v.map((s) => fill(s, vars)) : fill(v, vars);
  }, [lang]);
  /** Localized DB text {en, fr, dr} with English fallback. */
  const tx = useCallback((obj) => (obj ? (typeof obj === 'string' ? obj : obj[lang] || obj.en || '') : ''), [lang]);
  const ago = useCallback((date) => {
    const s = (Date.now() - new Date(date).getTime()) / 1000;
    if (s < 60) return t('time.now');
    const v = s < 3600 ? t('time.m', { n: Math.floor(s / 60) }) : s < 86400 ? t('time.h', { n: Math.floor(s / 3600) }) : t('time.d', { n: Math.floor(s / 86400) });
    return t('time.ago', { t: v });
  }, [t]);
  const until = useCallback((date) => {
    const s = Math.max(0, (new Date(date).getTime() - Date.now()) / 1000);
    return s < 3600 ? t('time.m', { n: Math.max(1, Math.floor(s / 60)) }) : s < 86400 ? t('time.h', { n: Math.floor(s / 3600) }) : t('time.d', { n: Math.floor(s / 86400) });
  }, [t]);
  const fmt = useCallback((n) => new Intl.NumberFormat(lang === 'dr' ? 'fr-MA' : lang).format(n ?? 0), [lang]);
  const fmtDate = useCallback((d, opts = { day: 'numeric', month: 'long', year: 'numeric' }) => new Intl.DateTimeFormat(lang === 'dr' ? 'ar-MA' : lang, opts).format(new Date(d)), [lang]);

  const srv = useCallback((m) => (m && lang !== 'en' && SERVER[m]?.[lang]) || m, [lang]);
  const value = useMemo(() => ({ lang, setLang, t, tx, ago, until, fmt, fmtDate, srv, rtl: lang === 'dr' }), [lang, t, tx, ago, until, fmt, fmtDate, srv]);
  return <I18nCtx.Provider value={value}>{children}</I18nCtx.Provider>;
}


// Server messages are in English; show them in the reader's language.
const SERVER = {
  'Validation failed': { fr: 'Vérifie les champs en rouge', dr: 'شوف الخانات لي بالحمر' },
  'Required': { fr: 'Obligatoire', dr: 'ضروري' },
  'Too short': { fr: 'Trop court', dr: 'قصير بزاف' },
  'At least 3 characters': { fr: 'Au moins 3 caractères', dr: 'على الأقل 3 حروف' },
  'At least 8 characters': { fr: 'Au moins 8 caractères', dr: 'على الأقل 8 حروف' },
  'At most 24 characters': { fr: '24 caractères maximum', dr: 'ماشي كثر من 24 حرف' },
  'Max 280 characters': { fr: '280 caractères maximum', dr: 'ماشي كثر من 280 حرف' },
  'Must contain a letter': { fr: 'Doit contenir une lettre', dr: 'خاصو يكون فيه حرف' },
  'Must contain a number': { fr: 'Doit contenir un chiffre', dr: 'خاصو يكون فيه رقم' },
  'Letters, numbers, _ . - only': { fr: 'Lettres, chiffres, _ . - uniquement', dr: 'غير حروف، أرقام و _ . -' },
  'Invalid email': { fr: 'Email invalide', dr: 'الإيميل ماشي صحيح' },
  'Already taken': { fr: 'Déjà pris', dr: 'مخدود من قبل' },
  'This email is already taken': { fr: 'Cet email est déjà utilisé', dr: 'هاد الإيميل مستعمل' },
  'This username is already taken': { fr: 'Ce pseudo est déjà pris', dr: 'هاد السمية مخدودة' },
  'Wrong email or password': { fr: 'Email ou mot de passe incorrect', dr: 'الإيميل ولا كلمة السر غالطين' },
  'This account has been suspended': { fr: 'Ce compte est suspendu', dr: 'هاد الحساب موقوف' },
  'Current password is incorrect': { fr: 'Mot de passe actuel incorrect', dr: 'كلمة السر الحالية غالطة' },
  'Slow down, max 3 posts per minute': { fr: 'Doucement : 3 posts max par minute', dr: 'بشوية: 3 بوستات فالدقيقة' },
  'You can only delete your own posts': { fr: 'Tu ne peux supprimer que tes posts', dr: 'تقدر تمسح غير البوستات ديالك' },
  'Network error': { fr: 'Problème de connexion', dr: 'مشكل فالكونيكسيون' },
};
export const useI18n = () => useContext(I18nCtx);
