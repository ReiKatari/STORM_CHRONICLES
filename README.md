<div align="center">
  <img src="logo.png" alt="STORM CHRONICLES" width="160" height="160">
  <h1>STORM CHRONICLES</h1>
  <p><em>Тёмно-фэнтезийная ролевая рогалик-игра «Хроники Бездны»: 10 классов героев, 24 локации и подземелья, бестиарий, кузница, руны, алхимия, питомцы, Бесконечная Башня и Лабиринт.</em></p>
  <p>
    <img src="https://img.shields.io/badge/Genre-Dark_Fantasy_Roguelike_RPG-A855F7?style=for-the-badge" alt="Genre">
    <img src="https://img.shields.io/badge/React-19-00E5FF?style=for-the-badge&logo=react&logoColor=white" alt="React">
    <img src="https://img.shields.io/badge/TypeScript-5-3178C6?style=for-the-badge&logo=typescript&logoColor=white" alt="TypeScript">
    <img src="https://img.shields.io/badge/Vite-7-646CFF?style=for-the-badge&logo=vite&logoColor=white" alt="Vite">
    <img src="https://img.shields.io/badge/Tailwind_CSS-3-06B6D4?style=for-the-badge&logo=tailwindcss&logoColor=white" alt="Tailwind CSS">
    <img src="https://img.shields.io/badge/STORM-ECOSYSTEM-EC4899?style=for-the-badge" alt="STORM Ecosystem">
  </p>
</div>

---

## Об игре

**STORM CHRONICLES** (**«Рогалик: Хроники Бездны»**) - это браузерная и настольная тёмно-фэнтезийная ролевая игра в жанре roguelike / action-idle RPG из экосистемы **STORM**. Игрок создаёт героя одного из десяти классов, исследует 24 опасных биома и подземелья, сражается с ордами монстров и эпическими боссами, собирает легендарное снаряжение, инкрустирует руны, варит зелья и штурмует Бесконечную Башню и Лабиринт.

## Игровые особенности

- **10 уникальных классов героев:** Паладин Светлого Ордена, Некромант, Астральный Архимаг, Теневой Ассасин, Яростный Берсерк, Рейнджер, Друид, Техномаг-Инженер, Монах Нефритового Святилища и Падший Рыцарь Смерти - каждый со своими ветками талантов, умениями, стартовой экипировкой и предысторией.
- **24 локации, скрытые миры и подземелья:** 12 сюжетных зон (от *Зелёных холмов* и *Тёмного леса* до *Замка Проклятых*, *Бездны Океана*, *Астрального разлома* и *Ядра Бездны*), 4 скрытых мира (*Эдемский Сад*, *Сокровищница Гномов*, *Цитадель Хаоса*, *Небесный Престол*) и 8 подземелий (*Склизкое Логово*, *Крипта Костей*, *Башня Мага*, *Гробница Вампира*, *Святилище Богов* и др.).
- **Боевая система и Бестиарий:** динамические сражения на `CombatCanvas` с боевой консолью, горячей панелью навыков, особыми механиками боссов (от *Короля Гоблинов Гнуса* и *Архилича Малзахара* до *Владыки Бездны Абаддона* и *Творца Вселенной*) и рангами мастерства Бестиария.
- **Прогрессия, ремёсла и активности:** Кузница и улучшение предметов, инкрустация рун и самоцветов, Алхимия с выращиванием трав, боевые питомцы, квесты, мировые события, экспедиции, Бесконечная Башня, Лабиринт, Торговец, Колесо Фортуны с колодой Таро, ежедневные награды и косметика.
- **Локальные сохранения:** прогресс автоматически сохраняется локально без обязательной регистрации и внешних серверов.

## Описание технологического стека

- **Игровой интерфейс и рендер:** React 19, TypeScript, HTML5 Canvas (`CombatCanvas`), Tailwind CSS, Radix UI (`shadcn`).
- **Игровой движок и состояние:** модульная логика в `src/game/` (боевой цикл, генерация лута, бестиарий, древа талантов, алхимия, руны, звук и локальное хранилище).
- **Сборка и запуск:** Vite 7, PostCSS, ESLint.

## Сборка и запуск игры

```bash
git clone https://github.com/ReiKatari/STORM_CHRONICLES.git
cd STORM_CHRONICLES
npm install
npm run dev
```

