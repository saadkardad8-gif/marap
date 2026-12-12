// Privacy policy and data-deletion instructions. Public pages (no sign-in), also the URLs to give to
// Facebook / Apple / Google when they ask for a privacy-policy link and a data-deletion link.
// Keep the text in step with what the site really stores (see firestore.rules and lib/firebase.js).
import { Link } from 'react-router-dom';
import { ShieldCheck, Trash2 } from 'lucide-react';
import { useI18n } from '../lib/i18n.jsx';
import { useDocumentMeta } from '../lib/hooks.js';

const UPDATED = '2026-12-12';
const ISSUES = 'https://github.com/saadkardad8-gif/marap/issues';

const TEXT = {
  fr: {
    updated: 'Dernière mise à jour',
    privacy: {
      title: 'Politique de confidentialité',
      intro: "Bladi Bars est un jeu gratuit autour du rap marocain. Cette page explique, simplement, ce que le site garde sur toi, pourquoi, et comment tout effacer.",
      sections: [
        { h: 'Sans compte', ps: ["Tu peux jouer sans créer de compte. Ta progression, ta langue et tes préférences restent alors **uniquement dans ton navigateur** (stockage local). Rien n'est envoyé à un serveur de Bladi Bars."] },
        { h: 'Avec un compte', ps: ['Tu peux te connecter avec Google, Apple, Facebook, ou un identifiant et un mot de passe. La connexion et la sauvegarde sont assurées par Firebase (Google). Voici ce qui est enregistré :'], ul: [
          "**Compte de connexion** : un identifiant technique, le mode de connexion, ton nom et ta photo si ton fournisseur (Google, Apple, Facebook) les transmet, et ton e-mail. Pour un compte par identifiant, l'e-mail est une adresse technique de la forme pseudo@players.marap.app : tu ne donnes aucun vrai e-mail.",
          "**Mot de passe** : Bladi Bars ne le voit jamais. Il est stocké chiffré par Firebase.",
          "**Sauvegarde de ta progression** : XP, statistiques, succès, résultats récents, ville, bio, artiste préféré, couleur d'avatar et photo de profil. Visible par toi seul.",
          "**Classement mondial** (public) : ton pseudo, ta ville, ta bio, ton XP, ton XP de la semaine, ton artiste préféré, ta couleur d'avatar, et ta photo seulement si c'est celle de ton compte Google. Jamais ton e-mail. Les photos que tu importes restent privées.",
          "**Historique de connexions** : les 10 dernières (navigateur et système, mode de connexion, date). Visible par toi seul, pour que tu repères une connexion inconnue.",
        ] },
        { h: 'Sécurité', ps: ["Les règles de la base de données n'autorisent chaque joueur qu'à lire et modifier ses propres données. Pour vérifier que les requêtes viennent bien de ce site, Bladi Bars utilise Firebase App Check avec reCAPTCHA de Google : Google peut alors traiter des informations techniques sur ton appareil, selon sa propre politique. Tu peux fermer toutes tes sessions d'un clic (Paramètres, « Se déconnecter de partout »)."] },
        { h: 'Services tiers', ps: ['Le site fait appel à des services extérieurs, qui reçoivent au minimum ton adresse IP quand ils sont chargés :'], ul: [
          'Firebase et reCAPTCHA (Google) : connexion, base de données, protection contre les abus.',
          'Google Fonts : les polices du site.',
          "Deezer : les extraits audio de 15 secondes et les pochettes utilisés dans les jeux.",
          'Spotify : le lecteur intégré des fiches artistes. Spotify peut déposer ses propres cookies lorsque le lecteur s’affiche.',
          'GitHub Pages : l’hébergement du site.',
        ] },
        { h: 'Ce que Bladi Bars ne fait pas', ps: ['Pas de publicité, pas de revente de données, pas de profilage, pas d’outil de statistiques de visites.'] },
        { h: 'Durée de conservation', ps: ['Tes données sont gardées tant que ton compte existe. Quand tu le supprimes, elles sont effacées immédiatement (voir la page « Suppression des données »).'] },
        { h: 'Tes droits', ps: ['Tu peux à tout moment, depuis Paramètres : voir tes données, les **télécharger** (fichier JSON), corriger ton profil, retirer ta photo, fermer tes sessions et **supprimer ton compte**.'] },
        { h: 'Enfants', ps: ["Le service n'est pas destiné aux enfants de moins de 13 ans."] },
        { h: 'Contact et modifications', ps: [`Pour une question, ouvre une demande sur la page GitHub du projet (${ISSUES}) sans y écrire d’information personnelle. Si cette politique change, la date de mise à jour ci-dessus change aussi.`] },
      ],
    },
    deletion: {
      title: 'Suppression des données',
      intro: 'Tu peux supprimer ton compte Bladi Bars et toutes les données liées, toi-même et tout de suite. Aucune demande à envoyer.',
      sections: [
        { h: 'Supprimer ton compte', ol: [
          'Connecte-toi sur Bladi Bars.',
          'Ouvre **Paramètres**, puis le panneau **Compte et sécurité**.',
          'Descends jusqu’à la zone rouge **Supprimer mon compte**.',
          'Tape ton nom de joueur pour confirmer, puis confirme ton identité (fenêtre Google, Apple ou Facebook, ou ton mot de passe).',
        ] },
        { h: 'Ce qui est effacé', ul: [
          'Ton compte de connexion.',
          'Ta sauvegarde de progression dans le cloud.',
          'Ta carte du classement mondial.',
          'Ton historique de connexions.',
          'La copie de ta progression gardée dans ce navigateur.',
        ], ps: ['L’effacement est immédiat et ne peut pas être annulé.'] },
        { h: 'Si tu t’es connecté avec Facebook ou Apple', ps: ["Supprimer ton compte Bladi Bars efface les données chez Bladi Bars. Pour retirer en plus l'autorisation côté fournisseur : sur Facebook, Paramètres, puis Applications et sites web, puis retire Bladi Bars. Sur Apple, Réglages, ton nom, Connexion et sécurité, « Se connecter avec Apple », puis Bladi Bars."] },
        { h: 'Tu ne peux plus te connecter ?', ps: [`Ouvre une demande sur ${ISSUES} en indiquant seulement ton pseudo public du classement, sans autre information personnelle. On te dira comment prouver que le compte est le tien avant de le supprimer.`] },
      ],
      cta: 'Aller aux Paramètres',
      ctaLogin: 'Se connecter',
      other: 'Politique de confidentialité',
    },
  },
  en: {
    updated: 'Last updated',
    privacy: {
      title: 'Privacy policy',
      intro: 'Bladi Bars is a free game about Moroccan rap. This page explains, plainly, what the site keeps about you, why, and how to erase it all.',
      sections: [
        { h: 'Without an account', ps: ['You can play without an account. Your progress, language and preferences then stay **only in your browser** (local storage). Nothing is sent to a Bladi Bars server.'] },
        { h: 'With an account', ps: ['You can sign in with Google, Apple, Facebook, or a username and password. Sign-in and saving are handled by Firebase (Google). This is what is stored:'], ul: [
          '**Sign-in account**: a technical ID, the sign-in method, your name and photo if your provider (Google, Apple, Facebook) shares them, and your e-mail. For a username account the e-mail is a technical address like name@players.marap.app, so you never give a real e-mail.',
          '**Password**: Bladi Bars never sees it. Firebase stores it encrypted.',
          '**Saved progress**: XP, stats, achievements, recent results, city, bio, favourite artist, avatar colour and profile photo. Visible to you only.',
          '**World leaderboard** (public): your username, city, bio, XP, weekly XP, favourite artist, avatar colour, and your photo only if it is your Google account picture. Never your e-mail. Photos you upload stay private.',
          '**Sign-in history**: the last 10 (browser and system, sign-in method, date). Visible to you only, so you can spot a sign-in you do not recognise.',
        ] },
        { h: 'Security', ps: ['The database rules let each player read and change only their own data. To check that requests really come from this site, Bladi Bars uses Firebase App Check with Google reCAPTCHA: Google may then process technical information about your device under its own policy. You can end every session in one click (Settings, "Sign out everywhere").'] },
        { h: 'Third-party services', ps: ['The site uses outside services, which receive at least your IP address when they load:'], ul: [
          'Firebase and reCAPTCHA (Google): sign-in, database, abuse protection.',
          'Google Fonts: the site fonts.',
          'Deezer: the 15-second audio previews and covers used in the games.',
          'Spotify: the embedded player on artist pages. Spotify may set its own cookies when the player appears.',
          'GitHub Pages: site hosting.',
        ] },
        { h: 'What Bladi Bars does not do', ps: ['No ads, no selling of data, no profiling, no visit-statistics tool.'] },
        { h: 'How long data is kept', ps: ['Your data is kept as long as your account exists. When you delete it, the data is erased immediately (see the "Data deletion" page).'] },
        { h: 'Your rights', ps: ['At any time, from Settings, you can see your data, **download** it (JSON file), edit your profile, remove your photo, end your sessions and **delete your account**.'] },
        { h: 'Children', ps: ['The service is not meant for children under 13.'] },
        { h: 'Contact and changes', ps: [`For a question, open an issue on the project's GitHub page (${ISSUES}) without writing any personal information in it. If this policy changes, the date above changes too.`] },
      ],
    },
    deletion: {
      title: 'Data deletion',
      intro: 'You can delete your Bladi Bars account and all linked data yourself, right now. There is no request to send.',
      sections: [
        { h: 'Delete your account', ol: [
          'Sign in to Bladi Bars.',
          'Open **Settings**, then the **Account and security** panel.',
          'Scroll down to the red **Delete my account** area.',
          'Type your player name to confirm, then confirm your identity (Google, Apple or Facebook window, or your password).',
        ] },
        { h: 'What is erased', ul: [
          'Your sign-in account.',
          'Your progress saved in the cloud.',
          'Your world leaderboard card.',
          'Your sign-in history.',
          'The copy of your progress kept in this browser.',
        ], ps: ['Erasure is immediate and cannot be undone.'] },
        { h: 'If you signed in with Facebook or Apple', ps: ['Deleting your Bladi Bars account erases the data held by Bladi Bars. To also remove the permission on the provider side: on Facebook, Settings, then Apps and Websites, then remove Bladi Bars. On Apple, Settings, your name, Sign-In & Security, "Sign in with Apple", then Bladi Bars.'] },
        { h: 'Cannot sign in any more?', ps: [`Open an issue at ${ISSUES} giving only your public leaderboard name, with no other personal information. You will be told how to prove the account is yours before it is deleted.`] },
      ],
      cta: 'Go to Settings',
      ctaLogin: 'Sign in',
      other: 'Privacy policy',
    },
  },
  dr: {
    updated: 'آخر تحديث',
    privacy: {
      title: 'سياسة الخصوصية',
      intro: 'Bladi Bars لعبة مجانية على الراب المغربي. هاد الصفحة كتشرح بوضوح شنو كيحتافظ الموقع عليك، علاش، وكيفاش تمسح كلشي.',
      sections: [
        { h: 'بلا حساب', ps: ['تقدر تلعب بلا حساب. التقدم والغة والاختيارات ديالك كيبقاو **غير فالمتصفح ديالك**. ما كيتصيفط والو لسيرفر ديال Bladi Bars.'] },
        { h: 'مع حساب', ps: ['تقدر تدخل بـ Google، Apple، Facebook، ولا باسم مستخدم وكلمة سر. الدخول والحفظ كيدوزو عبر Firebase (Google). هادشي لي كيتسجل:'], ul: [
          '**حساب الدخول**: معرّف تقني، طريقة الدخول، السمية والتصويرة إلا عطاهوم المزود، والإيميل. فحساب اسم المستخدم الإيميل عنوان تقني بحال name@players.marap.app، يعني ما كتعطي حتى إيميل حقيقي.',
          '**كلمة السر**: Bladi Bars عمرها كتشوفها. Firebase كيخزنها مشفرة.',
          '**حفظ التقدم**: XP، الإحصائيات، الإنجازات، النتائج الأخيرة، المدينة، النبذة، الفنان المفضل، لون الأفاتار وتصويرة البروفايل. كتبان ليك نتا بوحدك.',
          '**الترتيب العالمي** (عمومي): اسم المستخدم، المدينة، النبذة، XP، XP د السيمانة، الفنان المفضل، لون الأفاتار، والتصويرة غير إلا كانت د حساب Google. عمر الإيميل. التصاور لي كتحمل كيبقاو خاصين.',
          '**تاريخ الدخول**: آخر 10 مرات (المتصفح والنظام، الطريقة، التاريخ). كتبان ليك نتا بوحدك باش تعرف إلا دخل شي واحد ما كتعرفوش.',
        ] },
        { h: 'الأمان', ps: ['قواعد قاعدة البيانات كتخلي كل لاعب يقرا ويبدل غير المعطيات ديالو. باش نتأكدو بلي الطلبات جايين من هاد الموقع، Bladi Bars كتستعمل Firebase App Check مع reCAPTCHA د Google: Google ممكن تعالج معلومات تقنية على الجهاز ديالك حسب سياستها. تقدر تسد كاع الجلسات بنقرة وحدة (الإعدادات، «خرج من كل بلاصة»).'] },
        { h: 'خدمات خارجية', ps: ['الموقع كيستعمل خدمات خارجية، كتتوصل على الأقل بعنوان IP ديالك ملي كتحمل:'], ul: [
          'Firebase وreCAPTCHA (Google): الدخول، قاعدة البيانات، الحماية.',
          'Google Fonts: الخطوط.',
          'Deezer: مقاطع الصوت د 15 ثانية والأغلفة فالألعاب.',
          'Spotify: المشغل المدمج فصفحات الفنانين. Spotify ممكن تحط الكوكيز ديالها ملي كيبان المشغل.',
          'GitHub Pages: استضافة الموقع.',
        ] },
        { h: 'شنو ما كنديروش', ps: ['ما كاينش الإشهار، ما كنبيعو المعطيات، ما كنديرو تحليل ديال السلوك، وما كاينش أداة إحصائيات الزيارات.'] },
        { h: 'شحال كنحتافظو', ps: ['المعطيات ديالك كتبقى ما دام الحساب كاين. ملي كتمسحو، كتمسح فالحين (شوف صفحة «حذف المعطيات»).'] },
        { h: 'حقوقك', ps: ['فأي وقت، من الإعدادات، تقدر تشوف المعطيات ديالك، **تنزلها** (ملف JSON)، تبدل البروفايل، تحيد التصويرة، تسد الجلسات و**تمسح الحساب**.'] },
        { h: 'الأطفال', ps: ['الخدمة ماشي موجهة للأطفال لي عندهم أقل من 13 عام.'] },
        { h: 'التواصل والتعديلات', ps: [`إلا بغيتي تسول، فتح طلب فصفحة GitHub د المشروع (${ISSUES}) بلا ما تكتب فيه معلومات شخصية. إلا تبدلات هاد السياسة، التاريخ لفوق كيتبدل.`] },
      ],
    },
    deletion: {
      title: 'حذف المعطيات',
      intro: 'تقدر تمسح الحساب ديالك فـ Bladi Bars وكل المعطيات المرتبطة بيه بنفسك، دابا. ما خاصك تصيفط حتى طلب.',
      sections: [
        { h: 'مسح الحساب', ol: [
          'دخل لـ Bladi Bars.',
          'حل **الإعدادات**، ومن بعد لوحة **الحساب والأمان**.',
          'هبط حتى لمنطقة الحمرا **مسح الحساب ديالي**.',
          'كتب اسم اللاعب ديالك باش تأكد، ومن بعد أكد هويتك (نافذة Google ولا Apple ولا Facebook، ولا كلمة السر).',
        ] },
        { h: 'شنو كيتمسح', ul: [
          'حساب الدخول ديالك.',
          'حفظ التقدم فالكلاود.',
          'البطاقة ديالك فالترتيب العالمي.',
          'تاريخ الدخول.',
          'النسخة د التقدم لي فهاد المتصفح.',
        ], ps: ['المسح كيتدار فالحين وما كيتراجعش.'] },
        { h: 'إلا دخلتي بـ Facebook ولا Apple', ps: ['مسح الحساب فـ Bladi Bars كيمسح المعطيات لي عند Bladi Bars. باش تحيد حتى الإذن من جهة المزود: فـ Facebook، الإعدادات، التطبيقات والمواقع، وحيد Bladi Bars. فـ Apple، الإعدادات، سميتك، الدخول والأمان، «Sign in with Apple»، ومن بعد Bladi Bars.'] },
        { h: 'ما بقيتيش تقدر تدخل؟', ps: [`فتح طلب فـ ${ISSUES} وكتب غير اسمك لي كيبان فالترتيب، بلا أي معلومة شخصية أخرى. غادي نقولو ليك كيفاش تثبت بلي الحساب ديالك قبل ما نمسحوه.`] },
      ],
      cta: 'مشي للإعدادات',
      ctaLogin: 'دخول',
      other: 'سياسة الخصوصية',
    },
  },
};

