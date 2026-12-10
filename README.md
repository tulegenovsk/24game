# «24» — онлайн ойын (GitHub Pages + Supabase, тегін)

Ойын клиенті GitHub Pages-те тұрады, ал ереже мен құпия карталар Supabase серверінде. Әркім өз аккаунтымен кіреді, бөлме кодымен немесе сілтемемен қосылады.

## A. Supabase баптау (бір рет, ~15 минут)
1. supabase.com → тегін аккаунт → New project (аты: 24, аймақ: Frankfurt немесе жақын). Құпиясөзді сақтап қойыңыз.
2. Сол жақта SQL Editor → New query → `supabase-setup/schema.sql` ішіндегінің бәрін қойып, Run басыңыз («Success» шығуы керек).
3. Edge Functions → Deploy a new function → Via Editor. Аты дәл: `game`. Ішіндегі мәтінді өшіріп, `supabase-setup/functions/game/index.ts` мазмұнын түгел қойып, Deploy басыңыз.
4. Authentication → Sign In / Providers:
   - Anonymous sign-ins: қосыңыз (қонақ ретінде кіру үшін, ең жылдам бастау).
   - Email: қосулы (сілтеме арқылы кіру). Ескерту: Supabase-тің әдепкі поштасы сағатына аз хат жібереді, көп адам үшін өз SMTP керек болады.
   - Google (қаласаңыз): Google Cloud Console → APIs & Services → Credentials → OAuth client ID (Web). Authorized redirect URI ретінде Supabase көрсететін Callback URL-ды қойыңыз. Client ID мен Secret-ті Supabase-ке енгізіңіз.
5. Authentication → URL Configuration: Site URL = сіздің GitHub Pages сілтемеңіз (мысалы https://tulegenovsk.github.io/24-oyyn/). Redirect URLs тізіміне де сол сілтемені қосыңыз.
6. Project Settings → API: «Project URL» мен «anon public» кілтін көшіріңіз.

## B. Клиентті GitHub-қа жүктеу
1. `config.js` файлын ашып, url мен key-ді жазыңыз. Тек anon кілті болсын, service_role кілтін ҚАШАН да жазбаңыз.
2. GitHub репозиторийінде ескі файлдарды өшіріп, мыналарды түбіне жүктеңіз: index.html, config.js, manifest.webmanifest, sw.js, icons папкасы. `supabase-setup` папкасы GitHub-қа керек емес.
3. Settings → Pages → Deploy from a branch → main / root → Save. Сілтеме: https://<аккаунт>.github.io/<репозиторий>/

## C. Ойнау
1. Сілтемені ашыңыз → «🌐 Онлайн» → кіріңіз → «Бөлме құру». Экранда 5 әріпті код пен «Сілтемені бөлісу» батырмасы шығады.
2. Достарыңызға сілтемені жіберіңіз: ашып, кіргеннен кейін бөлмеге өзі қосылады.
3. Иесі (2–4 ойыншы жиналғанда) «Ойынды бастау» басады.
4. Телефонға орнату: Android-та «Орнату» батырмасы, iPhone-да Safari → Бөлісу → Басты экранға қосу.

## Белгілі шектеулер (бірінші нұсқа)
- Ойыншы ойын ортасында үзіліп кетсе, ойын күтіп тұрады (бот әлі жоқ). Қайта кірсе, жалғасады.
- Онлайнда монета мен тігу, тарих, жетістіктер әлі жоқ. Дербес деректер бойынша заң бөлімі кейін жасалады.
- Supabase-тің тегін жобасы бір апта белсенділік болмаса «ұйықтайды»: Dashboard-тан қайта қосасыз.