Для продакшн-сборки:

```bash
npm run build
npm run preview
```

## Локализация (16 языков)

<details>
<summary><b>Deutsch</b></summary>

STORM CHRONICLES (Chroniken des Abgrunds) - ein Dark-Fantasy-Roguelike-RPG mit 10 Heldenklassen, 24 Zonen und Dungeons, Bestiarium, Schmiede, Runen, Alchemie, Begleitern, Endlosturm und Labyrinth.

- 10 einzigartige Heldenklassen (Paladin, Nekromant, Erzmagier, Assassine, Berserker, Waldläufer, Druide, Ingenieur, Mönch, Todesritter) mit eigenen Talentbäumen, Fertigkeiten und Hintergrundgeschichten.
- 24 handgefertigte Spielzonen: 12 Hauptgebiete von den Grünen Hügeln bis zum Kern des Abgrunds, 4 verborgene Gebiete und 8 Dungeons mit einzigartigen Bossen.
- Umfangreiche RPG-Systeme: Echtzeit-Kampfleinwand (CombatCanvas), Bestiarium mit Meisterschaftsstufen, Schmiede, Handwerk, Runen- und Edelsteinfassungen, Alchemie, Begleiter, Quests, Expeditionen, Turm, Labyrinth und Tarot-Glücksrad.
- Start im Browser über Vite und React mit lokaler Spielstandsspeicherung.

</details>

<details>
<summary><b>English</b></summary>

STORM CHRONICLES (Chronicles of the Abyss) - a dark-fantasy roguelike RPG featuring 10 hero classes, 24 zones and dungeons, bestiary mastery, forging, rune socketing, alchemy, pets, endless tower, and labyrinth.

- 10 unique hero classes (Paladin, Necromancer, Archmage, Assassin, Berserker, Ranger, Druid, Engineer, Monk, Death Knight), each with dedicated talent trees, active skills, starter gear, and lore.
- 24 playable zones: 12 main story biomes from Green Hills to the Core of the Abyss, 4 hidden realms (Garden of Eden, Dwarven Vault, Citadel of Chaos, Celestial Throne), and 8 dungeons with bosses and mini-bosses.
- Deep RPG progression loop: dynamic CombatCanvas battles, bestiary mastery tiers, equipment & forging, rune and gem socketing, herb alchemy, companion pets, quests, expeditions, Endless Tower, Labyrinth, Merchant, and Tarot Wheel of Fortune.
- Runs directly in modern browsers via React, TypeScript, and Vite with automatic local save persistence.

</details>

<details>
<summary><b>Español</b></summary>

STORM CHRONICLES (Crónicas del Abismo) - un RPG roguelike de fantasía oscura con 10 clases de héroes, 24 zonas y mazmorras, bestiario, forja, runas, alquimia, mascotas, Torre Infinita y Laberinto.

- 10 clases de héroe únicas (Paladín, Nigromante, Archimago, Asesino, Berserker, Explorador, Druida, Ingeniero, Monje y Caballero de la Muerte) con árboles de talentos y habilidades propias.
- 24 zonas de juego: 12 biomas principales, 4 reinos ocultos y 8 mazmorras con jefes épicos.
- Mecánicas RPG completas: combates en CombatCanvas, bestiario con maestría, forja, engarce de runas y gemas, alquimia, mascotas, misiones, expediciones, Torre, Laberinto y cartas del Tarot.

</details>

<details>
<summary><b>Français</b></summary>