// **bold** inside a string -> <strong>
function Rich({ text }) {
  return text.split(/(\*\*[^*]+\*\*)/g).map((part, i) => (part.startsWith('**') ? <strong key={i} className="font-extrabold text-white">{part.slice(2, -2)}</strong> : part));
}

function Page({ kind }) {
  const { lang } = useI18n();
  const L = TEXT[lang] || TEXT.fr;
  const c = L[kind];
  useDocumentMeta(c.title);
  const Icon = kind === 'privacy' ? ShieldCheck : Trash2;
  const otherKind = kind === 'privacy' ? 'deletion' : 'privacy';
  return (
    <article className="mx-auto max-w-3xl px-4 py-14 sm:px-6">
      <span className="grid size-12 place-items-center rounded-2xl bg-blood/15 text-blood"><Icon size={24} /></span>
      <h1 className="display mt-5 text-5xl leading-none sm:text-6xl">{c.title}</h1>
      <p className="mt-3 text-xs font-bold uppercase tracking-widest text-mute">{L.updated} · {UPDATED}</p>
      <p className="mt-6 text-lg text-white/85"><Rich text={c.intro} /></p>
      <div className="mt-10 space-y-9">
        {c.sections.map((s) => (
          <section key={s.h}>
            <h2 className="text-xl font-extrabold text-gold">{s.h}</h2>
            {s.ps?.map((p) => <p key={p} className="mt-3 leading-relaxed text-white/80"><Rich text={p} /></p>)}
            {s.ol && <ol className="mt-3 list-decimal space-y-2 ps-6 leading-relaxed text-white/80 marker:font-extrabold marker:text-gold">{s.ol.map((x) => <li key={x}><Rich text={x} /></li>)}</ol>}
            {s.ul && <ul className="mt-3 list-disc space-y-2 ps-6 leading-relaxed text-white/80 marker:text-blood">{s.ul.map((x) => <li key={x}><Rich text={x} /></li>)}</ul>}
          </section>
        ))}
      </div>
      <div className="mt-12 flex flex-wrap gap-3">
        {kind === 'deletion' && <Link to="/settings" className="btn-primary">{L.deletion.cta}</Link>}
        <Link to={otherKind === 'privacy' ? '/privacy' : '/data-deletion'} className="rounded-full border border-line px-5 py-2.5 text-sm font-bold hover:border-blood/60">{L[otherKind].title}</Link>
      </div>
    </article>
  );
}

export const Privacy = () => <Page kind="privacy" />;
export const DataDeletion = () => <Page kind="deletion" />;
