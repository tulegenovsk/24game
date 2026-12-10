# «24» — онлайн карта ойыны (GitHub Pages + Supabase, тегін)

Ойын клиенті GitHub Pages-те тұрады (мысалы: https://tulegenovsk.github.io/24game/), ал ойын ережесі мен құпия карталар Supabase серверінде сақталады. Ойыншылар Google, Email немесе қонақ ретінде кіріп, 5 таңбалы бөлме кодымен не сілтемемен қосылады.

## Мүмкіндіктері
- **iOS стиліндегі қараңғы дизайн:** телефон экранына скроллсыз сыятын ықшам орналасу, карталар мен козырь ауысуының жеңіл анимациялары, Android-та жеңіл діріл (вибрация).
- **Екі тіл:** **Қазақша / Русский** (`ҚАЗ | РУС` ауыстырғышы).
- **Екі режим:** бір телефонда (офлайн, виртуалды монетамен) және **Онлайн ойнау**.
- **Жылдам бөлісу:** басты экрандағы **«Бөлісу»** батырмасы арқылы ойын сілтемесін WhatsApp/Telegram-ға жіберу.
- **PWA:** Android пен iPhone-ға кәдімгі қосымша ретінде орнатылады (`sw.js` жаңартуларды бірден жүктейді).

---

## A. Supabase баптау (бір рет, ~15 минут)
1. **supabase.com** → тегін аккаунт → **New project** (аты: `24game`, аймақ: Frankfurt немесе жақын). Құпиясөзді сақтап қойыңыз.
2. **Дерекқор кестелері:** сол жақта **SQL Editor** → **New query** → `supabase-setup/schema.sql` ішіндегінің бәрін қойып, **Run** басыңыз (`Success` шығуы керек).
   Содан кейін жаңа Supabase жобалары үшін кесте рұқсаттарын ашу үшін тағы мына сұрауды іске қосыңыз (`room_state` ойыншыларға жабық қалады):
   ```sql
   GRANT USAGE ON SCHEMA public TO anon, authenticated, service_role;
   GRANT ALL PRIVILEGES ON TABLE public.rooms, public.room_players, public.room_state, public.room_views TO service_role;
   GRANT SELECT ON TABLE public.rooms, public.room_players, public.room_views TO authenticated;
   ```
3. **Сервер функциясы:** **Edge Functions** → **Deploy a new function** → **Via Editor**. Аты дәл: **`game`**. Ішіндегі мәтінді өшіріп, `supabase-setup/functions/game/index.ts` мазмұнын түгел қойып, **Deploy** басыңыз (`SUPABASE_SECRET_KEYS` қолдайтын нұсқа).
4. **Кіру тәсілдері (Authentication → Sign In / Providers):**
   - **Anonymous sign-ins:** қосыңыз (қонақ ретінде жылдам кіру үшін).
   - **Email:** қосулы (сілтеме арқылы кіру; көп адам үшін жеке SMTP қажет болады).
   - **Google (қаласаңыз):** Google Cloud Console → **Google Auth Platform**:
     - *Branding:* App name, email, **Authorized domains** ішіне нақты домендерді (`<аккаунт>.github.io` және `<жоба>.supabase.co`), **Application home page** пен **Privacy policy link** өрістерін толтырып **Save** басыңыз.
     - *Audience:* барлық адам кіре алуы үшін **Publish app** басыңыз.
     - *Clients:* **Create client** → Web application → **Authorized JavaScript origins** (`https://<аккаунт>.github.io`) және **Authorized redirect URIs** (`https://<жоба>.supabase.co/auth/v1/callback`). Шыққан Client ID мен Secret-ті Supabase-ке енгізіңіз.
5. **URL Configuration (Authentication → URL Configuration):**
   - **Site URL** және **Redirect URLs** ішіне GitHub Pages сілтемесін қосыңыз (мысалы: `https://tulegenovsk.github.io/24game/`).
6. **API кілттері (Project Settings → API Keys және Data API):**
   - **Project URL** (`https://<жоба>.supabase.co`) мен **Publishable key** (`sb_publishable_...` немесе ескі `anon public`) кілтін көшіріңіз.
   - **Ескерту:** `Secret keys` (`sb_secret_...`) және `service_role` кілттерін ЕШҚАШАН клиентке (`config.js`-ке) жазбаңыз!

---

## B. Клиентті GitHub-қа жүктеу
1. `config.js` файлын ашып, `url` мен `key`-ді жазыңыз:
   ```js
   window.K24 = {
     url: 'https://<жоба>.supabase.co',
     key: 'sb_publishable_...'
   };
   ```
2. GitHub репозиторийінің түбінде (root) мына файлдар болуы керек: `index.html`, `config.js`, `manifest.webmanifest`, `sw.js`, `icons/` папкасы. (`supabase-setup` папкасы GitHub Pages-ке қажет емес).
3. **Settings → Pages → Deploy from a branch → `main` / `/ (root)` → Save**.
   Дайын сілтеме: `https://<аккаунт>.github.io/<репозиторий>/`.

---

## C. Ойнау
1. Сілтемені ашыңыз → **«Онлайн ойнау»** → кіріңіз → **«Бөлме құру»**. Экранда 5 таңбалы код пен **«Сілтемені бөлісу»** батырмасы шығады.
2. Достарыңызға сілтемені (немесе кодты) жіберіңіз: ашып, кіргеннен кейін бөлмеге қосылады.
3. 2–4 ойыншы жиналғанда бөлме иесі **«Ойынды бастау»** батырмасын басады.
4. Басты экрандағы **«Бөлісу»** батырмасы арқылы ойын сілтемесін WhatsApp немесе басқа мессенджерлерде таратуға болады.
5. Телефонға орнату: Android-та **«Орнату»** батырмасы, iPhone-да Safari → **«Бөлісу» ⬆ → «Басты экранға қосу»**.

---

## Белгілі шектеулер (қазіргі нұсқа)
- Ойыншы ойын ортасында үзіліп кетсе, ойын күтіп тұрады (боттар мен 45 секундтық таймер келесі кезеңде қосылады). Қайта кірсе, ойын жалғасады.
- Онлайнда монета мен тігу, ойын тарихы, жетістіктер және дербес деректер бойынша заң бөлімі келесі нұсқаларда қосылады.
- Supabase-тің тегін жобасы 7 күн белсенділік болмаса «ұйықтайды»: Dashboard-тан қайта қосасыз.