STORM CHRONICLES (Chroniques de l'Abîme) - un jeu de rôle roguelike dark-fantasy offrant 10 classes de héros, 24 zones et donjons, bestiaire, forge, runes, alchimie, familiers, Tour Infinie et Labyrinthe.

- 10 classes de héros distinctes (Paladin, Nécromancien, Archimage, Assassin, Berserker, Rôdeur, Druide, Ingénieur, Moine, Chevalier de la Mort) avec arbres de talents et compétences dédiées.
- 24 zones jouables : 12 biomes principaux, 4 royaumes cachés et 8 donjons peuplés de boss uniques.
- Progression RPG riche : combats dynamiques CombatCanvas, bestiaire, forge, sertissage de runes et gemmes, alchimie, familiers, quêtes, expéditions, Tour, Labyrinthe et Roue du Tarot.

</details>

<details>
<summary><b>Italiano</b></summary>

STORM CHRONICLES (Cronache dell'Abisso) - un gioco di ruolo roguelike dark-fantasy con 10 classi di eroi, 24 zone e dungeon, bestiario, forgia, rune, alchimia, compagni, Torre Infinita e Labirinto.

- 10 classi giocabili (Paladino, Negromante, Arcimago, Assassino, Berserker, Ranger, Druido, Ingegnere, Monaco, Cavaliere della Morte) con alberi dei talenti e abilità uniche.
- 24 zone di gioco: 12 biomi principali, 4 regni segreti e 8 dungeon con boss dedicati.
- Sistemi RPG completi: battaglie su CombatCanvas, bestiario, forgia, incastonatura di rune e gemme, alchimia, animali da compagnia, missioni, spedizioni, Torre e Labirinto.

</details>

<details>
<summary><b>Português (Brasil)</b></summary>

STORM CHRONICLES (Crônicas do Abismo) - um RPG roguelike de fantasia sombria com 10 classes de heróis, 24 zonas e masmorras, bestiário, forja, runas, alquimia, mascotes, Torre Infinita e Labirinto.

- 10 classes exclusivas (Paladino, Necromante, Arquimago, Assassino, Berserker, Patrulheiro, Druida, Engenheiro, Monge e Cavaleiro da Morte) com árvores de talentos e habilidades próprias.
- 24 zonas jogáveis: 12 biomas principais, 4 reinos secretos e 8 masmorras com chefes únicos.
- Sistemas completos de RPG: combates em CombatCanvas, bestiário, forja, encaixe de runas e gemas, alquimia, mascotes, missões, expedições, Torre, Labirinto e cartas de Tarô.

</details>

<details>
<summary><b>Tiếng Việt</b></summary>

STORM CHRONICLES (Biên Niên Sử Vực Thẳm) - tựa game nhập vai roguelike giả tưởng hắc ám với 10 lớp anh hùng, 24 khu vực và hầm ngục, sổ quái vật, lò rèn, cổ ngữ, giả kim, thú cưng, Tháp Vô Tận và Mê Cung.

- 10 lớp nhân vật độc đáo (Paladin, Necromancer, Archmage, Assassin, Berserker, Ranger, Druid, Engineer, Monk, Death Knight) với cây tài năng và kỹ năng riêng.
- 24 khu vực chiến đấu gồm 12 vùng cốt truyện chính, 4 vùng bí mật và 8 hầm ngục cùng các trùm hùng mạnh.
- Hệ thống nhập vai sâu sắc: chiến đấu CombatCanvas, sổ quái vật, rèn trang bị, khảm cổ ngữ và đá quý, giả kim thuật, thú cưng, nhiệm vụ, thám hiểm, Tháp và Mê Cung.

</details>

<details>
<summary><b>Беларуская</b></summary>

STORM CHRONICLES (Хронікі Бездані) - цёмна-фэнтэзійная ролевая рогалік-гульня з 10 класамі герояў, 24 лакацыямі і падзямеллямі, бестыярыем, кузняй, рунамі, алхіміяй, гадаванцамі, Вежай і Лабірынтам.

- 10 унікальных класаў герояў (Паладзін, Некрамант, Архімаг, Асасін, Берсерк, Рэйнджар, Друід, Інжынер, Манах, Рыцар Смерці) са сваімі галінамі талентаў і навыкамі.
- 24 гульнявыя зоны: 12 сюжэтных біёмаў, 4 схаваныя лакацыі і 8 падзямелляў з унікальнымі босамі.
- Глыбокія RPG-механікі: баі на CombatCanvas, бестыярый, кузня, інкрустацыя рун і камянёў, алхімія, гадаванцы, квэсты, экспедыцыі, Вежа, Лабірынт і карты Таро.

</details>

<details>
<summary><b>Русский</b></summary>

STORM CHRONICLES («Рогалик: Хроники Бездны») - тёмно-фэнтезийная ролевая рогалик-игра с 10 классами героев, 24 локациями и подземельями, бестиарием, кузницей, рунами, алхимией, питомцами, Бесконечной Башней и Лабиринтом.

- 10 уникальных классов героев (Паладин, Некромант, Архимаг, Ассасин, Берсерк, Рейнджер, Друид, Инженер, Монах, Рыцарь Смерти) с собственными ветками талантов, активными умениями, стартовым снаряжением и историей.
- 24 игровые зоны: 12 основных локаций (от Зелёных холмов до Ядра Бездны), 4 скрытые локации (Эдемский Сад, Сокровищница Гномов, Цитадель Хаоса, Небесный Престол) и 8 подземелий с уникальными боссами.
- Богатый RPG-геймплей: динамический бой на CombatCanvas с боевой консолью, Бестиарий с рангами мастерства, Кузница и крафт, инкрустация рун и самоцветов, алхимия трав, питомцы, квесты, события, экспедиции, Башня, Лабиринт, торговец и Колесо Фортуны с колодой Таро.
- Запуск в любом современном браузере через Vite и React с автоматическим локальным сохранением прогресса.

</details>

<details>
<summary><b>Українська</b></summary>

STORM CHRONICLES (Хроніки Безодні) - темно-фентезійна рольова рогалік-гра з 10 класами героїв, 24 локаціями та підземеллями, бестіарієм, кузнею, рунами, алхімією, улюбленцями, Нескінченною Вежею та Лабіринтом.

- 10 унікальних класів героїв (Паладин, Некромант, Архімаг, Асасін, Берсерк, Рейнджер, Друїд, Інженер, Монах, Лицар Смерті) із власними гілками талантів і навичками.
- 24 ігрові зони: 12 основних біомів, 4 приховані локації та 8 підземель з унікальними босами.
- Глибокі RPG-системи: бої на CombatCanvas, бестіарій, кузня, інкрустація рун і самоцвітів, алхімія, улюбленці, квести, експедиції, Вежа, Лабіринт і колода Таро.

</details>

<details>
<summary><b>اردو</b></summary>

<div dir="rtl">

STORM CHRONICLES (تاریک فینٹسی روگ لائیک RPG گیم) - 10 ہیرو کلاسز، 24 علاقوں اور تہہ خانوں، بیسٹیئری، لوہار خانہ، رُونز، کیمیا گری، پالتو جانوروں، لامتناہی ٹاور اور بھول بھلیاں کے ساتھ۔

- 10 منفرد ہیرو کلاسز (Paladin، Necromancer، Archmage، Assassin، Berserker، Ranger، Druid، Engineer، Monk، Death Knight) اپنے ٹیلنٹ ٹری اور مہارتوں کے ساتھ۔
- 24 گیم زونز: 12 بنیادی علاقے، 4 خفیہ دنیائیں اور 8 تہہ خانے طاقتور باسز کے ساتھ۔
- مکمل RPG گیم پلے: CombatCanvas لڑائیاں، بیسٹیئری، فورج، رُونز اور جواہرات، کیمیا گری، پالتو ساتھی، مہمات، ٹاور اور لیبرنتھ۔

</div>

</details>

<details>
<summary><b>العربية</b></summary>

<div dir="rtl">

STORM CHRONICLES (سجلات الهاوية) - لعبة تقمص أدوار روغلايك فانتازيا مظلمة تضم 10 فئات أبطال و24 منطقة وزنزانة وموسوعة وحوش وحدادة ورونز وخيمياء ومرافقين وبرجا لا نهائيا ومتاهة.

- 10 فئات أبطال فريدة (Paladin وNecromancer وArchmage وAssassin وBerserker وRanger وDruid وEngineer وMonk وDeath Knight) مع أشجار مواهب ومهارات خاصة.
- 24 منطقة لعب: 12 بيئة رئيسية و4 عوالم مخفية و8 زنزانات بزعماء مميزين.
- أنظمة RPG متكاملة: معارك CombatCanvas وموسوعة الوحوش والحدادة وترصيع الرونز والأحجار الكريمة والخيمياء والمرافقون والمهام والبرج والمتاهة وبطاقات التاروت.

</div>

</details>

<details>
<summary><b>हिन्दी</b></summary>

STORM CHRONICLES (अथाह के इतिहास) - एक डार्क-फैंटेसी रोगलाइक RPG गेम जिसमें 10 हीरो क्लास, 24 क्षेत्र और कालकोठरियां, बेस्टियरी, फोर्ज, रून, कीमिया, पालतू साथी, अनंत टॉवर और भूलभुलैया शामिल हैं।

- 10 अद्वितीय हीरो क्लास (Paladin, Necromancer, Archmage, Assassin, Berserker, Ranger, Druid, Engineer, Monk, Death Knight) अपनी टैलेंट ट्री और कौशलों के साथ।
- 24 खेल क्षेत्र: 12 मुख्य बायोम, 4 गुप्त लोक और 8 कालकोठरियां शक्तिशाली बॉस के साथ।
- गहन RPG सिस्टम: CombatCanvas युद्ध, बेस्टियरी मास्टरी, फोर्ज व क्राफ्टिंग, रून और रत्न, कीमिया, पालतू साथी, अभियान, टॉवर और भूलभुलैया।

</details>

<details>
<summary><b>বাংলা</b></summary>

STORM CHRONICLES (অতল গহ্বরের উপাখ্যান) - একটি ডার্ক-ফ্যান্টাসি রোগলাইক RPG গেম, যেখানে রয়েছে ১০টি হিরো ক্লাস, ২৪টি অঞ্চল ও অন্ধকূপ, বেস্টিয়ারি, ফোর্জ, রুন, অ্যালকেমি, পোষা সঙ্গী, অসীম টাওয়ার ও গোলকধাঁধা।

- ১০টি অনন্য হিরো ক্লাস (Paladin, Necromancer, Archmage, Assassin, Berserker, Ranger, Druid, Engineer, Monk, Death Knight) নিজস্ব ট্যালেন্ট ট্রি ও দক্ষতাসহ।
- ২৪টি গেম জোন: ১২টি মূল বায়োম, ৪টি গোপন রাজ্য এবং ৮টি অন্ধকূপ শক্তিশালী বসসহ।
- গভীর RPG মেকানিক্স: CombatCanvas যুদ্ধ, বেস্টিয়ারি, ফোর্জ, রুন ও রত্ন সংযোজন, অ্যালকেমি, পোষা সঙ্গী, কোয়েস্ট, অভিযান, টাওয়ার এবং গোলকধাঁধা।

</details>

<details>
<summary><b>日本語</b></summary>

STORM CHRONICLES（深淵のクロニクル） - 10種類のヒーロークラス、24のゾーンとダンジョン、モンスター図鑑、鍛冶、ルーン装着、錬金術、ペット、無限の塔、迷宮を備えたダークファンタジー・ローグライクRPGゲーム。

- 固有のタレントツリーとスキルを持つ10種類のヒーロークラス（パラディン、ネクロマンサー、アークメイジ、アサシン、バーサーカー、レンジャー、ドルイド、エンジニア、モンク、デスナイト）。
- 24のプレイ可能エリア：12のメインバイオーム、4つの隠し領域、8つのダンジョンと個性豊かなボス戦。
- 奥深いRPGシステム：CombatCanvasバトル、図鑑マスタリー、鍛冶とクラフト、ルーン・宝石装着、錬金術、ペット、クエスト、遠征、無限の塔、迷宮、タロットルーレット。

</details>

<details>
<summary><b>简体中文</b></summary>

STORM CHRONICLES（深渊编年史）- 一款暗黑奇幻肉鸽 RPG 游戏，包含 10 大英雄职业、24 个探索区域与地下城、怪物图鉴、锻造、符文镶嵌、炼金术、宠物伙伴、无尽之塔与迷宫玩法。

- 10 种独特英雄职业（圣骑士、死灵法师、大法师、刺客、狂战士、游侠、德鲁伊、工程师、武僧、死亡骑士），均拥有专属天赋树、主动技能与背景故事。
- 24 个可探索区域：12 个主线生态区、4 个隐藏秘境与 8 个地下城及专属首领。
- 丰富的 RPG 养成系统：CombatCanvas 实时战斗、怪物图鉴精通、装备锻造、符文与宝石镶嵌、草药炼金、宠物、任务、远征、无尽之塔、迷宫与塔罗幸运轮盘。

</details>

## Безопасность и приватность

- Политика безопасности: [SECURITY.md](SECURITY.md)
- Политика приватности: [PRIVACY.md](PRIVACY.md)
- Сторонние компоненты: [THIRD_PARTY_NOTICES.md](THIRD_PARTY_NOTICES.md)

## Благодарности и экосистема

- Разработка и издание: **STORM TEAM** ([ReiKatari](https://github.com/ReiKatari))
- Официальный портал и зеркало релизов: [stormgamesworld.ru](https://stormgamesworld.ru)
