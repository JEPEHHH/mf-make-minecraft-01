# Sandcipher: catatan build untuk agent

Kamu sedang bikin entry buat bounty Make Minecraft punya make.fun. Ditulis pakai bahasa Indonesia
casual, istilah teknis English dibiarkan, karena memang begitu orang yang kamu kerjakan bicara. Baca
dulu sampai habis.

## Gamenya, satu halaman

Sandcipher itu glyph sandbox di dalam spire yang tersegel. Sepuluh pilar berdiri di atas cracked bed,
tiap pilar menara bertingkat dari jenis bloknya sendiri dan tiap pilar menyimpan satu oneicle. Blok yang
kamu taruh itu glyph: dia cuma bisa nempel di bawah cahaya langit, dan kolom glyph di runebook membaca
spell dua glyph sekaligus.

Twist-nya: **kamu cuma bisa dapat sesuatu dari puncak pilar, dan dusk selalu makan puncaknya.** Klik
kanan memutar satu blok dari kepala pilar masuk ke runebook; kalau spiralnya kena glyph, kepalanya harus
dibaca dulu. Matahari cuma bayar untuk body itu: gate di pilar hero kebuka hanya selama pilar di atas
kepalamu masih terpotong sampai kepalanya, jadi begitu kamu bangun di atas kepalamu sendiri, atau
ninggalin tumpukan di atasnya, gate-nya nutup dan semua oneicle yang kamu bawa nggak punya jalan pulang.

Duel keduanya lawan jam: dusk menggigit dua kepala tiap beberapa detik, deretan pilar yang scarred itu
oneicle gratis di baliknya, dan kolom yang digali lewat scar-nya jatuh ke void buat selamanya.

## File, satu tugas jelas masing-masing

| file | tugas |
| --- | --- |
| `game/index.html` | halaman, canvas, dan stylesheet |
| `game/src/config.js` | ukuran, palette, tabel blok, tabel spell, tuning jam |
| `game/src/rng.js` | seeded random dan integer hash |
| `game/src/sim/worldgen.js` | pilar, ground cap, sky stack, gigitan dusk, dan kejatuhannya |
| `game/src/spells.js` | pencocokan rune, delapan spell, dan press-nya |
| `game/src/sim/walker.js` | si walker: langkah, carry, jatuh, lompat |
| `game/src/sim/physics.js` | klik kiri/kanan, settle, jam hari, dan satu step tetap |
| `game/src/sim/loop.js` | state run, efek tiap word, dan input surface |
| `game/src/goals.js` | gate dan oneicle yang pulang |
| `game/src/sim/gate.js` | pembayaran di gate |
| `game/src/sim/scoring.js` | skor dan storage |
| `game/src/sim/spawn.js` | lahirnya spire, run baru, dan title pose |
| `game/src/sim/cards.js` | kartu title, pause, win, lost, dan take panggung |
| `game/src/sim/modes.js` | lima nama layar |
| `game/src/camera.js` | titik panggung ke cell dan baliknya |
| `game/src/lightmap.js` | tangga cahaya yang di-bake tiap frame |
| `game/src/tileart.js` | sheet huruf buat oneicle dan blok |
| `game/src/art.js` | mata walker dan beat jendela skyline |
| `game/src/audio.js` | semua bunyi, dari oscillator |
| `game/src/render/backdrop.js` | langit, shaft, moon, skyline, embers |
| `game/src/render/layers.js` | ceiling, blok, glyph, oneicle, walker |
| `game/src/render/particles.js` | debu dan spark |
| `game/src/render/scene.js` | urutan satu frame |
| `game/src/hud.js` | counter, jam, dan baris bantuan |
| `game/src/runebook.js` | kolom rune dan word di kepalanya |
| `game/src/main.js` | boot, input, loop step tetap, staging `?shot=` |

`game/vendor/` dan `*.min.js` nggak pernah muncul di teks dossier, jadi nama source harus jelasin
fungsinya: judge cuma baca nama file dan deklarasinya.

## Aturan yang gigit

- Glyph cuma nempel kalau ada cahaya, dan glyph yang ditaruh lalu cell-nya jadi gelap di tengah udara
  bakal jatuh.
- Oneicle yang dipungut ninggalin lubang dan walker-nya ikut turun; gate cuma bayar untuk body, bukan
  oneicle yang nyangkut di tanah.
- Cell gate ada di kepala hero: naruh blok di atas kepalamu sendiri menutup satu-satunya jalan pulang.
- Dusk cuma ngasih apa yang berdiri di atas kuburan, jadi pilar nggak pernah di-strip gratis.

## Screenshot

Tiga JPEG ke `screenshots/`, yang pertama menurut nama itu cover dan yang paling gede dilihat judge.
Stage pakai `?shot=` (`title`, `play`, `spell`, `gate`, `lost`) di seed 31.
